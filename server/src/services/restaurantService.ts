import { getPool } from '../config/database';
import { Restaurant, CreateRestaurantRequest } from '../types';
import { v4 as uuidv4 } from 'uuid';

export class RestaurantService {
  static async findByUserId(userId: string): Promise<Restaurant | null> {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT * FROM restaurant_profiles WHERE user_id = ?',
      [userId]
    );

    const restaurants = rows as Restaurant[];
    return restaurants.length > 0 ? restaurants[0] : null;
  }

  static async findById(id: string): Promise<Restaurant | null> {
    const pool = getPool();
    const [rows] = await pool.execute(
      'SELECT * FROM restaurant_profiles WHERE id = ?',
      [id]
    );

    const restaurants = rows as Restaurant[];
    return restaurants.length > 0 ? restaurants[0] : null;
  }

  static async create(userId: string, restaurantData: CreateRestaurantRequest): Promise<Restaurant> {
    const pool = getPool();
    const id = uuidv4();

    // address column is JSON — wrap plain string as JSON, pass objects as-is
    let addressValue: string | null = null;
    if (restaurantData.address) {
      addressValue = typeof restaurantData.address === 'string'
        ? JSON.stringify({ street: restaurantData.address })
        : JSON.stringify(restaurantData.address);
    }
    
    // operating_hours / opening_hours column is JSON
    let hoursValue: string | null = null;
    if (restaurantData.operating_hours) {
      hoursValue = typeof restaurantData.operating_hours === 'string'
        ? restaurantData.operating_hours
        : JSON.stringify(restaurantData.operating_hours);
    }

    const [result] = await pool.execute(
      `INSERT INTO restaurant_profiles
       (id, user_id, name, description, address, phone, email, cuisine_type, food_type, is_open, opening_hours, created_at, updated_at)
       VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, NOW(), NOW())`,
      [
        id,
        userId,
        restaurantData.name,
        restaurantData.description || null,
        addressValue,
        restaurantData.phone || null,
        restaurantData.email || null,
        restaurantData.cuisine_type || null,
        restaurantData.food_type || null,
        restaurantData.is_open !== undefined ? restaurantData.is_open : true,
        hoursValue
      ]
    );

    const restaurant = await this.findById(id);

    if (!restaurant) {
      throw new Error('Failed to create restaurant');
    }

    return restaurant;
  }

  static async update(id: string, updates: Partial<CreateRestaurantRequest>): Promise<Restaurant | null> {
    const pool = getPool();
    const fields = [];
    const values = [];

    if (updates.name) {
      fields.push('name = ?');
      values.push(updates.name);
    }

    if (updates.address !== undefined) {
      fields.push('address = ?');
      if (updates.address) {
        values.push(typeof updates.address === 'string'
          ? JSON.stringify({ street: updates.address })
          : JSON.stringify(updates.address));
      } else {
        values.push(null);
      }
    }

    if (updates.cuisine_type !== undefined) {
      fields.push('cuisine_type = ?');
      values.push(updates.cuisine_type);
    }

    if (updates.food_type !== undefined) {
      fields.push('food_type = ?');
      values.push(updates.food_type);
    }

    if (updates.phone !== undefined) {
      fields.push('phone = ?');
      values.push(updates.phone);
    }

    if (updates.email !== undefined) {
      fields.push('email = ?');
      values.push(updates.email);
    }

    if (updates.is_open !== undefined) {
      fields.push('is_open = ?');
      values.push(updates.is_open);
    }

    if (updates.operating_hours !== undefined) {
      fields.push('opening_hours = ?');
      if (updates.operating_hours) {
        values.push(typeof updates.operating_hours === 'string'
          ? updates.operating_hours
          : JSON.stringify(updates.operating_hours));
      } else {
        values.push(null);
      }
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    fields.push('updated_at = NOW()');
    values.push(id);

    await pool.execute(
      `UPDATE restaurant_profiles SET ${fields.join(', ')} WHERE id = ?`,
      values
    );

    return this.findById(id);
  }

  static async delete(id: string): Promise<boolean> {
    const pool = getPool();
    const [result] = await pool.execute(
      'DELETE FROM restaurant_profiles WHERE id = ?',
      [id]
    );

    return (result as any).affectedRows > 0;
  }

  static async toggleStatus(id: string): Promise<Restaurant | null> {
    const pool = getPool();
    await pool.execute(
      'UPDATE restaurant_profiles SET is_open = NOT is_open, updated_at = NOW() WHERE id = ?',
      [id]
    );

    return this.findById(id);
  }
}