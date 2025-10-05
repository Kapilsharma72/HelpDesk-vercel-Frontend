import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:5001/api';

console.log('API Base URL:', API_BASE_URL); // Debug log to check the API base URL at runtime

// Create axios instance
const api = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
});

// Request interceptor to add auth token
api.interceptors.request.use(
  (config) => {
    const token = localStorage.getItem('token');
    if (token) {
      config.headers.Authorization = `Bearer ${token}`;
    }
    return config;
  },
  (error) => {
    return Promise.reject(error);
  }
);

// Response interceptor to handle errors
api.interceptors.response.use(
  (response) => response,
  (error) => {
    if (error.response?.status === 401) {
      localStorage.removeItem('token');
      localStorage.removeItem('user');
      // Only redirect if not already on login page
      if (window.location.pathname !== '/login') {
        window.location.href = '/login';
      }
    }
    return Promise.reject(error);
  }
);

// Auth API
export const authAPI = {
  register: (userData) => {
    console.log('API: Registering user with data:', userData);
    return api.post('/auth/register', userData);
  },
  login: (credentials) => {
    console.log('API: Logging in with credentials:', credentials);
    return api.post('/auth/login', credentials);
  },
  getProfile: () => {
    console.log('API: Getting profile');
    return api.get('/auth/profile');
  },
  getUsers: () => {
    console.log('API: Getting all users');
    return api.get('/auth/users');
  },
};

// Tickets API
export const ticketsAPI = {
  getTickets: (params = {}) => api.get('/tickets', { params }),
  getTicket: (id) => api.get(`/tickets/${id}`),
  createTicket: (ticketData, idempotencyKey) => 
    api.post('/tickets', ticketData, {
      headers: idempotencyKey ? { 'Idempotency-Key': idempotencyKey } : {}
    }),
  updateTicket: (id, updates) => api.patch(`/tickets/${id}`, updates),
  addComment: (id, comment) => api.post(`/tickets/${id}/comments`, comment),
  getSlaBreachedTickets: () => api.get('/tickets/admin/breached'),
};

// Health check
export const healthAPI = {
  check: () => api.get('/health'),
  getMeta: () => api.get('/_meta'),
  getHackathonManifest: () => api.get('/.well-known/hackathon.json'),
};

export default api;
