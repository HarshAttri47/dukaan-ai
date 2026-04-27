import axios from 'axios';

const API = axios.create({
  baseURL: 'http://localhost:5000/api'
});

API.interceptors.request.use((req) => {
  const token = localStorage.getItem('token');
  if (token) req.headers.Authorization = `Bearer ${token}`;
  return req;
});

API.interceptors.response.use(
  (res) => res,
  (err) => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('shop');
      window.location.href = '/login';
    }
    return Promise.reject(err);
  }
);

export const authAPI = {
  register: (data) => API.post('/auth/register', data),
  login: (data) => API.post('/auth/login', data),
  getProfile: () => API.get('/auth/profile'),
  updateProfile: (data) => API.put('/auth/profile', data)
};

export const productAPI = {
  getAll: (params) => API.get('/products', { params }),
  getById: (id) => API.get(`/products/${id}`),
  add: (data) => API.post('/products', data),
  update: (id, data) => API.put(`/products/${id}`, data),
  delete: (id) => API.delete(`/products/${id}`),
  getLowStock: () => API.get('/products/low-stock'),
  getExpiring: () => API.get('/products/expiring'),
  getCategories: () => API.get('/products/categories')
};

export const billAPI = {
  create: (data) => API.post('/bills', data),
  getAll: (params) => API.get('/bills', { params }),
  getById: (id) => API.get(`/bills/${id}`),
  getToday: () => API.get('/bills/today')
};

export const udharAPI = {
  getAll: (params) => API.get('/udhar', { params }),
  add: (data) => API.post('/udhar', data),
  recordPayment: (id, data) => API.put(`/udhar/${id}/pay`, data),
  delete: (id) => API.delete(`/udhar/${id}`)
};

export const reportAPI = {
  getDashboard: () => API.get('/reports/dashboard'),
  getMonthly: (params) => API.get('/reports/monthly', { params }),
  getWeekly: () => API.get('/reports/weekly'),
  getTopProducts: (params) => API.get('/reports/top-products', { params }),
  getGST: (params) => API.get('/reports/gst', { params })
};

export const customerAPI = {
  getAll: (params) => API.get('/customers', { params }),
  getById: (id) => API.get(`/customers/${id}`),
  getTop: () => API.get('/customers/top'),
  redeemPoints: (id, data) => API.post(`/customers/${id}/redeem`, data)
};

export const aiAPI = {
  processCommand: (command) => API.post('/ai/command', { command })
};

export const whatsappAPI = {
  sendBill: (data) => API.post('/whatsapp/send-bill', data),
  sendUdharReminder: (data) => API.post('/whatsapp/send-udhar-reminder', data),
  sendBulkReminders: () => API.post('/whatsapp/send-bulk-reminders'),
  sendLowStockAlert: (data) => API.post('/whatsapp/low-stock-alert', data)
};

export default API;