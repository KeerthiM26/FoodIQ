import { Request } from 'express';

// User roles
export type UserRole = 'customer' | 'restaurant_owner' | 'admin';

// User status
export type UserStatus = 'active' | 'inactive' | 'suspended';

// Order status
export type OrderStatus = 'pending' | 'confirmed' | 'preparing' | 'ready' | 'delivered' | 'cancelled';

// Reservation status
export type ReservationStatus = 'pending' | 'confirmed' | 'completed' | 'cancelled';

// Payment status
export type PaymentStatus = 'pending' | 'paid' | 'failed' | 'refunded';

// Menu item category
export type MenuItemCategory = 'appetizer' | 'main_course' | 'dessert' | 'beverage' | 'side';

// OTP Purpose enum
export enum OtpPurpose {
  PHONE_VERIFICATION = 'phone_verification',
  LOGIN = 'login',
  PASSWORD_RESET = 'password_reset'
}

// JWT Payload interface
export interface JWTPayload {
  userId: string;
  phone_number: string;
  role: UserRole;
  iat?: number;
  exp?: number;
}

// Auth Response interface
export interface AuthResponse {
  accessToken: string;
  refreshToken: string;
  user: User;
  expiresIn: number;
}

// OTP Code interface
export interface OtpCode {
  id: string;
  user_id?: string;
  code: string;
  email?: string;
  phone?: string;
  purpose: OtpPurpose;
  expires_at: Date;
  attempts: number;
  max_attempts: number;
  is_used: boolean;
  created_at: Date;
  updated_at: Date;
}

// Restaurant interface (alias for RestaurantProfile for backward compatibility)
export interface Restaurant extends BaseEntity {
  user_id: string;
  name: string;
  description?: string;
  address: string;
  phone: string;
  email: string;
  logo_url?: string;
  cover_image_url?: string;
  cuisine_type?: string;
  food_type?: 'pure_veg' | 'non_veg' | 'both';
  price_range?: '₹' | '₹₹' | '₹₹₹' | '₹₹₹₹';
  rating?: number;
  is_open: boolean;
  operating_hours?: Record<string, any>;
  delivery_radius?: number;
  minimum_order?: number;
  delivery_fee?: number;
  tax_rate?: number;
}

// Create Restaurant Request interface
export interface CreateRestaurantRequest {
  name: string;
  description?: string;
  address: string;
  phone: string;
  email: string;
  cuisine_type?: string;
  food_type?: 'pure_veg' | 'non_veg' | 'both';
  is_open?: boolean;
  price_range?: '₹' | '₹₹' | '₹₹₹' | '₹₹₹₹';
  operating_hours?: Record<string, any>;
  delivery_radius?: number;
  minimum_order?: number;
  delivery_fee?: number;
  tax_rate?: number;
}

// Create Menu Item Request interface
export interface CreateMenuItemRequest {
  name: string;
  description?: string;
  price: number;
  category: MenuItemCategory;
  image_url?: string;
  available?: boolean;
  ingredients?: string[];
  allergens?: string[];
  preparation_time?: number;
  calories?: number;
  is_vegetarian?: boolean;
  is_vegan?: boolean;
  is_gluten_free?: boolean;
  spicy_level?: 'mild' | 'medium' | 'hot' | 'very_hot';
}

// Update Menu Item Request interface
export interface UpdateMenuItemRequest extends Partial<CreateMenuItemRequest> {
  available?: boolean;
}

// Base entity interface
export interface BaseEntity {
  id: string;
  created_at: Date;
  updated_at: Date;
}

// User interface
export interface User extends BaseEntity {
  phone_number: string;
  password_hash?: string;
  full_name?: string;
  is_email_verified?: boolean;
  is_phone_verified?: boolean;
  role: UserRole;
  status: UserStatus;
}

// Restaurant profile interface
export interface RestaurantProfile extends BaseEntity {
  user_id: string;
  name: string;
  description?: string;
  address: string;
  phone: string;
  email: string;
  logo_url?: string;
  cover_image_url?: string;
  cuisine_type: string[];
  price_range: '₹' | '₹₹' | '₹₹₹' | '₹₹₹₹';
  rating: number;
  total_reviews: number;
  is_open: boolean;
  opening_hours: Record<string, { open: string; close: string }>;
  delivery_radius_km?: number;
  minimum_order_amount?: number;
  delivery_fee?: number;
  estimated_delivery_time_min?: number;
}

// Menu item interface
export interface MenuItem extends BaseEntity {
  restaurant_id: string;
  name: string;
  description?: string;
  price: number;
  category: MenuItemCategory;
  image_url?: string;
  is_available: boolean;
  is_vegetarian: boolean;
  is_vegan: boolean;
  contains_nuts: boolean;
  contains_gluten: boolean;
  spicy_level: 0 | 1 | 2 | 3;
  preparation_time_min?: number;
  allergens?: string[];
  nutritional_info?: Record<string, any>;
}

// Order interface
export interface Order extends BaseEntity {
  customer_id: string;
  restaurant_id: string;
  order_number: string;
  status: OrderStatus;
  total_amount: number;
  delivery_fee: number;
  tax_amount: number;
  discount_amount?: number;
  final_amount: number;
  payment_status: PaymentStatus;
  payment_method?: string;
  delivery_address: string;
  delivery_instructions?: string;
  estimated_delivery_time?: Date;
  actual_delivery_time?: Date;
  special_requests?: string;
}

// Order item interface
export interface OrderItem extends BaseEntity {
  order_id: string;
  menu_item_id: string;
  quantity: number;
  unit_price: number;
  total_price: number;
  special_instructions?: string;
  item_name: string; // Denormalized for performance
  item_description?: string; // Denormalized for performance
}

// Reservation interface
export interface Reservation extends BaseEntity {
  customer_id: string;
  restaurant_id: string;
  reservation_date: Date;
  party_size: number;
  status: ReservationStatus;
  customer_name: string;
  customer_phone: string;
  customer_email: string;
  special_requests?: string;
  table_preference?: string;
}

// Review interface
export interface Review extends BaseEntity {
  customer_id: string;
  restaurant_id: string;
  order_id?: string;
  rating: number;
  comment?: string;
  response?: string;
  response_date?: Date;
  is_verified_purchase: boolean;
  helpful_count: number;
}

// User session interface
export interface UserSession extends BaseEntity {
  user_id: string;
  device_info?: Record<string, any>;
  ip_address?: string;
  user_agent?: string;
  last_activity_at: Date;
  is_active: boolean;
}

// Notification interface
export interface Notification extends BaseEntity {
  user_id: string;
  type: 'order' | 'reservation' | 'promotion' | 'system';
  title: string;
  message: string;
  is_read: boolean;
  read_at?: Date;
  data?: Record<string, any>;
}

// Firebase decoded token interface
export interface FirebaseDecodedToken {
  uid: string;
  email?: string;
  email_verified?: boolean;
  phone_number?: string;
  name?: string;
  picture?: string;
  iat: number;
  exp: number;
  aud: string;
  iss: string;
  sub: string;
}

// Extended Request interface with user info
export interface AuthenticatedRequest extends Request {
  user?: {
    id: string;
    phone_number: string;
    role: UserRole;
    status: UserStatus;
  };
}

// Declaration merging to extend Express Request
declare global {
  namespace Express {
    interface Request {
      user?: {
        id: string;
        phone_number: string;
        role: UserRole;
        status: UserStatus;
      };
    }
  }
}

// API Response interfaces
export interface ApiResponse<T = any> {
  success: boolean;
  data?: T;
  message?: string;
  error?: string;
  errors?: Record<string, string[]>;
}

export interface PaginatedResponse<T> extends ApiResponse<T[]> {
  pagination: {
    page: number;
    limit: number;
    total: number;
    total_pages: number;
  };
}

// Validation interfaces
export interface ValidationError {
  field: string;
  message: string;
}

export interface ValidationResult {
  isValid: boolean;
  errors: ValidationError[];
}

// Service interfaces
export interface UserService {
  findByPhoneNumber(phoneNumber: string): Promise<User | null>;
  findById(id: string): Promise<User | null>;
  create(userData: Partial<User>): Promise<User>;
  update(id: string, userData: Partial<User>): Promise<User>;
  delete(id: string): Promise<void>;
  getUserWithProfile(id: string): Promise<User & { restaurant_profile?: RestaurantProfile }>;
}

export interface RestaurantService {
  findById(id: string): Promise<RestaurantProfile | null>;
  findByUserId(userId: string): Promise<RestaurantProfile | null>;
  create(restaurantData: Partial<RestaurantProfile>): Promise<RestaurantProfile>;
  update(id: string, restaurantData: Partial<RestaurantProfile>): Promise<RestaurantProfile>;
  getMenuItems(restaurantId: string): Promise<MenuItem[]>;
  updateOperatingHours(restaurantId: string, hours: Record<string, any>): Promise<void>;
}

export interface MenuService {
  findById(id: string): Promise<MenuItem | null>;
  findByRestaurantId(restaurantId: string): Promise<MenuItem[]>;
  create(menuItemData: Partial<MenuItem>): Promise<MenuItem>;
  update(id: string, menuItemData: Partial<MenuItem>): Promise<MenuItem>;
  delete(id: string): Promise<void>;
  updateAvailability(id: string, isAvailable: boolean): Promise<void>;
}

export interface OrderService {
  findById(id: string): Promise<Order | null>;
  findByCustomerId(customerId: string): Promise<Order[]>;
  findByRestaurantId(restaurantId: string): Promise<Order[]>;
  create(orderData: Partial<Order>): Promise<Order>;
  updateStatus(id: string, status: OrderStatus): Promise<Order>;
  getOrderItems(orderId: string): Promise<OrderItem[]>;
  calculateTotal(items: OrderItem[], deliveryFee?: number, taxRate?: number): number;
}

export interface ReservationService {
  findById(id: string): Promise<Reservation | null>;
  findByCustomerId(customerId: string): Promise<Reservation[]>;
  findByRestaurantId(restaurantId: string, date?: Date): Promise<Reservation[]>;
  create(reservationData: Partial<Reservation>): Promise<Reservation>;
  updateStatus(id: string, status: ReservationStatus): Promise<Reservation>;
  checkAvailability(restaurantId: string, date: Date, partySize: number): Promise<boolean>;
}

// Database query result types
export type UserRow = User;
export type RestaurantProfileRow = RestaurantProfile;
export type MenuItemRow = MenuItem;
export type OrderRow = Order;
export type OrderItemRow = OrderItem;
export type ReservationRow = Reservation;
export type ReviewRow = Review;
export type UserSessionRow = UserSession;
export type NotificationRow = Notification;