import { v4 as uuidv4 } from 'uuid';
import { executeQuery, executeSingleQuery } from '@/config/database';
import { User, UserRole, UserStatus, UserService } from '@/types';

export class UserServiceImpl implements UserService {
  async findByPhoneNumber(phoneNumber: string): Promise<User | null> {
    try {
      const users = await executeQuery<User>(
        'SELECT * FROM users WHERE phone_number = ?',
        [phoneNumber]
      );
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      console.error('Error finding user by phone number:', error);
      throw error;
    }
  }

  async findById(id: string): Promise<User | null> {
    try {
      const users = await executeQuery<User>(
        'SELECT * FROM users WHERE id = ?',
        [id]
      );
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      console.error('Error finding user by ID:', error);
      throw error;
    }
  }

  async create(userData: Partial<User>): Promise<User> {
    try {
      const id = uuidv4();

      await executeSingleQuery(
        `INSERT INTO users (id, phone_number, full_name, is_phone_verified, role, status)
         VALUES (?, ?, ?, TRUE, ?, ?)`,
        [
          id,
          userData.phone_number!,
          userData.full_name || 'User',
          userData.role || 'restaurant_owner',
          userData.status || 'active',
        ]
      );

      // Fetch the created user
      const createdUser = await this.findById(id);
      if (!createdUser) {
        throw new Error('Failed to create user');
      }

      return createdUser;
    } catch (error) {
      console.error('Error creating user:', error);
      throw error;
    }
  }

  async update(id: string, userData: Partial<User>): Promise<User> {
    try {
      const updates: string[] = [];
      const values: any[] = [];
      const now = new Date();

      // Build dynamic update query
      Object.entries(userData).forEach(([key, value]) => {
        if (value !== undefined && key !== 'id' && key !== 'created_at') {
          updates.push(`${key} = ?`);
          values.push(value);
        }
      });

      if (updates.length === 0) {
        throw new Error('No valid fields to update');
      }

      updates.push('updated_at = ?');
      values.push(now);
      values.push(id);

      await executeSingleQuery(
        `UPDATE users SET ${updates.join(', ')} WHERE id = ?`,
        values
      );

      // Fetch updated user
      const updatedUser = await this.findById(id);
      if (!updatedUser) {
        throw new Error('User not found after update');
      }

      return updatedUser;
    } catch (error) {
      console.error('Error updating user:', error);
      throw error;
    }
  }

  async delete(id: string): Promise<void> {
    try {
      await executeSingleQuery(
        'UPDATE users SET status = ?, updated_at = ? WHERE id = ?',
        ['inactive', new Date(), id]
      );
    } catch (error) {
      console.error('Error deleting user:', error);
      throw error;
    }
  }

  async getUserWithProfile(id: string): Promise<User & { restaurant_profile?: any }> {
    try {
      const user = await this.findById(id);
      if (!user) {
        throw new Error('User not found');
      }

      if (user.role === 'restaurant_owner') {
        const profiles = await executeQuery(
          'SELECT * FROM restaurant_profiles WHERE user_id = ?',
          [id]
        );

        return {
          ...user,
          restaurant_profile: profiles.length > 0 ? profiles[0] : undefined,
        };
      }

      return user;
    } catch (error) {
      console.error('Error getting user with profile:', error);
      throw error;
    }
  }

  // Additional utility methods
  async findByEmail(email: string): Promise<User | null> {
    try {
      const users = await executeQuery<User>(
        'SELECT * FROM users WHERE email = ?',
        [email]
      );
      return users.length > 0 ? users[0] : null;
    } catch (error) {
      console.error('Error finding user by email:', error);
      throw error;
    }
  }

  async updateLastLogin(id: string): Promise<void> {
    try {
      await executeSingleQuery(
        'UPDATE users SET last_login_at = ?, updated_at = ? WHERE id = ?',
        [new Date(), new Date(), id]
      );
    } catch (error) {
      console.error('Error updating last login:', error);
      throw error;
    }
  }

  async getUsersByRole(role: UserRole): Promise<User[]> {
    try {
      return await executeQuery<User>(
        'SELECT * FROM users WHERE role = ? AND status = ? ORDER BY created_at DESC',
        [role, 'active']
      );
    } catch (error) {
      console.error('Error getting users by role:', error);
      throw error;
    }
  }

  async getUsersCount(): Promise<{ total: number; active: number; inactive: number }> {
    try {
      const [totalResult] = await executeQuery<{ count: number }>(
        'SELECT COUNT(*) as count FROM users'
      );

      const [activeResult] = await executeQuery<{ count: number }>(
        'SELECT COUNT(*) as count FROM users WHERE status = ?',
        ['active']
      );

      const [inactiveResult] = await executeQuery<{ count: number }>(
        'SELECT COUNT(*) as count FROM users WHERE status = ?',
        ['inactive']
      );

      return {
        total: totalResult.count,
        active: activeResult.count,
        inactive: inactiveResult.count,
      };
    } catch (error) {
      console.error('Error getting users count:', error);
      throw error;
    }
  }

  async searchUsers(query: string, limit: number = 20, offset: number = 0): Promise<User[]> {
    try {
      const searchTerm = `%${query}%`;
      return await executeQuery<User>(
        `SELECT * FROM users
         WHERE (email LIKE ? OR first_name LIKE ? OR last_name LIKE ?)
         AND status = ?
         ORDER BY created_at DESC
         LIMIT ? OFFSET ?`,
        [searchTerm, searchTerm, searchTerm, 'active', limit, offset]
      );
    } catch (error) {
      console.error('Error searching users:', error);
      throw error;
    }
  }
}

// Export singleton instance
export const userService = new UserServiceImpl();