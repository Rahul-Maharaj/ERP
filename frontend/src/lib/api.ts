import axios, { AxiosError, InternalAxiosRequestConfig } from 'axios';

const BASE = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:5000/api/v1';

export const api = axios.create({
  baseURL: BASE,
  timeout: 30000,
  headers: { 'Content-Type': 'application/json' },
});

// ─── Request interceptor - inject token ───────────────────
api.interceptors.request.use((config: InternalAxiosRequestConfig) => {
  if (typeof window !== 'undefined') {
    const token = localStorage.getItem('accessToken');
    if (token) config.headers.Authorization = `Bearer ${token}`;
  }
  return config;
});

// ─── Response interceptor - auto refresh ──────────────────
let isRefreshing = false;
let queue: Array<{ resolve: (t: string) => void; reject: (e: any) => void }> = [];

api.interceptors.response.use(
  (res) => res,
  async (error: AxiosError) => {
    const original = error.config as any;
    if (error.response?.status === 401 && !original._retry) {
      if (isRefreshing) {
        return new Promise((resolve, reject) => {
          queue.push({ resolve, reject });
        }).then((token) => {
          original.headers.Authorization = `Bearer ${token}`;
          return api(original);
        });
      }
      original._retry = true;
      isRefreshing = true;
      try {
        const refreshToken = localStorage.getItem('refreshToken');
        if (!refreshToken) throw new Error('No refresh token');
        const { data } = await axios.post(`${BASE}/auth/refresh`, { refreshToken });
        const { accessToken, refreshToken: newRefresh } = data.data;
        localStorage.setItem('accessToken', accessToken);
        localStorage.setItem('refreshToken', newRefresh);
        queue.forEach((p) => p.resolve(accessToken));
        queue = [];
        original.headers.Authorization = `Bearer ${accessToken}`;
        return api(original);
      } catch (e) {
        queue.forEach((p) => p.reject(e));
        queue = [];
        localStorage.clear();
        window.location.href = '/login';
        return Promise.reject(e);
      } finally {
        isRefreshing = false;
      }
    }
    return Promise.reject(error);
  }
);

// ─── Typed API helpers ────────────────────────────────────
export const apiGet = <T>(url: string, params?: any) =>
  api.get<{ success: boolean; data: T }>(url, { params }).then((r) => r.data.data);

export const apiPost = <T>(url: string, data?: any) =>
  api.post<{ success: boolean; data: T; message: string }>(url, data).then((r) => r.data);

export const apiPut = <T>(url: string, data?: any) =>
  api.put<{ success: boolean; data: T; message: string }>(url, data).then((r) => r.data);

export const apiPatch = <T>(url: string, data?: any) =>
  api.patch<{ success: boolean; data: T; message: string }>(url, data).then((r) => r.data);

export const apiDelete = <T>(url: string) =>
  api.delete<{ success: boolean; data: T; message: string }>(url).then((r) => r.data);

// ─── Module APIs ──────────────────────────────────────────
export const authApi = {
  login: (d: { email: string; password: string }) => apiPost<any>('/auth/login', d),
  logout: (refreshToken: string) => apiPost('/auth/logout', { refreshToken }),
  me: () => apiGet<any>('/auth/me'),
  changePassword: (d: { currentPassword: string; newPassword: string }) => apiPost('/auth/change-password', d),
  registerUser: (d: any) => apiPost('/auth/register', d),
};

export const customersApi = {
  list: (p?: any) => apiGet<any>('/customers', p),
  get: (id: string) => apiGet<any>(`/customers/${id}`),
  create: (d: any) => apiPost<any>('/customers', d),
  update: (id: string, d: any) => apiPut<any>(`/customers/${id}`, d),
  delete: (id: string) => apiDelete(`/customers/${id}`),
  ledger: (id: string, p?: any) => apiGet<any>(`/customers/${id}/ledger`, p),
  analytics: (id: string) => apiGet<any>(`/customers/${id}/analytics`),
};

export const suppliersApi = {
  list: (p?: any) => apiGet<any>('/suppliers', p),
  get: (id: string) => apiGet<any>(`/suppliers/${id}`),
  create: (d: any) => apiPost<any>('/suppliers', d),
  update: (id: string, d: any) => apiPut<any>(`/suppliers/${id}`, d),
  delete: (id: string) => apiDelete(`/suppliers/${id}`),
};

export const productsApi = {
  list: (p?: any) => apiGet<any>('/products', p),
  get: (id: string) => apiGet<any>(`/products/${id}`),
  create: (d: any) => apiPost<any>('/products', d),
  update: (id: string, d: any) => apiPut<any>(`/products/${id}`, d),
  delete: (id: string) => apiDelete(`/products/${id}`),
  lowStock: () => apiGet<any>('/products/low-stock'),
};

export const ordersApi = {
  list: (p?: any) => apiGet<any>('/orders', p),
  get: (id: string) => apiGet<any>(`/orders/${id}`),
  create: (d: any) => apiPost<any>('/orders', d),
  update: (id: string, d: any) => apiPut<any>(`/orders/${id}`, d),
  updateStatus: (id: string, status: string) => apiPatch(`/orders/${id}/status`, { status }),
  delete: (id: string) => apiDelete(`/orders/${id}`),
};

export const quotationsApi = {
  list: (p?: any) => apiGet<any>('/quotations', p),
  get: (id: string) => apiGet<any>(`/quotations/${id}`),
  create: (d: any) => apiPost<any>('/quotations', d),
  updateStatus: (id: string, status: string) => apiPatch(`/quotations/${id}/status`, { status }),
  convertToOrder: (id: string) => apiPost(`/quotations/${id}/convert-to-order`),
};

export const invoicesApi = {
  list: (p?: any) => apiGet<any>('/invoices', p),
  get: (id: string) => apiGet<any>(`/invoices/${id}`),
  create: (d: any) => apiPost<any>('/invoices', d),
  updateStatus: (id: string, status: string) => apiPatch(`/invoices/${id}/status`, { status }),
  addPayment: (id: string, d: any) => apiPost(`/invoices/${id}/payment`, d),
  delete: (id: string) => apiDelete(`/invoices/${id}`),
};

export const purchasesApi = {
  list: (p?: any) => apiGet<any>('/purchases', p),
  get: (id: string) => apiGet<any>(`/purchases/${id}`),
  create: (d: any) => apiPost<any>('/purchases', d),
};

export const paymentsApi = {
  list: (p?: any) => apiGet<any>('/payments', p),
};

export const expensesApi = {
  list: (p?: any) => apiGet<any>('/expenses', p),
  create: (d: any) => apiPost<any>('/expenses', d),
  categories: () => apiGet<any>('/expenses/categories'),
};

export const accountingApi = {
  dashboard: () => apiGet<any>('/accounting/dashboard'),
  profitLoss: (p?: any) => apiGet<any>('/accounting/profit-loss', p),
  outstanding: () => apiGet<any>('/accounting/outstanding'),
};

export const inventoryApi = {
  movements: (p?: any) => apiGet<any>('/inventory/movements', p),
  adjust: (d: any) => apiPost('/inventory/adjust', d),
  valuation: () => apiGet<any>('/inventory/valuation'),
};

export const transportApi = {
  list: (p?: any) => apiGet<any>('/transport', p),
  create: (d: any) => apiPost<any>('/transport', d),
  update: (id: string, d: any) => apiPatch(`/transport/${id}`, d),
};

export const reportsApi = {
  sales: (p?: any) => apiGet<any>('/reports/sales', p),
  gst: (p?: any) => apiGet<any>('/reports/gst', p),
  outstanding: () => apiGet<any>('/reports/outstanding'),
};

export const analyticsApi = {
  dashboard: () => apiGet<any>('/analytics/dashboard'),
  monthlyRevenue: (year?: number) => apiGet<any>('/analytics/monthly-revenue', { year }),
};

export const usersApi = {
  list: () => apiGet<any>('/users'),
  update: (id: string, d: any) => apiPatch(`/users/${id}`, d),
  toggle: (id: string) => apiPatch(`/users/${id}/toggle`, {}),
};

export const auditApi = {
  list: (p?: any) => apiGet<any>('/audit', p),
};

export const settingsApi = {
  get: () => apiGet<any>('/settings'),
  update: (d: any) => apiPut('/settings', d),
};
