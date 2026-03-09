import { Router } from 'express';
import { OrderController } from '../controllers/orderController.js';
import { authenticateFirebase } from '../middlewares/auth.js';

const router = Router();

// GET /api/orders — list all orders for the restaurant
router.get('/', authenticateFirebase, OrderController.getOrders);

// GET /api/orders/stats — aggregate counts & revenue
router.get('/stats', authenticateFirebase, OrderController.getStats);

// GET /api/orders/:id — single order with items
router.get('/:id', authenticateFirebase, OrderController.getOrderDetail);

// PATCH /api/orders/:id/status — update order status
router.patch('/:id/status', authenticateFirebase, OrderController.updateStatus);

// POST /api/orders/seed — seed demo orders for testing
router.post('/seed', authenticateFirebase, OrderController.seedDemo);

export default router;
