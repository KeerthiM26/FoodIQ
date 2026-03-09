import { Request, Response } from 'express';
import { AuthenticatedUser } from '../middlewares/auth';
import { RestaurantService } from '../services/restaurantService';
import { userService } from '../services/userService';
import { CreateRestaurantRequest, ApiResponse } from '../types';

export class RestaurantController {
  static async getRestaurant(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      // First get user by phone number
      const user = await userService.findByPhoneNumber(req.user.phone_number);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found'
        });
        return;
      }

      const restaurant = await RestaurantService.findByUserId(user.id);

      if (!restaurant) {
        // User doesn't have a restaurant yet
        res.json({
          success: true,
          message: 'No restaurant found, please create a restaurant profile',
          data: null
        });
        return;
      }

      res.json({
        success: true,
        message: 'Restaurant retrieved successfully',
        data: restaurant
      });
    } catch (error) {
      console.error('Get restaurant error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async createRestaurant(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      const restaurantData: CreateRestaurantRequest = req.body;

      // Validate required fields
      if (!restaurantData.name) {
        res.status(400).json({
          success: false,
          message: 'Restaurant name is required'
        });
        return;
      }

      // Validate food_type - mandatory
      if (!restaurantData.food_type || !['pure_veg', 'non_veg', 'both'].includes(restaurantData.food_type)) {
        res.status(400).json({
          success: false,
          message: 'Food type is required. Must be pure_veg, non_veg, or both'
        });
        return;
      }

      // Validate phone number - must be exactly 10 digits if provided
      if (restaurantData.phone) {
        const phoneDigits = restaurantData.phone.replace(/\D/g, '');
        if (phoneDigits.length !== 10) {
          res.status(400).json({
            success: false,
            message: 'Phone number must be exactly 10 digits'
          });
          return;
        }
      }

      // First get user by phone number
      const user = await userService.findByPhoneNumber(req.user.phone_number);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found'
        });
        return;
      }

      // Check if user already has a restaurant
      const existingRestaurant = await RestaurantService.findByUserId(user.id);
      if (existingRestaurant) {
        res.status(400).json({
          success: false,
          message: 'User already has a restaurant'
        });
        return;
      }

      const restaurant = await RestaurantService.create(user.id, restaurantData);

      res.status(201).json({
        success: true,
        message: 'Restaurant created successfully',
        data: restaurant
      });
    } catch (error) {
      console.error('Create restaurant error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async updateRestaurant(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      const updates: Partial<CreateRestaurantRequest> = req.body;

      // Validate phone number - must be exactly 10 digits if provided
      if (updates.phone) {
        const phoneDigits = updates.phone.replace(/\D/g, '');
        if (phoneDigits.length !== 10) {
          res.status(400).json({
            success: false,
            message: 'Phone number must be exactly 10 digits'
          });
          return;
        }
      }

      // First get user by phone number
      const user = await userService.findByPhoneNumber(req.user.phone_number);

      if (!user) {
        res.status(404).json({
          success: false,
          message: 'User not found'
        });
        return;
      }

      const restaurant = await RestaurantService.findByUserId(user.id);

      if (!restaurant) {
        res.status(404).json({
          success: false,
          message: 'Restaurant not found'
        });
        return;
      }

      const updatedRestaurant = await RestaurantService.update(restaurant.id, updates);

      res.json({
        success: true,
        message: 'Restaurant updated successfully',
        data: updatedRestaurant
      });
    } catch (error) {
      console.error('Update restaurant error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async toggleStatus(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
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

      const restaurant = await RestaurantService.findByUserId(user.id);

      if (!restaurant) {
        res.status(404).json({
          success: false,
          message: 'Restaurant not found'
        });
        return;
      }

      const updatedRestaurant = await RestaurantService.toggleStatus(restaurant.id);

      res.json({
        success: true,
        message: `Restaurant is now ${updatedRestaurant?.is_open ? 'open' : 'closed'}`,
        data: updatedRestaurant
      });
    } catch (error) {
      console.error('Toggle restaurant status error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}
