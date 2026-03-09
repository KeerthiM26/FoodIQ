import { Request, Response } from 'express';
import { AuthService } from '@/services/auth.service';
import { OTPService } from '@/services/otp.service';
import { UserRole, OtpPurpose } from '@/types';

export class AuthController {
  /**
   * Register a new user
   */
  static register = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, phone, first_name, last_name, role } = req.body;

      const result = await AuthService.register({
        email,
        phone,
        first_name,
        last_name,
        role: role || 'restaurant_owner'
      });

      res.status(201).json({
        success: true,
        message: 'User registered successfully',
        data: result
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  /**
   * Send OTP for login
   */
  static sendLoginOTP = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, phone } = req.body;

      const result = await AuthService.sendLoginOTP(email, phone);

      res.json({
        success: true,
        message: 'OTP sent successfully',
        data: result
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  /**
   * Login with OTP
   */
  static login = async (req: Request, res: Response): Promise<void> => {
    try {
      const { email, phone, otp_code } = req.body;

      const result = await AuthService.loginWithOTP(otp_code, email, phone);

      res.json({
        success: true,
        message: 'Login successful',
        data: result
      });
    } catch (error: any) {
      res.status(401).json({
        success: false,
        error: error.message
      });
    }
  };

  /**
   * Verify phone
   */
  static verifyPhone = async (req: Request, res: Response): Promise<void> => {
    try {
      const { phone, code } = req.body;

      const result = await OTPService.verifyOTP(code, undefined, phone, OtpPurpose.PHONE_VERIFICATION);

      res.json({
        success: true,
        message: 'Phone verified successfully',
        data: result
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };

  /**
   * Refresh token
   */
  static refreshToken = async (req: Request, res: Response): Promise<void> => {
    try {
      const { refresh_token } = req.body;

      const result = await AuthService.refreshToken(refresh_token);

      res.json({
        success: true,
        message: 'Token refreshed successfully',
        data: result
      });
    } catch (error: any) {
      res.status(401).json({
        success: false,
        error: error.message
      });
    }
  };

  /**
   * Logout
   */
  static logout = async (req: Request, res: Response): Promise<void> => {
    try {
      // For stateless JWT, we just return success
      // In a production app, you might want to blacklist the token
      res.json({
        success: true,
        message: 'Logged out successfully'
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  /**
   * Get user profile
   */
  static getProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      // User info should be attached by auth middleware
      const user = (req as any).user;

      if (!user) {
        res.status(401).json({
          success: false,
          error: 'User not authenticated'
        });
        return;
      }

      res.json({
        success: true,
        data: user
      });
    } catch (error: any) {
      res.status(500).json({
        success: false,
        error: error.message
      });
    }
  };

  /**
   * Update user profile
   */
  static updateProfile = async (req: Request, res: Response): Promise<void> => {
    try {
      const user = (req as any).user;
      const { full_name, phone_number } = req.body;

      if (!user) {
        res.status(401).json({
          success: false,
          error: 'User not authenticated'
        });
        return;
      }

      const result = await AuthService.updateUserProfile(user.id, {
        full_name,
        phone_number
      });

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: result
      });
    } catch (error: any) {
      res.status(400).json({
        success: false,
        error: error.message
      });
    }
  };
}