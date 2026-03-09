import { Request, Response } from 'express';
import { AuthenticatedUser } from '../middlewares/auth';
import { MenuItemService } from '../services/menuItemService';
import { RestaurantService } from '../services/restaurantService';
import { userService } from '../services/userService';
import { CreateMenuItemRequest, UpdateMenuItemRequest, ApiResponse } from '../types';
import { NutritionService } from '../services/nutritionService';
import { getPool } from '../config/database';

export class MenuItemController {
  static async getMenuItems(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      // First get user and restaurant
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
        // User doesn't have a restaurant yet, return empty array
        res.json({
          success: true,
          message: 'No restaurant found, menu items will be available after creating a restaurant',
          data: []
        });
        return;
      }

      const menuItems = await MenuItemService.findByRestaurantId(restaurant.id);

      // Back-fill nutritional_info for any items that don't have it yet
      const pool = getPool();
      for (const item of menuItems) {
        if (!item.nutritional_info) {
          const info = NutritionService.analyzeDish({
            name: item.name,
            description: item.description,
            category: item.category as string,
          });
          (item as any).nutritional_info = info;
          // Persist so it's only calculated once
          pool.execute(
            'UPDATE menu_items SET nutritional_info = ? WHERE id = ?',
            [JSON.stringify(info), item.id]
          ).catch((err: unknown) => console.error('Failed to back-fill nutrition:', err));
        }
      }

      res.json({
        success: true,
        message: 'Menu items retrieved successfully',
        data: menuItems
      });
    } catch (error) {
      console.error('Get menu items error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async createMenuItem(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      const itemData: CreateMenuItemRequest = req.body;

      // Validate required fields
      if (!itemData.name || !itemData.category || itemData.price === undefined) {
        res.status(400).json({
          success: false,
          message: 'Name, category, and price are required'
        });
        return;
      }

      // First get user and restaurant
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

      const menuItem = await MenuItemService.create(restaurant.id, itemData);

      res.status(201).json({
        success: true,
        message: 'Menu item created successfully',
        data: menuItem
      });
    } catch (error) {
      console.error('Create menu item error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async updateMenuItem(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      const { id } = req.params;
      const updates: UpdateMenuItemRequest = req.body;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Valid menu item ID is required'
        });
        return;
      }

      // First get user and restaurant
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

      // Verify the menu item belongs to the user's restaurant
      const existingItem = await MenuItemService.findById(id);

      if (!existingItem || existingItem.restaurant_id !== restaurant.id) {
        res.status(404).json({
          success: false,
          message: 'Menu item not found'
        });
        return;
      }

      const updatedItem = await MenuItemService.update(id, updates);

      res.json({
        success: true,
        message: 'Menu item updated successfully',
        data: updatedItem
      });
    } catch (error) {
      console.error('Update menu item error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async deleteMenuItem(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      const { id } = req.params;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Valid menu item ID is required'
        });
        return;
      }

      // First get user and restaurant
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

      // Verify the menu item belongs to the user's restaurant
      const existingItem = await MenuItemService.findById(id);

      if (!existingItem || existingItem.restaurant_id !== restaurant.id) {
        res.status(404).json({
          success: false,
          message: 'Menu item not found'
        });
        return;
      }

      const deleted = await MenuItemService.delete(id);

      if (!deleted) {
        res.status(404).json({
          success: false,
          message: 'Menu item not found'
        });
        return;
      }

      res.json({
        success: true,
        message: 'Menu item deleted successfully'
      });
    } catch (error) {
      console.error('Delete menu item error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }

  static async toggleMenuItemAvailability(req: Request & { user?: AuthenticatedUser }, res: Response<ApiResponse>): Promise<void> {
    try {
      if (!req.user) {
        res.status(401).json({
          success: false,
          message: 'User not authenticated'
        });
        return;
      }

      const { id } = req.params;

      if (!id) {
        res.status(400).json({
          success: false,
          message: 'Valid menu item ID is required'
        });
        return;
      }

      // First get user and restaurant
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

      // Verify the menu item belongs to the user's restaurant
      const existingItem = await MenuItemService.findById(id);

      if (!existingItem || existingItem.restaurant_id !== restaurant.id) {
        res.status(404).json({
          success: false,
          message: 'Menu item not found'
        });
        return;
      }

      const updatedItem = await MenuItemService.toggleAvailability(id);

      res.json({
        success: true,
        message: 'Menu item availability updated successfully',
        data: updatedItem
      });
    } catch (error) {
      console.error('Toggle menu item availability error:', error);
      res.status(500).json({
        success: false,
        message: 'Internal server error'
      });
    }
  }
}
