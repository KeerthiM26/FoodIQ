import { FirebaseAuthService } from './authService';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:3004/api';

export interface ApiResponse<T = any> {
  success: boolean;
  message: string;
  data?: T;
  error?: string;
}

class ApiService {
  private async getAuthHeaders(): Promise<Record<string, string>> {
    const token = await FirebaseAuthService.getIdToken();

    return {
      'Content-Type': 'application/json',
      ...(token && { Authorization: `Bearer ${token}` }),
    };
  }

  private async request<T>(
    endpoint: string,
    options: RequestInit = {}
  ): Promise<ApiResponse<T>> {
    const url = `${API_BASE_URL}${endpoint}`;
    const headers = await this.getAuthHeaders();

    let response: Response;
    try {
      response = await fetch(url, {
        ...options,
        headers: {
          ...headers,
          ...options.headers,
        },
      });
    } catch (networkError) {
      console.error(`[API] Network error calling ${options.method || 'GET'} ${endpoint}:`, networkError);
      throw new Error(`Cannot reach the server. Make sure the backend is running on ${API_BASE_URL.replace('/api', '')}`);
    }

    const data = await response.json();

    if (!response.ok) {
      console.error(`[API] ${response.status} from ${options.method || 'GET'} ${endpoint}:`, data);
      throw new Error(data.message || `API request failed (${response.status})`);
    }

    return data;
  }

  // Auth endpoints
  async ensureUserExists(): Promise<ApiResponse<{ id: string; phone_number: string; full_name: string; role: string; isNewUser: boolean }>> {
    return this.request('/auth/ensure-user', { method: 'POST' });
  }

  async updateProfile(data: { full_name: string }): Promise<ApiResponse> {
    return this.request('/auth/profile', {
      method: 'PUT',
      body: JSON.stringify(data),
    });
  }

  // Upload endpoint
  async uploadImage(file: File): Promise<ApiResponse<{ imageUrl: string }>> {
    const token = await FirebaseAuthService.getIdToken();
    const formData = new FormData();
    formData.append('image', file);

    const url = `${API_BASE_URL}/upload`;
    const response = await fetch(url, {
      method: 'POST',
      headers: {
        ...(token && { Authorization: `Bearer ${token}` }),
        // Do NOT set Content-Type — browser sets it with boundary for multipart
      },
      body: formData,
    });

    const data = await response.json();
    if (!response.ok) {
      throw new Error(data.message || 'Image upload failed');
    }
    return data;
  }

  // Restaurant endpoints
  async getRestaurant() {
    return this.request('/restaurants');
  }

  async createRestaurant(restaurantData: {
    name: string;
    address?: string;
    cuisine_type?: string;
    food_type?: 'pure_veg' | 'non_veg' | 'both';
    phone?: string;
    email?: string;
    is_open?: boolean;
    operating_hours?: Record<string, { open: string; close: string; closed: boolean }>;
  }) {
    return this.request('/restaurants', {
      method: 'POST',
      body: JSON.stringify(restaurantData),
    });
  }

  async updateRestaurant(updates: Partial<{
    name: string;
    address?: string;
    cuisine_type?: string;
    food_type?: 'pure_veg' | 'non_veg' | 'both';
    phone?: string;
    email?: string;
    is_open?: boolean;
    operating_hours?: Record<string, { open: string; close: string; closed: boolean }>;
  }>) {
    return this.request('/restaurants', {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async toggleRestaurantStatus() {
    return this.request('/restaurants/toggle-status', {
      method: 'PATCH',
    });
  }

  // Menu item endpoints
  async getMenuItems() {
    return this.request('/menu-items');
  }

  async createMenuItem(itemData: {
    name: string;
    description?: string;
    price: number;
    image_url?: string;
    category: string;
    available?: boolean;
  }) {
    return this.request('/menu-items', {
      method: 'POST',
      body: JSON.stringify(itemData),
    });
  }

  async updateMenuItem(id: string, updates: Partial<{
    name: string;
    description?: string;
    price: number;
    image_url?: string;
    category: string;
    available?: boolean;
  }>) {
    return this.request(`/menu-items/${id}`, {
      method: 'PUT',
      body: JSON.stringify(updates),
    });
  }

  async deleteMenuItem(id: string) {
    return this.request(`/menu-items/${id}`, {
      method: 'DELETE',
    });
  }

  async toggleMenuItemAvailability(id: string) {
    return this.request(`/menu-items/${id}/toggle`, {
      method: 'PATCH',
    });
  }

  // Order endpoints
  async getOrders() {
    return this.request('/orders');
  }

  async getOrderStats() {
    return this.request('/orders/stats');
  }

  async getOrderDetail(id: string) {
    return this.request(`/orders/${id}`);
  }

  async updateOrderStatus(id: string, status: string) {
    return this.request(`/orders/${id}/status`, {
      method: 'PATCH',
      body: JSON.stringify({ status }),
    });
  }

  async seedDemoOrders() {
    return this.request('/orders/seed', {
      method: 'POST',
    });
  }
}

export const apiService = new ApiService();