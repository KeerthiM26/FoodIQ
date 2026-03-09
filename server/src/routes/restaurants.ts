import { Router } from 'express';
import { RestaurantController } from '../controllers/restaurantController';
import { authenticateFirebase } from '../middlewares/auth';

const router = Router();

// GET /api/restaurants - Get user's restaurant
router.get('/', authenticateFirebase, RestaurantController.getRestaurant);

// POST /api/restaurants - Create restaurant
router.post('/', authenticateFirebase, RestaurantController.createRestaurant);

// PUT /api/restaurants - Update restaurant
router.put('/', authenticateFirebase, RestaurantController.updateRestaurant);

// PATCH /api/restaurants/toggle-status - Toggle open/closed
router.patch('/toggle-status', authenticateFirebase, RestaurantController.toggleStatus);

export default router;