import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

export const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
    'X-RepReaper-App': 'admin',
  },
  withCredentials: true,
  timeout: 15000,
});

let tokenGetter = null;

export const setAuthTokenGetter = (fn) => {
  tokenGetter = fn;
};

// Request interceptor to attach Bearer token
apiClient.interceptors.request.use(
  async (config) => {
    if (tokenGetter) {
      try {
        const token = await tokenGetter();
        if (token) {
          config.headers.Authorization = `Bearer ${token}`;
        }
      } catch (err) {
        console.warn('[Admin API] Failed to fetch session token:', err);
      }
    }
    return config;
  },
  (error) => Promise.reject(error)
);

// Response interceptor
apiClient.interceptors.response.use(
  (response) => response.data,
  (error) => {
    let userMsg = error.response?.data?.error?.message || error.response?.data?.message;
    if (!userMsg) {
      if (error.code === 'ERR_NETWORK' || error.message?.includes('Network Error')) {
        userMsg = 'Unable to connect to service. Please check your connection and try again.';
      } else if (error.code === 'ECONNABORTED' || error.message?.includes('timeout')) {
        userMsg = 'The request timed out. Please try again.';
      } else {
        userMsg = 'A temporary service interruption occurred. Please try again shortly.';
      }
    }
    const errorPayload = {
      ...(error.response?.data || {}),
      message: userMsg,
    };
    return Promise.reject(errorPayload);
  }
);

export const adminApi = {
  // Stats & System
  getStats: () => apiClient.get('/admin/stats'),
  getSystemStatus: () => apiClient.get('/admin/system'),
  getHealth: () => apiClient.get('/health', { baseURL: API_BASE_URL.replace('/api/v1', '/api/v1') }),

  // User Management
  getUsers: (params = {}) => apiClient.get('/admin/users', { params }),
  getUserDetails: (userId) => apiClient.get(`/admin/users/${userId}`),
  createMember: (data) => apiClient.post('/admin/users', data),
  updateUserRole: (userId, data) => apiClient.patch(`/admin/users/${userId}/role`, data),
  updateUserStatus: (userId, data) => apiClient.patch(`/admin/users/${userId}/status`, data),
  adjustUserXp: (userId, data) => apiClient.post(`/admin/users/${userId}/adjust-xp`, data),
  exportUserDataDpdp: (userId) => apiClient.get(`/admin/users/${userId}/dpdp-export`),

  // Moderation
  getReports: (params = {}) => apiClient.get('/admin/reports', { params }),
  resolveReport: (reportId, data) => apiClient.patch(`/admin/reports/${reportId}/resolve`, data),

  // Audit Logs
  getAuditLogs: (params = {}) => apiClient.get('/admin/audit-logs', { params }),

  // Exercises
  getExercises: (params = {}) => apiClient.get('/exercises', { params }),
  getAdminExercises: (params = {}) => apiClient.get('/exercises/admin/catalog', { params }),
  createExercise: (data) => apiClient.post('/exercises', data),
  updateExercise: (id, data) => apiClient.put(`/exercises/${id}`, data),
  deleteExercise: (id) => apiClient.delete(`/exercises/${id}`),
  bulkImportExercises: (exercises) => apiClient.post('/exercises/bulk', { exercises }),

  // Foods & Nutrition Catalogue
  getAdminFoods: (params = {}) => apiClient.get('/nutrition/admin/foods', { params }),
  getFoods: (params = {}) => apiClient.get('/nutrition/foods', { params }),
  createFood: (data) => apiClient.post('/nutrition/admin/foods', data),
  updateFood: (id, data) => apiClient.put(`/nutrition/admin/foods/${id}`, data),
  deleteFood: (id) => apiClient.delete(`/nutrition/admin/foods/${id}`),
  archiveFood: (id) => apiClient.delete(`/nutrition/admin/foods/${id}`),

  // Routine Templates
  getAdminTemplates: () => apiClient.get('/routines/admin/templates'),
  createTemplate: (data) => apiClient.post('/routines/admin/templates', data),
  updateTemplate: (id, data) => apiClient.put(`/routines/admin/templates/${id}`, data),
  archiveTemplate: (id) => apiClient.delete(`/routines/admin/templates/${id}`),

  // Battle Arena / Competitions
  getCompetitions: (params = {}) => apiClient.get('/competitions', { params }),
  getCompetitionById: (id) => apiClient.get(`/competitions/${id}`),
  getCompetitionLeaderboard: (id, params = {}) => apiClient.get(`/competitions/${id}/leaderboard`, { params }),
  createCompetition: (data) => apiClient.post('/competitions', data),
  deleteCompetition: (id) => apiClient.delete(`/competitions/${id}`),
  getReviewQueue: (id, params = {}) => apiClient.get(`/competitions/${id}/review-queue`, { params }),
  reviewSubmission: (id, submissionId, data) =>
    apiClient.patch(`/competitions/${id}/submissions/${submissionId}/review`, data),
};

export default adminApi;
