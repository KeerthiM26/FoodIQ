import crypto from 'crypto';
import bcrypt from 'bcrypt';
// import nodemailer from 'nodemailer';
import { executeQuery, executeSingleQuery } from '@/config/database';
import { OtpCode, OtpPurpose } from '@/types';

export class OTPService {
  private static readonly OTP_LENGTH = parseInt(process.env.OTP_LENGTH || '6');
  private static readonly OTP_EXPIRES_IN = process.env.OTP_EXPIRES_IN || '10m';
  private static readonly MAX_ATTEMPTS = parseInt(process.env.OTP_MAX_ATTEMPTS || '3');

  /**
   * Generate a random OTP code
   */
  private static generateOTP(): string {
    const digits = '0123456789';
    let otp = '';
    for (let i = 0; i < this.OTP_LENGTH; i++) {
      otp += digits[Math.floor(Math.random() * digits.length)];
    }
    return otp;
  }

  /**
   * Hash OTP code for storage
   */
  private static async hashOTP(code: string): Promise<string> {
    return await bcrypt.hash(code, 10);
  }

  /**
   * Verify OTP code against hash
   */
  private static async verifyOTPCode(hashedCode: string, inputCode: string): Promise<boolean> {
    return await bcrypt.compare(inputCode, hashedCode);
  }

  /**
   * Calculate expiration date
   */
  private static getExpirationDate(): Date {
    const now = new Date();
    const expiresIn = this.OTP_EXPIRES_IN;

    if (expiresIn.endsWith('m')) {
      const minutes = parseInt(expiresIn.slice(0, -1));
      now.setMinutes(now.getMinutes() + minutes);
    } else if (expiresIn.endsWith('h')) {
      const hours = parseInt(expiresIn.slice(0, -1));
      now.setHours(now.getHours() + hours);
    } else if (expiresIn.endsWith('d')) {
      const days = parseInt(expiresIn.slice(0, -1));
      now.setDate(now.getDate() + days);
    }

    return now;
  }

  /**
   * Send OTP via email
   */
  private static async sendEmailOTP(email: string, code: string, purpose: OtpPurpose): Promise<void> {
    // Mock email sending - just log the OTP code
    console.log(`Mock email sent to ${email}: OTP code is ${code} for ${purpose}`);

    // In a real implementation, you would use nodemailer or another email service
    // const transporter = nodemailer.createTransporter({...});
    // await transporter.sendMail({...});
  }

  /**
   * Get email subject based on purpose
   */
  private static getEmailSubject(purpose: OtpPurpose): string {
    switch (purpose) {
      case OtpPurpose.PHONE_VERIFICATION:
        return 'Verify Your Phone - FoodIQ';
      case OtpPurpose.LOGIN:
        return 'Login Code - FoodIQ';
      case OtpPurpose.PASSWORD_RESET:
        return 'Password Reset Code - FoodIQ';
      default:
        return 'Verification Code - FoodIQ';
    }
  }

  /**
   * Get email template
   */
  private static getEmailTemplate(code: string, purpose: OtpPurpose): string {
    const purposeText = this.getPurposeText(purpose);

    return `
      <!DOCTYPE html>
      <html>
        <head>
          <meta charset="utf-8">
          <title>FoodIQ - ${purposeText}</title>
          <style>
            body { font-family: Arial, sans-serif; line-height: 1.6; color: #333; }
            .container { max-width: 600px; margin: 0 auto; padding: 20px; }
            .header { background: #f8f9fa; padding: 20px; text-align: center; }
            .code { font-size: 32px; font-weight: bold; color: #007bff; text-align: center; padding: 20px; background: #f8f9fa; border-radius: 5px; margin: 20px 0; }
            .footer { font-size: 12px; color: #666; text-align: center; margin-top: 30px; }
          </style>
        </head>
        <body>
          <div class="container">
            <div class="header">
              <h1>FoodIQ</h1>
              <p>${purposeText}</p>
            </div>
            <p>Hello,</p>
            <p>Your verification code is:</p>
            <div class="code">${code}</div>
            <p>This code will expire in 10 minutes. Please do not share this code with anyone.</p>
            <p>If you didn't request this code, please ignore this email.</p>
            <div class="footer">
              <p>&copy; 2024 FoodIQ. All rights reserved.</p>
            </div>
          </div>
        </body>
      </html>
    `;
  }

  /**
   * Get purpose text for email
   */
  private static getPurposeText(purpose: OtpPurpose): string {
    switch (purpose) {
      case OtpPurpose.PHONE_VERIFICATION:
        return 'Phone Verification';
      case OtpPurpose.LOGIN:
        return 'Login Verification';
      case OtpPurpose.PASSWORD_RESET:
        return 'Password Reset';
      default:
        return 'Verification';
    }
  }

  /**
   * Send OTP via SMS (placeholder - implement with SMS service)
   */
  private static async sendSMSOTP(phone: string, code: string, purpose: OtpPurpose): Promise<void> {
    // TODO: Implement SMS sending with service like Twilio, AWS SNS, etc.
    console.log(`SMS OTP for ${phone}: ${code} (Purpose: ${purpose})`);
    // For now, just log the OTP. In production, integrate with SMS service.
  }

  /**
   * Create and send OTP
   */
  static async createAndSendOTP(
    email?: string,
    phone?: string,
    userId?: string,
    purpose: OtpPurpose = OtpPurpose.LOGIN
  ): Promise<{ otpId: string; expiresAt: Date }> {
    if (!email && !phone) {
      throw new Error('Either email or phone must be provided');
    }

    // Generate OTP
    const code = this.generateOTP();
    const hashedCode = await this.hashOTP(code);
    const expiresAt = this.getExpirationDate();

    // Clean up expired OTPs first
    await this.cleanupExpiredOTPs();

    // Insert OTP into database
    const otpId = crypto.randomUUID();
    const query = `
      INSERT INTO otp_codes (id, user_id, email, phone, code, purpose, expires_at, attempts, is_used, created_at)
      VALUES (?, ?, ?, ?, ?, ?, ?, 0, false, NOW())
    `;

    await executeSingleQuery(query, [
      otpId,
      userId || null,
      email || null,
      phone || null,
      hashedCode,
      purpose,
      expiresAt
    ]);

    // Send OTP
    try {
      if (email) {
        await this.sendEmailOTP(email, code, purpose);
      } else if (phone) {
        await this.sendSMSOTP(phone, code, purpose);
      }
    } catch (error) {
      // If sending fails, delete the OTP record
      await executeSingleQuery('DELETE FROM otp_codes WHERE id = ?', [otpId]);
      throw new Error('Failed to send OTP');
    }

    return { otpId, expiresAt };
  }

  /**
   * Verify OTP
   */
  static async verifyOTP(
    code: string,
    email?: string,
    phone?: string,
    purpose: OtpPurpose = OtpPurpose.LOGIN
  ): Promise<{ isValid: boolean; userId?: string }> {
    if (!email && !phone) {
      throw new Error('Either email or phone must be provided');
    }

    // Find OTP record
    let query: string;
    let params: any[];

    if (email) {
      query = `
        SELECT id, user_id, code, expires_at, attempts, is_used
        FROM otp_codes
        WHERE email = ? AND purpose = ? AND is_used = false
        ORDER BY created_at DESC LIMIT 1
      `;
      params = [email, purpose];
    } else {
      query = `
        SELECT id, user_id, code, expires_at, attempts, is_used
        FROM otp_codes
        WHERE phone = ? AND purpose = ? AND is_used = false
        ORDER BY created_at DESC LIMIT 1
      `;
      params = [phone, purpose];
    }

    const otpRecords = await executeQuery<OtpCode>(query, params);

    if (otpRecords.length === 0) {
      return { isValid: false };
    }

    const otp = otpRecords[0];

    // Check if expired
    if (new Date() > new Date(otp.expires_at)) {
      await this.markOTPAsUsed(otp.id);
      return { isValid: false };
    }

    // Check attempts
    if (otp.attempts >= this.MAX_ATTEMPTS) {
      await this.markOTPAsUsed(otp.id);
      throw new Error('Maximum OTP attempts exceeded');
    }

    // Verify code
    const isValidCode = await this.verifyOTPCode(otp.code, code);

    if (!isValidCode) {
      // Increment attempts
      await executeSingleQuery(
        'UPDATE otp_codes SET attempts = attempts + 1 WHERE id = ?',
        [otp.id]
      );
      return { isValid: false };
    }

    // Mark as used
    await this.markOTPAsUsed(otp.id);

    return { isValid: true, userId: otp.user_id || undefined };
  }

  /**
   * Mark OTP as used
   */
  private static async markOTPAsUsed(otpId: string): Promise<void> {
    await executeSingleQuery(
      'UPDATE otp_codes SET is_used = true WHERE id = ?',
      [otpId]
    );
  }

  /**
   * Clean up expired OTPs
   */
  private static async cleanupExpiredOTPs(): Promise<void> {
    await executeSingleQuery(
      'DELETE FROM otp_codes WHERE expires_at < NOW() OR (is_used = true AND created_at < DATE_SUB(NOW(), INTERVAL 1 HOUR))'
    );
  }

  /**
   * Get OTP status (for debugging)
   */
  static async getOTPStatus(email?: string, phone?: string, purpose?: OtpPurpose): Promise<OtpCode[]> {
    let query = 'SELECT * FROM otp_codes WHERE 1=1';
    const params: any[] = [];

    if (email) {
      query += ' AND email = ?';
      params.push(email);
    }

    if (phone) {
      query += ' AND phone = ?';
      params.push(phone);
    }

    if (purpose) {
      query += ' AND purpose = ?';
      params.push(purpose);
    }

    query += ' ORDER BY created_at DESC LIMIT 10';

    return await executeQuery<OtpCode>(query, params);
  }
}