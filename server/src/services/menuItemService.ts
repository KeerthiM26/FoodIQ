import { getPool } from '../config/database';
import { MenuItem, CreateMenuItemRequest, UpdateMenuItemRequest } from '../types';
import { v4 as uuidv4 } from 'uuid';
import { NutritionService } from './nutritionService';

export class MenuItemService {
  static async findByRestaurantId(restaurantId: string): Promise<MenuItem[]> {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT * FROM menu_items WHERE restaurant_id = ? ORDER BY created_at DESC',
      [restaurantId]
    );

    return rows as MenuItem[];
  }

  static async findById(id: string): Promise<MenuItem | null> {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT * FROM menu_items WHERE id = ?',
      [id]
    );

    const items = rows as MenuItem[];
    return items.length > 0 ? items[0] : null;
  }

  static async create(restaurantId: string, itemData: CreateMenuItemRequest): Promise<MenuItem> {
    const pool = getPool();
    const id = uuidv4();

    // Auto-calculate nutritional info
    const nutritionalInfo = NutritionService.analyzeDish({
      name: itemData.name,
      description: itemData.description,
      ingredients: itemData.ingredients,
      category: itemData.category,
    });

    await pool.execute(
      `INSERT INTO menu_items
       (id, restaurant_id, name, description, price, image_url, category, available, nutritional_info, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        id,
        restaurantId,
        itemData.name,
        itemData.description || null,
        itemData.price,
        itemData.image_url || null,
        itemData.category,
        itemData.available ?? true,
        JSON.stringify(nutritionalInfo)
      ]
    );

    const item = await this.findById(id);

    if (!item) {
      throw new Error('Failed to create menu item');
    }

    return item;
  }

  static async update(id: string, updates: UpdateMenuItemRequest): Promise<MenuItem | null> {
    const pool = getPool();
    const fields = [];
    const values = [];

    if (updates.name) {
      fields.push('name = ?');
      values.push(updates.name);
    }

    if (updates.description !== undefined) {
      fields.push('description = ?');
      values.push(updates.description);
    }

    if (updates.price !== undefined) {
      fields.push('price = ?');
      values.push(updates.price);
    }

    if (updates.image_url !== undefined) {
      fields.push('image_url = ?');
      values.push(updates.image_url);
    }

    if (updates.category) {
      fields.push('category = ?');
      values.push(updates.category);
    }

    if (updates.available !== undefined) {
      fields.push('available = ?');
      values.push(updates.available);
    }

    // Recalculate nutrition if name, description, or category changed
    if (updates.name || updates.description !== undefined || updates.category) {
      const existing = await this.findById(id);
      if (existing) {
        const nutritionalInfo = NutritionService.analyzeDish({
          name: updates.name || (existing as any).name,
          description: updates.description !== undefined ? updates.description : (existing as any).description,
          category: updates.category || (existing as any).category,
        });
        fields.push('nutritional_info = ?');
        values.push(JSON.stringify(nutritionalInfo));
      }
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    await pool.execute(
      `UPDATE menu_items SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    return this.findById(id);
  }

  static async delete(id: string): Promise<boolean> {
    const pool = getPool();
    const [result] = await pool.execute(
      'DELETE FROM menu_items WHERE id = ?',
      [id]
    );

    return (result as any).affectedRows > 0;
  }

  static async toggleAvailability(id: string): Promise<MenuItem | null> {
    const pool = getPool();
    await pool.execute(
      'UPDATE menu_items SET available = NOT available, updated_at = NOW() WHERE id = ?',
      [id]
    );

    return this.findById(id);
  }
}