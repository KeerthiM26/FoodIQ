import { Request, Response } from 'express';
import { OrderService } from '../services/orderService.js';
import { RestaurantService } from '../services/restaurantService.js';
import { userService } from '../services/userService.js';

export class OrderController {

  /** GET /api/orders — list all orders for the logged-in owner's restaurant */
  static async getOrders(req: Request, res: Response) {
    try {
      const user = await userService.findByPhoneNumber(req.user!.phone_number);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found' });
        return;
      }

      const restaurant = await RestaurantService.findByUserId(user.id);
      if (!restaurant) {
        res.status(404).json({ success: false, message: 'Restaurant not found. Please create your restaurant first.' });
        return;
      }

      const orders = await OrderService.findByRestaurantId(restaurant.id);
      res.json({ success: true, data: orders });
    } catch (error) {
      console.error('Get orders error:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /** GET /api/orders/stats — aggregate stats for dashboard cards */
  static async getStats(req: Request, res: Response) {
    try {
      const user = await userService.findByPhoneNumber(req.user!.phone_number);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found' });
        return;
      }

      const restaurant = await RestaurantService.findByUserId(user.id);
      if (!restaurant) {
        res.status(404).json({ success: false, message: 'Restaurant not found' });
        return;
      }

      const stats = await OrderService.getStats(restaurant.id);
      res.json({ success: true, data: stats });
    } catch (error) {
      console.error('Get order stats error:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /** GET /api/orders/:id — single order with items */
  static async getOrderDetail(req: Request, res: Response) {
    try {
      const order = await OrderService.findById(req.params.id);
      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found' });
        return;
      }

      const items = await OrderService.getOrderItems(order.id);
      res.json({ success: true, data: { ...order, order_items: items } });
    } catch (error) {
      console.error('Get order detail error:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /** PATCH /api/orders/:id/status — update order status */
  static async updateStatus(req: Request, res: Response) {
    try {
      const { status } = req.body;
      const allowed = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
      if (!status || !allowed.includes(status)) {
        res.status(400).json({ success: false, message: `Status must be one of: ${allowed.join(', ')}` });
        return;
      }

      const order = await OrderService.updateStatus(req.params.id, status);
      if (!order) {
        res.status(404).json({ success: false, message: 'Order not found' });
        return;
      }

      res.json({ success: true, data: order, message: `Order status updated to ${status}` });
    } catch (error) {
      console.error('Update order status error:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }

  /** POST /api/orders/seed — seed demo orders for testing */
  static async seedDemo(req: Request, res: Response) {
    try {
      const user = await userService.findByPhoneNumber(req.user!.phone_number);
      if (!user) {
        res.status(404).json({ success: false, message: 'User not found' });
        return;
      }

      const restaurant = await RestaurantService.findByUserId(user.id);
      if (!restaurant) {
        res.status(404).json({ success: false, message: 'Restaurant not found' });
        return;
      }

      const created = await OrderService.seedDemoOrders(restaurant.id);
      res.json({ success: true, message: `${created} demo orders created`, data: { created } });
    } catch (error) {
      console.error('Seed demo orders error:', error);
      res.status(500).json({ success: false, message: 'Internal server error' });
    }
  }
}
