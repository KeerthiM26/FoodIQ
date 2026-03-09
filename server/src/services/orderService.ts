import { getPool } from '../config/database.js';
import { v4 as uuidv4 } from 'uuid';

export interface OrderRow {
  id: string;
  user_id: string;
  restaurant_id: string;
  order_number: string;
  order_type: 'delivery' | 'takeaway' | 'dine_in';
  status: 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';
  subtotal: number;
  tax_amount: number;
  delivery_fee: number;
  discount_amount: number;
  total_amount: number;
  payment_method: 'cash' | 'card' | 'digital_wallet' | null;
  payment_status: 'pending' | 'paid' | 'failed' | 'refunded';
  delivery_address: any;
  special_instructions: string | null;
  estimated_delivery_time: string | null;
  actual_delivery_time: string | null;
  created_at: string;
  updated_at: string;
}

export interface OrderItemRow {
  id: string;
  order_id: string;
  menu_item_id: string | null;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_requests: string | null;
  item_customizations: any;
  created_at: string;
  // Joined fields
  item_name?: string;
  item_image?: string;
}

export class OrderService {

  /** Get all orders for a restaurant, newest first */
  static async findByRestaurantId(restaurantId: string): Promise<OrderRow[]> {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT * FROM orders WHERE restaurant_id = ? ORDER BY created_at DESC`,
      [restaurantId]
    );
    return rows as OrderRow[];
  }

  /** Get a single order by ID */
  static async findById(orderId: string): Promise<OrderRow | null> {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT * FROM orders WHERE id = ?`,
      [orderId]
    );
    const list = rows as OrderRow[];
    return list.length > 0 ? list[0] : null;
  }

  /** Get order items with menu item name joined */
  static async getOrderItems(orderId: string): Promise<OrderItemRow[]> {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT oi.*, mi.name AS item_name, mi.image_url AS item_image
       FROM order_items oi
       LEFT JOIN menu_items mi ON oi.menu_item_id = mi.id
       WHERE oi.order_id = ?
       ORDER BY oi.created_at ASC`,
      [orderId]
    );
    return rows as OrderItemRow[];
  }

  /** Update order status */
  static async updateStatus(
    orderId: string,
    status: OrderRow['status']
  ): Promise<OrderRow | null> {
    const pool = getPool();
    await pool.execute(
      `UPDATE orders SET status = ?, updated_at = NOW() WHERE id = ?`,
      [status, orderId]
    );
    return this.findById(orderId);
  }

  /** Update payment status */
  static async updatePaymentStatus(
    orderId: string,
    paymentStatus: OrderRow['payment_status']
  ): Promise<OrderRow | null> {
    const pool = getPool();
    await pool.execute(
      `UPDATE orders SET payment_status = ?, updated_at = NOW() WHERE id = ?`,
      [paymentStatus, orderId]
    );
    return this.findById(orderId);
  }

  /** Get order count stats for a restaurant */
  static async getStats(restaurantId: string) {
    const pool = getPool();
    const [rows] = await pool.execute(
      `SELECT
         COUNT(*) AS total,
         SUM(CASE WHEN status = 'pending' THEN 1 ELSE 0 END) AS pending,
         SUM(CASE WHEN status = 'confirmed' THEN 1 ELSE 0 END) AS confirmed,
         SUM(CASE WHEN status = 'preparing' THEN 1 ELSE 0 END) AS preparing,
         SUM(CASE WHEN status = 'ready' THEN 1 ELSE 0 END) AS ready,
         SUM(CASE WHEN status = 'delivered' THEN 1 ELSE 0 END) AS delivered,
         SUM(CASE WHEN status = 'cancelled' THEN 1 ELSE 0 END) AS cancelled,
         COALESCE(SUM(total_amount), 0) AS total_revenue
       FROM orders
       WHERE restaurant_id = ?`,
      [restaurantId]
    );
    return (rows as any[])[0];
  }

  /** Seed demo orders for a restaurant (for testing) */
  static async seedDemoOrders(restaurantId: string): Promise<number> {
    const pool = getPool();

    // Check if orders already exist
    const [existing] = await pool.execute(
      `SELECT COUNT(*) AS cnt FROM orders WHERE restaurant_id = ?`,
      [restaurantId]
    );
    if ((existing as any[])[0].cnt > 0) return 0;

    // Get menu items for this restaurant
    const [menuRows] = await pool.execute(
      `SELECT id, name, price FROM menu_items WHERE restaurant_id = ? AND available = TRUE LIMIT 10`,
      [restaurantId]
    );
    const menuItems = menuRows as { id: string; name: string; price: number }[];
    if (menuItems.length === 0) return 0;

    // Get a user to assign as customer (use restaurant owner for demo)
    const [userRows] = await pool.execute(
      `SELECT user_id FROM restaurant_profiles WHERE id = ?`,
      [restaurantId]
    );
    const userId = (userRows as any[])[0]?.user_id;
    if (!userId) return 0;

    const orderTypes: OrderRow['order_type'][] = ['dine_in', 'takeaway', 'delivery'];
    const statuses: OrderRow['status'][] = ['pending', 'confirmed', 'preparing', 'ready', 'delivered', 'cancelled'];
    const paymentMethods: ('cash' | 'card' | 'digital_wallet')[] = ['cash', 'card', 'digital_wallet'];
    const customerNames = ['Rahul Sharma', 'Priya Patel', 'Arjun Reddy', 'Sneha Gupta', 'Vikram Singh'];
    const customerPhones = ['9876543210', '9876543211', '9876543212', '9876543213', '9876543214'];

    let created = 0;
    for (let i = 0; i < 5; i++) {
      const orderId = uuidv4();
      const orderType = orderTypes[i % orderTypes.length];
      const status = statuses[i % statuses.length];
      const paymentMethod = paymentMethods[i % paymentMethods.length];

      // Pick 1-3 random menu items
      const itemCount = 1 + Math.floor(Math.random() * Math.min(3, menuItems.length));
      const pickedItems = [...menuItems].sort(() => Math.random() - 0.5).slice(0, itemCount);
      const subtotal = pickedItems.reduce((sum, mi) => sum + Number(mi.price) * (1 + Math.floor(Math.random() * 2)), 0);
      const tax = Math.round(subtotal * 5) / 100; // 5% tax
      const deliveryFee = orderType === 'delivery' ? 30 : 0;
      const total = subtotal + tax + deliveryFee;

      const orderNumber = `FIQ-${Date.now().toString(36).toUpperCase()}-${(i + 1).toString().padStart(3, '0')}`;

      // Create offset dates so orders don't all have the same timestamp
      const createdAt = new Date(Date.now() - (4 - i) * 3600 * 1000);

      await pool.execute(
        `INSERT INTO orders (id, user_id, restaurant_id, order_number, order_type, status,
         subtotal, tax_amount, delivery_fee, discount_amount, total_amount,
         payment_method, payment_status, delivery_address, special_instructions, created_at, updated_at)
         VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, 0, ?, ?, ?, ?, ?, ?, ?)`,
        [
          orderId, userId, restaurantId, orderNumber, orderType, status,
          subtotal, tax, deliveryFee, total,
          paymentMethod,
          status === 'delivered' ? 'paid' : 'pending',
          orderType === 'delivery'
            ? JSON.stringify({ name: customerNames[i], phone: customerPhones[i], street: '123 Main St', city: 'Bangalore' })
            : null,
          i === 2 ? 'Extra spicy please' : null,
          createdAt, createdAt
        ]
      );

      // Insert order items
      for (const mi of pickedItems) {
        const qty = 1 + Math.floor(Math.random() * 2);
        await pool.execute(
          `INSERT INTO order_items (id, order_id, menu_item_id, quantity, unit_price, total_price)
           VALUES (?, ?, ?, ?, ?, ?)`,
          [uuidv4(), orderId, mi.id, qty, mi.price, Number(mi.price) * qty]
        );
      }

      created++;
    }

    return created;
  }
}
