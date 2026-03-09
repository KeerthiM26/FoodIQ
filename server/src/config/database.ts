import mysql from 'mysql2/promise';
import dotenv from 'dotenv';

dotenv.config();

// Mock database for development
interface MockUser {
  id: string;
  firebase_uid: string;
  phone_number: string;
  first_name?: string;
  last_name?: string;
  role: string;
  status: string;
  created_at: Date;
  updated_at: Date;
}

class MockDatabase {
  private users: MockUser[] = [];
  private nextId = 1;

  async executeQuery<T>(query: string, params: any[] = []): Promise<T[]> {
    // Mock user queries
    if (query.includes('SELECT') && query.includes('users') && query.includes('firebase_uid = ?')) {
      const firebaseUid = params[0];
      const user = this.users.find(u => u.firebase_uid === firebaseUid);
      return user ? [user as T] : [];
    }

    if (query.includes('INSERT') && query.includes('users')) {
      const id = `user_${this.nextId++}`;
      const user: MockUser = {
        id,
        firebase_uid: params[0],
        phone_number: params[1] || '',
        first_name: params[2] || undefined,
        last_name: params[3] || undefined,
        role: 'restaurant_owner',
        status: 'active',
        created_at: new Date(),
        updated_at: new Date()
      };
      this.users.push(user);
      return [{ insertId: id }] as T[];
    }

    return [];
  }

  async executeSingleQuery(query: string, params: any[] = []): Promise<any> {
    return this.executeQuery(query, params);
  }
}

const mockDb = new MockDatabase();

export interface DatabaseConfig {
  host: string;
  port: number;
  user: string;
  password: string;
  database: string;
  connectionLimit: number;
  queueLimit: number;
  multipleStatements: boolean;
}


const dbConfig: DatabaseConfig = {
  host: process.env.DB_HOST || 'localhost',
  port: parseInt(process.env.DB_PORT || '3306'),
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'foodiq_db',
  connectionLimit: 10,
  queueLimit: 0,
  multipleStatements: true,
};


let pool: mysql.Pool | null = null;
let useMockDb = false; // Set to true for development without MySQL

export const getPool = (): any => {
  if (useMockDb) {
    return mockDb;
  }

  if (!pool) {
    pool = mysql.createPool(dbConfig);
  }
  return pool;
};

export const closePool = async (): Promise<void> => {
  if (pool) {
    await pool.end();
    pool = null;
  }
};

export const testConnection = async (): Promise<boolean> => {
  if (useMockDb) {
    console.log('✅ Using mock database for development');
    return true;
  }

  try {
    const connection = await getPool().getConnection();
    await connection.ping();
    connection.release();
    return true;
  } catch (error) {
    console.error('Database connection failed:', error);
    return false;
  }
};

// Execute query with connection from pool
export const executeQuery = async <T = any>(
  query: string,
  params: any[] = []
): Promise<T[]> => {
  try {
    const [rows] = await getPool().execute(query, params);
    return rows as T[];
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
};

// Execute single query (for INSERT, UPDATE, DELETE)
export const executeSingleQuery = async (
  query: string,
  params: any[] = []
): Promise<any> => {
  try {
    const [result] = await getPool().execute(query, params);
    return result;
  } catch (error) {
    console.error('Database query error:', error);
    throw error;
  }
};