import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || 'http://localhost:5000/api/v1';

// Create Centralized Axios Client
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
});

// Reference to Clerk's getToken function (injected at runtime)
let tokenProvider = null;

export const setTokenProvider = (provider) => {
  tokenProvider = provider;
};

// Request Interceptor: Injects Clerk Session Bearer Token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      if (tokenProvider) {
        const token = await tokenProvider();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      }
    } catch (err) {
      console.warn('[API Client] Failed to acquire auth token for request:', err);
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response Interceptor: Formats Responses & Uniformly Handles Errors
apiClient.interceptors.response.use(
  (response) => {
    // Backend standard envelope is { success: true, data: ..., meta: ... }
    return response.data;
  },
  (error) => {
    const errorPayload = {
      status: error.response?.status || 500,
      code: error.response?.data?.error?.code || 'NETWORK_ERROR',
      message:
        error.response?.data?.error?.message ||
        error.message ||
        'An unexpected network error occurred.',
      details: error.response?.data?.error?.details || [],
    };

    console.error(`[API Error ${errorPayload.status}] ${errorPayload.message}`);
    return Promise.reject(errorPayload);
  }
);

// Public Endpoints
export const publicService = {
  getStats: () => apiClient.get('/public/stats'),
};

// Authentication & Profile Endpoints
export const authService = {
  checkHealth: () => apiClient.get('/health'),
  getMe: () => apiClient.get('/auth/me'),
  syncUser: (userData = {}) => apiClient.post('/auth/sync', userData),
  updateProfile: (profileData) => apiClient.patch('/auth/profile', profileData),
  completeOnboarding: (onboardingData) => apiClient.post('/auth/onboarding', onboardingData),
};

export default apiClient;
