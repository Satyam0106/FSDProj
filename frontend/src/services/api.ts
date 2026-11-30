const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000/api';

export interface ApiSuccessResponse<T> {
  success: true;
  message?: string;
  data: T;
}

export interface ApiErrorResponse {
  success: false;
  error: {
    code: string;
    message: string;
    details?: any;
  };
}

export class ApiClientError extends Error {
  public code: string;
  public status: number;
  public details?: any;

  constructor(message: string, code: string, status: number, details?: any) {
    super(message);
    this.name = 'ApiClientError';
    this.code = code;
    this.status = status;
    this.details = details;
  }
}

function getAuthToken(): string | null {
  return localStorage.getItem('payflow_auth_token');
}

export function setAuthToken(token: string | null) {
  if (token) {
    localStorage.setItem('payflow_auth_token', token);
  } else {
    localStorage.removeItem('payflow_auth_token');
  }
}

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token = getAuthToken();
  const headers = new Headers(options.headers || {});

  headers.set('Content-Type', 'application/json');
  if (token && !headers.has('Authorization')) {
    headers.set('Authorization', `Bearer ${token}`);
  }

  const url = `${API_BASE_URL}${endpoint}`;
  const response = await fetch(url, {
    ...options,
    headers,
  });

  const data = await response.json().catch(() => null);

  if (!response.ok || !data?.success) {
    const errorMsg = data?.error?.message || response.statusText || 'An error occurred';
    const errorCode = data?.error?.code || 'REQUEST_FAILED';
    throw new ApiClientError(errorMsg, errorCode, response.status, data?.error?.details);
  }

  return data.data;
}

export const api = {
  // Auth
  auth: {
    login: (credentials: { email: string; password: string }) =>
      request<{ user: any; token: string }>('/auth/login', {
        method: 'POST',
        body: JSON.stringify(credentials),
      }),
    register: (userData: { name: string; email: string; password: string; role?: string }) =>
      request<{ user: any; token: string }>('/auth/register', {
        method: 'POST',
        body: JSON.stringify(userData),
      }),
    getMe: () => request<{ user: any }>('/auth/me'),
  },

  // Products
  products: {
    list: (params?: { category?: string; sort?: string; search?: string }) => {
      const query = new URLSearchParams();
      if (params?.category) query.append('category', params.category);
      if (params?.sort) query.append('sort', params.sort);
      if (params?.search) query.append('search', params.search);
      const qs = query.toString() ? `?${query.toString()}` : '';
      return request<{ products: any[]; total: number }>(`/products${qs}`);
    },
    getById: (id: string) => request<{ product: any }>(`/products/${id}`),
  },

  // Inventory
  inventory: {
    checkBatch: (items: { productId: string; quantity: number }[]) =>
      request<{ allAvailable: boolean; items: any[] }>('/inventory/check', {
        method: 'POST',
        body: JSON.stringify({ items }),
      }),
  },

  // Orders
  orders: {
    create: (orderInput: {
      items: { productId: string; quantity: number }[];
      shippingAddress: {
        name: string;
        street: string;
        city: string;
        state: string;
        postalCode: string;
        country?: string;
        phone: string;
      };
    }) =>
      request<{ order: any }>('/orders', {
        method: 'POST',
        body: JSON.stringify(orderInput),
      }),
    list: () => request<{ orders: any[] }>('/orders'),
    getById: (id: string) => request<{ order: any }>(`/orders/${id}`),
  },

  // Payments
  payments: {
    process: (
      paymentInput: {
        orderId: string;
        paymentMethod: string;
        simulatorOutcome?: 'SUCCESS' | 'FAILED' | 'TIMEOUT';
      },
      idempotencyKey: string
    ) =>
      request<any>('/payments', {
        method: 'POST',
        headers: {
          'Idempotency-Key': idempotencyKey,
        },
        body: JSON.stringify(paymentInput),
      }),
    getById: (id: string) => request<{ payment: any }>(`/payments/${id}`),
  },

  // Notifications
  notifications: {
    list: () => request<{ notifications: any[]; unreadCount: number }>('/notifications'),
    markAsRead: (id: string) =>
      request<any>(`/notifications/${id}/read`, { method: 'PATCH' }),
    markAllAsRead: () =>
      request<any>(`/notifications/read-all`, { method: 'PATCH' }),
  },

  // Ledger
  ledger: {
    list: () => request<{ entries: any[] }>('/ledger'),
    getByPaymentId: (paymentId: string) =>
      request<{ entries: any[] }>(`/ledger/payment/${paymentId}`),
  },
};
