import { Request, Response } from 'express';
import { AuthenticatedUser } from '../middlewares/auth';
import { userService } from '../services/userService';
import { ApiResponse } from '../types';

export class AuthController {
  static async ensureUserExists(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      // Find existing user or create new one
      let user = await userService.findByPhoneNumber(req.user.phone_number);
      let isNewUser = false;

      console.log(`📋 ensureUserExists: phone=${req.user.phone_number}, found=${!!user}, full_name="${user?.full_name}"`);

      if (!user) {
        user = await userService.create({
          phone_number: req.user.phone_number,
          full_name: '',
        });
        isNewUser = true;
        console.log(`🆕 New user registered: ${req.user.phone_number}`);
      } else if (!user.full_name || user.full_name.trim() === '' || user.full_name === 'User') {
        // User was auto-created by middleware but hasn't set their name yet
        isNewUser = true;
      }

      res.json({
        success: true,
        message: isNewUser ? 'New user registered successfully' : 'User logged in successfully',
        data: {
          id: user.id,
          phone_number: user.phone_number,
          full_name: user.full_name,
          role: user.role,
          isNewUser
        }
      });
    } catch (error) {
      console.error('Ensure user exists error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async updateProfile(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      const { full_name } = req.body;
      console.log(`📝 updateProfile: phone=${req.user.phone_number}, full_name="${full_name}"`);

      if (!full_name || full_name.trim().length === 0) {
        res.status(400).json({
          success: false,
          message: 'Full name is required'
        });
        return;
      }

      const user = await userService.findByPhoneNumber(req.user.phone_number);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found'
        });
        return;
      }

      const updatedUser = await userService.update(user.id, { full_name: full_name.trim() });
      console.log(`   ✅ Profile updated: id=${updatedUser.id}, full_name="${updatedUser.full_name}"`);

      res.json({
        success: true,
        message: 'Profile updated successfully',
        data: {
          id: updatedUser.id,
          phone_number: updatedUser.phone_number,
          full_name: updatedUser.full_name,
          role: updatedUser.role
        }
      });
    } catch (error) {
      console.error('Update profile error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}
