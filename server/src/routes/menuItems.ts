import { Router } from 'express';
import { MenuItemController } from '../controllers/menuItemController';
import { authenticateFirebase } from '../middlewares/auth';

const router = Router();

// GET /api/menu-items - Get all menu items for user's restaurant
router.get('/', authenticateFirebase, MenuItemController.getMenuItems);

// POST /api/menu-items - Create menu item
router.post('/', authenticateFirebase, MenuItemController.createMenuItem);

// PUT /api/menu-items/:id - Update menu item
router.put('/:id', authenticateFirebase, MenuItemController.updateMenuItem);

// DELETE /api/menu-items/:id - Delete menu item
router.delete('/:id', authenticateFirebase, MenuItemController.deleteMenuItem);

// PATCH /api/menu-items/:id/toggle - Toggle menu item availability
router.patch('/:id/toggle', authenticateFirebase, MenuItemController.toggleMenuItemAvailability);

export default router;