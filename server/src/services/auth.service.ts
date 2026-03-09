import crypto from 'crypto';
import { executeQuery, executeSingleQuery } from '@/config/database';
import { User, UserRole, AuthResponse, JWTPayload, OtpPurpose } from '@/types';
import { JWTUtils } from '@/utils/jwt';
import { OTPService } from './otp.service';

export class AuthService {
  /**
   * Register a new user
   */
  static async register(userData: {
    email: string;
    phone?: string;
    first_name: string;
    last_name: string;
    role: UserRole;
  }): Promise<{ user: User; otpSent: boolean }> {
    const { email, phone, first_name, last_name, role } = userData;

    // Check if user already exists
    const existingUser = await executeQuery<User>(
      'SELECT id, email, phone FROM users WHERE email = ? OR phone = ?',
      [email, phone || null]
    );

    if (existingUser.length > 0) {
      throw new Error('User with this email or phone already exists');
    }

    // Create user
    const userId = crypto.randomUUID();
    const query = `
      INSERT INTO users (id, email, phone, first_name, last_name, role, is_active, email_verified, phone_verified, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, true, false, false, NOW(), NOW())
    `;

    await executeSingleQuery(query, [
      userId,
      email,
      phone || null,
      first_name,
      last_name,
      role
    ]);

    // Get created user
    const users = await executeQuery<User>('SELECT * FROM users WHERE id = ?', [userId]);
    const user = users[0];

    // Send verification OTP
    let otpSent = false;
    try {
      await OTPService.createAndSendOTP(undefined, phone, userId, OtpPurpose.PHONE_VERIFICATION);
      otpSent = true;
    } catch (error) {
      console.error('Failed to send verification OTP:', error);
    }

    return { user, otpSent };
  }

  /**
   * Send OTP for login
   */
  static async sendLoginOTP(email?: string, phone?: string): Promise<{ success: boolean; message: string }> {
    if (!email && !phone) {
      throw new Error('Either email or phone must be provided');
    }

    // Find user
    let user: User | null = null;
    if (email) {
      const users = await executeQuery<User>('SELECT * FROM users WHERE email = ? AND is_active = true', [email]);
      user = users[0] || null;
    } else if (phone) {
      const users = await executeQuery<User>('SELECT * FROM users WHERE phone = ? AND is_active = true', [phone]);
      user = users[0] || null;
    }

    if (!user) {
      throw new Error('User not found or inactive');
    }

    // Send OTP
    await OTPService.createAndSendOTP(undefined, phone, user.id, OtpPurpose.LOGIN);

    return {
      success: true,
      message: `OTP sent to ${email ? 'email' : 'phone'}`
    };
  }

  /**
   * Login with OTP
   */
  static async loginWithOTP(
    code: string,
    email?: string,
    phone?: string
  ): Promise<AuthResponse> {
    // Verify OTP
    const otpResult = await OTPService.verifyOTP(code, email, phone, OtpPurpose.LOGIN);

    if (!otpResult.isValid) {
      throw new Error('Invalid or expired OTP');
    }

    if (!otpResult.userId) {
      throw new Error('User not found for this OTP');
    }

    // Get user
    const users = await executeQuery<User>('SELECT * FROM users WHERE id = ? AND is_active = true', [otpResult.userId]);
    const user = users[0];

    if (!user) {
      throw new Error('User not found or inactive');
    }

    // Generate tokens
    const jwtPayload: Omit<JWTPayload, 'iat' | 'exp'> = {
      userId: user.id,
      phone_number: user.phone_number,
      role: user.role
    };

    const accessToken = JWTUtils.generateAccessToken(jwtPayload);
    const refreshToken = JWTUtils.generateRefreshToken(jwtPayload);

    // Store session
    await this.createSession(user.id, accessToken, refreshToken);

    return {
      user,
      accessToken: accessToken,
      refreshToken: refreshToken,
      expiresIn: 7 * 24 * 60 * 60 // 7 days in seconds
    };
  }

  /**
   * Verify phone with OTP
   */
  static async verifyPhone(code: string, phone: string): Promise<{ success: boolean; message: string }> {
    const otpResult = await OTPService.verifyOTP(code, undefined, phone, OtpPurpose.PHONE_VERIFICATION);

    if (!otpResult.isValid) {
      throw new Error('Invalid or expired OTP');
    }

    if (!otpResult.userId) {
      throw new Error('User not found for this OTP');
    }

    // Update user email verification status
    await executeSingleQuery(
      'UPDATE users SET email_verified = true, updated_at = NOW() WHERE id = ?',
      [otpResult.userId]
    );

    return {
      success: true,
      message: 'Email verified successfully'
    };
  }

  /**
   * Refresh access token
   */
  static async refreshToken(refreshToken: string): Promise<AuthResponse> {
    try {
      // Verify refresh token
      const decoded = JWTUtils.verifyRefreshToken(refreshToken);

      // Get user
      const users = await executeQuery<User>('SELECT * FROM users WHERE id = ? AND is_active = true', [decoded.userId]);
      const user = users[0];

      if (!user) {
        throw new Error('User not found or inactive');
      }

      // Check if session is still active
      const sessions = await executeQuery(
        'SELECT id FROM user_sessions WHERE user_id = ? AND refresh_token = ? AND is_active = true AND refresh_expires_at > NOW()',
        [user.id, refreshToken]
      );

      if (sessions.length === 0) {
        throw new Error('Invalid or expired refresh token');
      }

      // Generate new tokens
      const jwtPayload: Omit<JWTPayload, 'iat' | 'exp'> = {
        userId: user.id,
        phone_number: user.phone_number,
        role: user.role
      };

      const newAccessToken = JWTUtils.generateAccessToken(jwtPayload);
      const newRefreshToken = JWTUtils.generateRefreshToken(jwtPayload);

      // Update session
      await executeSingleQuery(
        'UPDATE user_sessions SET token = ?, refresh_token = ?, expires_at = ?, refresh_expires_at = ?, updated_at = NOW() WHERE user_id = ? AND refresh_token = ?',
        [
          newAccessToken,
          newRefreshToken,
          JWTUtils.getTokenExpiration(newAccessToken),
          JWTUtils.getTokenExpiration(newRefreshToken),
          user.id,
          refreshToken
        ]
      );

      return {
        user,
        accessToken: newAccessToken,
        refreshToken: newRefreshToken,
        expiresIn: 7 * 24 * 60 * 60
      };
    } catch (error) {
      throw new Error('Invalid refresh token');
    }
  }

  /**
   * Logout user
   */
  static async logout(userId: string, refreshToken?: string): Promise<{ success: boolean; message: string }> {
    if (refreshToken) {
      // Logout specific session
      await executeSingleQuery(
        'UPDATE user_sessions SET is_active = false, updated_at = NOW() WHERE user_id = ? AND refresh_token = ?',
        [userId, refreshToken]
      );
    } else {
      // Logout all sessions
      await executeSingleQuery(
        'UPDATE user_sessions SET is_active = false, updated_at = NOW() WHERE user_id = ?',
        [userId]
      );
    }

    return {
      success: true,
      message: 'Logged out successfully'
    };
  }

  /**
   * Create user session
   */
  private static async createSession(
    userId: string,
    accessToken: string,
    refreshToken: string
  ): Promise<void> {
    const sessionId = crypto.randomUUID();
    const accessExpiration = JWTUtils.getTokenExpiration(accessToken);
    const refreshExpiration = JWTUtils.getTokenExpiration(refreshToken);

    const query = `
      INSERT INTO user_sessions (id, user_id, token, refresh_token, expires_at, refresh_expires_at, is_active, created_at, updated_at)
      VALUES (?, ?, ?, ?, ?, ?, true, NOW(), NOW())
    `;

    await executeSingleQuery(query, [
      sessionId,
      userId,
      accessToken,
      refreshToken,
      accessExpiration,
      refreshExpiration
    ]);
  }

  /**
   * Get user by ID
   */
  static async getUserById(userId: string): Promise<User | null> {
    const users = await executeQuery<User>('SELECT * FROM users WHERE id = ? AND is_active = true', [userId]);
    return users[0] || null;
  }

  /**
   * Update user profile
   */
  static async updateUserProfile(
    userId: string,
    updates: Partial<Pick<User, 'full_name' | 'phone_number'>>
  ): Promise<User> {
    const { full_name, phone_number } = updates;

    const query = `
      UPDATE users
      SET full_name = COALESCE(?, full_name),
          phone_number = COALESCE(?, phone_number),
          updated_at = NOW()
      WHERE id = ?
    `;

    await executeSingleQuery(query, [full_name, phone_number, userId]);

    const users = await executeQuery<User>('SELECT * FROM users WHERE id = ?', [userId]);
    return users[0];
  }
}
