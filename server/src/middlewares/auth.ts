import { Request, Response, NextFunction } from 'express';
import { verifyFirebaseToken, auth } from '@/config/firebase';
import { UserRole, UserStatus } from '@/types';
import { executeQuery } from '@/config/database';

export interface AuthenticatedUser {
  id: string;
  phone_number: string;
  role: UserRole;
  status: UserStatus;
}

// Extend Express Request interface
declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

// Firebase token verification middleware
export const authenticateFirebase = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      res.status(401).json({
        success: false,
        error: 'Authorization header missing or invalid',
      });
      return;
    }

    const token = authHeader.substring(7); // Remove 'Bearer ' prefix

    if (!token) {
      res.status(401).json({
        success: false,
        error: 'Firebase ID token missing',
      });
      return;
    }

    // Verify Firebase token
    const decodedToken = await verifyFirebaseToken(token);

    // For mock authentication, look up or create user in the real database
    if (!auth) {
      const phoneNumber = decodedToken.phone_number || '+911234567890';
      console.log(`🔑 Auth middleware: phone=${phoneNumber}, path=${req.path}`);

      // Try to find the user in the database
      let users = await executeQuery<AuthenticatedUser>(
        'SELECT id, phone_number, role, status FROM users WHERE phone_number = ? AND status = ?',
        [phoneNumber, 'active']
      );
      console.log(`   Found ${users.length} user(s) for ${phoneNumber}`);

      // If user doesn't exist, create them
      if (users.length === 0) {
        try {
          const { v4: uuidv4 } = await import('uuid');
          const newId = uuidv4();
          await executeQuery(
            `INSERT INTO users (id, phone_number, full_name, is_phone_verified, role, status)
             VALUES (?, ?, ?, TRUE, 'restaurant_owner', 'active')`,
            [newId, phoneNumber, '']
          );
          console.log(`   ✅ Auto-created user for phone: ${phoneNumber} (id: ${newId})`);

          users = await executeQuery<AuthenticatedUser>(
            'SELECT id, phone_number, role, status FROM users WHERE id = ?',
            [newId]
          );
        } catch (insertError: any) {
          // Handle race condition: another request already inserted this user
          if (insertError.code === 'ER_DUP_ENTRY') {
            console.log(`⚠️ User already exists (race condition), re-fetching: ${phoneNumber}`);
            users = await executeQuery<AuthenticatedUser>(
              'SELECT id, phone_number, role, status FROM users WHERE phone_number = ?',
              [phoneNumber]
            );
          } else {
            throw insertError;
          }
        }
      }

      const user = users[0];
      req.user = {
        id: user.id,
        phone_number: user.phone_number,
        role: user.role,
        status: user.status
      };
      next();
      return;
    }

    // Production code: Get user from database by phone number (assuming decodedToken has phone_number)
    const users = await executeQuery<AuthenticatedUser>(
      'SELECT id, phone_number, role, status FROM users WHERE phone_number = ? AND status = ?',
      [decodedToken.phone_number, 'active']
    );

    if (users.length === 0) {
      res.status(401).json({
        success: false,
        error: 'User not found or inactive',
      });
      return;
    }

    const user = users[0];

    // Attach user to request object
    req.user = user;

    next();
  } catch (error) {
    console.error('Authentication error:', error);
    res.status(401).json({
      success: false,
      error: 'Invalid or expired token',
    });
  }
};

// Role-based authorization middleware
export const authorizeRoles = (...allowedRoles: UserRole[]) => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    if (!allowedRoles.includes(req.user.role)) {
      res.status(403).json({
        success: false,
        error: 'Insufficient permissions',
      });
      return;
    }

    next();
  };
};

// Specific role middlewares
export const requireCustomer = authorizeRoles('customer');
export const requireRestaurant = authorizeRoles('restaurant_owner');
export const requireAdmin = authorizeRoles('admin');
export const requireRestaurantOrAdmin = authorizeRoles('restaurant_owner', 'admin');
export const requireCustomerOrAdmin = authorizeRoles('customer', 'admin');

// Optional authentication middleware (doesn't fail if no token)
export const optionalAuthenticateFirebase = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    const authHeader = req.headers.authorization;

    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      // No token provided, continue without authentication
      next();
      return;
    }

    const token = authHeader.substring(7);

    if (!token) {
      next();
      return;
    }

    // Verify Firebase token
    const decodedToken = await verifyFirebaseToken(token);

    // Get user from database
    if (!auth) {
      // Mock user for development - look up real user from DB
      const phoneNumber = decodedToken.phone_number || '+911234567890';
      const users = await executeQuery<AuthenticatedUser>(
        'SELECT id, phone_number, role, status FROM users WHERE phone_number = ? AND status = ?',
        [phoneNumber, 'active']
      );
      if (users.length > 0) {
        req.user = users[0];
      }
      next();
      return;
    }

    const users = await executeQuery<AuthenticatedUser>(
      'SELECT id, phone_number, role, status FROM users WHERE phone_number = ? AND status = ?',
      [decodedToken.phone_number, 'active']
    );

    if (users.length > 0) {
      req.user = users[0];
    }

    next();
  } catch (error) {
    // Token verification failed, but continue without authentication
    console.warn('Optional authentication failed:', error instanceof Error ? error.message : String(error));
    next();
  }
};

// Middleware to check if user owns the resource
export const requireOwnership = (userIdField: string = 'user_id') => {
  return (req: Request, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    const resourceUserId = req.params[userIdField] || req.body[userIdField];

    if (!resourceUserId) {
      res.status(400).json({
        success: false,
        error: 'Resource user ID not found',
      });
      return;
    }

    if (req.user.id !== resourceUserId && req.user.role !== 'admin') {
      res.status(403).json({
        success: false,
        error: 'Access denied: You can only access your own resources',
      });
      return;
    }

    next();
  };
};

// Middleware to check restaurant ownership
export const requireRestaurantOwnership = async (
  req: Request,
  res: Response,
  next: NextFunction
): Promise<void> => {
  try {
    if (!req.user) {
      res.status(401).json({
        success: false,
        error: 'Authentication required',
      });
      return;
    }

    const restaurantId = req.params.restaurantId || req.params.id;

    if (!restaurantId) {
      res.status(400).json({
        success: false,
        error: 'Restaurant ID required',
      });
      return;
    }

    // Check if user owns the restaurant
    const restaurants = await executeQuery(
      'SELECT id FROM restaurant_profiles WHERE id = ? AND user_id = ?',
      [restaurantId, req.user.id]
    );

    if (restaurants.length === 0 && req.user.role !== 'admin') {
      res.status(403).json({
        success: false,
        error: 'Access denied: You can only manage your own restaurant',
      });
      return;
    }

    next();
  } catch (error) {
    console.error('Restaurant ownership check error:', error);
    res.status(500).json({
      success: false,
      error: 'Internal server error',
    });
  }
};