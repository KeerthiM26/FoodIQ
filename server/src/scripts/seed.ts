import { getPool } from '../config/database';
import dotenv from 'dotenv';

dotenv.config();

const seedDatabase = async () => {
  const pool = getPool();

  try {
    console.log('Seeding database with sample data...');

    // Check if we already have restaurant data
    const [restaurants] = await pool.execute('SELECT COUNT(*) as count FROM restaurant_profiles');
    const restaurantCount = (restaurants as any[])[0].count;

    if (restaurantCount > 0) {
      console.log('Database already has restaurant data, skipping seed');
      return;
    }

    // Ensure sample user exists
    const [existingUsers] = await pool.execute('SELECT id FROM users WHERE phone_number = ?', ['+911234567890']);
    let userId: string;

    if ((existingUsers as any[]).length === 0) {
      // Create the sample user
      await pool.execute(
        `INSERT INTO users (phone_number, full_name, is_phone_verified, role, status)
         VALUES ('+911234567890', 'Sample Restaurant Owner', TRUE, 'restaurant_owner', 'active')`
      );
      console.log('✅ Created sample user');
      const [newUser] = await pool.execute('SELECT id FROM users WHERE phone_number = ?', ['+911234567890']);
      userId = (newUser as any[])[0].id;
    } else {
      userId = (existingUsers as any[])[0].id;
      console.log('✅ Sample user already exists');
    }

    // Insert sample restaurant
    await pool.execute(`
      INSERT INTO restaurant_profiles (user_id, name, address, cuisine_type, phone, email, is_open) VALUES
      (?, 'Sample Restaurant', JSON_OBJECT('street', '123 Main St', 'city', 'City', 'state', 'State', 'zip', '12345'), 'Italian', '+1-555-0123', 'contact@samplerestaurant.com', true)
    `, [userId]);

    console.log('✅ Seeded restaurant_profiles table');

    // Get the inserted restaurant ID
    const [restaurantResult] = await pool.execute('SELECT id FROM restaurant_profiles WHERE user_id = ?', [userId]);
    const restaurantId = (restaurantResult as any[])[0].id;

    // Insert sample menu items
    await pool.execute(`
      INSERT INTO menu_items (restaurant_id, name, description, price, category, available) VALUES
      (?, 'Margherita Pizza', 'Fresh mozzarella, tomato sauce, basil', 12.99, 'Pizza', true),
      (?, 'Pepperoni Pizza', 'Pepperoni, mozzarella, tomato sauce', 14.99, 'Pizza', true),
      (?, 'Caesar Salad', 'Romaine lettuce, croutons, parmesan, caesar dressing', 8.99, 'Salads', true),
      (?, 'Spaghetti Carbonara', 'Spaghetti, pancetta, eggs, parmesan, black pepper', 13.99, 'Pasta', true),
      (?, 'Tiramisu', 'Classic Italian dessert with coffee and mascarpone', 6.99, 'Desserts', true)
    `, [restaurantId, restaurantId, restaurantId, restaurantId, restaurantId]);

    console.log('✅ Seeded menu_items table');
    console.log('🎉 Database seeding completed successfully!');
  } catch (error) {
    console.error('Seeding failed:', error);
    throw error;
  }
};

// Run seeder
async function runSeeder() {
  try {
    await seedDatabase();
    console.log('Seeding script completed successfully!');
    process.exit(0);
  } catch (error) {
    console.error('Seeding script failed:', error);
    process.exit(1);
  }
}

runSeeder();