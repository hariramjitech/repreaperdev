import axios from 'axios';

const API_BASE_URL = import.meta.env.VITE_API_BASE_URL || '/api/v1';

// Create Centralized Axios Client
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: 15000,
});

// Reference to Clerk's getToken function (injected at runtime via AuthContext)
let tokenProvider = null;

export const setTokenProvider = (provider) => {
  tokenProvider = provider;
};

async function acquireToken() {
  if (tokenProvider) {
    try {
      const token = await tokenProvider();
      if (token) return token;
    } catch (err) {
      console.warn('[API Client] tokenProvider error:', err);
    }
  }

  // Direct fallback to window.Clerk active session
  if (typeof window !== 'undefined' && window.Clerk?.session) {
    try {
      const token = await window.Clerk.session.getToken();
      if (token) return token;
    } catch (err) {
      console.warn('[API Client] window.Clerk session token note:', err);
    }
  }

  return null;
}

// Request Interceptor: Injects Clerk Session Bearer Token
apiClient.interceptors.request.use(
  async (config) => {
    try {
      const token = await acquireToken();
      if (token) {
        if (config.headers && typeof config.headers.set === 'function') {
          config.headers.set('Authorization', `Bearer ${token}`);
        } else if (config.headers) {
          config.headers.Authorization = `Bearer ${token}`;
          config.headers['Authorization'] = `Bearer ${token}`;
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
    let userMsg =
      error.response?.data?.error?.message ||
      error.response?.data?.message;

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
      status: error.response?.status || 500,
      code: error.response?.data?.error?.code || 'SERVICE_UNAVAILABLE',
      message: userMsg,
      details: error.response?.data?.error?.details || [],
    };

    return Promise.reject(errorPayload);
  }
);

// ───────────────────── Domain Service Definitions ─────────────────────

export const authService = {
  getMe: () => apiClient.get('/auth/me'),
  syncUser: (userData = {}) => apiClient.post('/auth/sync', userData),
};

export const profileService = {
  getMyProfile: () => apiClient.get('/profile/me'),
  getRanks: () => apiClient.get('/profile/ranks'),
  getPublicProfile: (userId) => apiClient.get(`/profile/${userId}`),
  updateProfile: (profileData) => apiClient.put('/profile', profileData),
  completeOnboarding: (data) => apiClient.post('/profile/onboarding', data),
};

export const exerciseService = {
  list: (params = {}) => apiClient.get('/exercises', { params }),
  discover: (query) => apiClient.post('/exercises/discover', { query }),
  getById: (id) => apiClient.get(`/exercises/${id}`),
  getLastPerformance: (id) => apiClient.get(`/exercises/${id}/last-performance`),
  adminList: (params = {}) => apiClient.get('/exercises/admin/catalog', { params }),
  create: (data) => apiClient.post('/exercises', data),
  update: (id, data) => apiClient.put(`/exercises/${id}`, data),
  delete: (id) => apiClient.delete(`/exercises/${id}`),
};

export const routineService = {
  list: () => apiClient.get('/routines'),
  getById: (id) => apiClient.get(`/routines/${id}`),
  create: (data) => apiClient.post('/routines', data),
  update: (id, data) => apiClient.put(`/routines/${id}`, data),
  delete: (id) => apiClient.delete(`/routines/${id}`),
  generate: (overrides = {}) => apiClient.post('/routines/generate', overrides),
  preview: (overrides = {}) => apiClient.post('/routines/preview', overrides),
  adminListTemplates: () => apiClient.get('/routines/admin/templates'),
  adminCreateTemplate: (data) => apiClient.post('/routines/admin/templates', data),
  adminUpdateTemplate: (id, data) => apiClient.put(`/routines/admin/templates/${id}`, data),
  adminArchiveTemplate: (id) => apiClient.delete(`/routines/admin/templates/${id}`),
};

export const workoutService = {
  getActive: () => apiClient.get('/workouts/active'),
  start: (data) => apiClient.post('/workouts', data),
  pause: (id) => apiClient.post(`/workouts/${id}/pause`),
  resume: (id) => apiClient.post(`/workouts/${id}/resume`),
  syncSets: (id, sets, expectedRevision) =>
    apiClient.patch(`/workouts/${id}/sets`, { sets, expectedRevision }),
  complete: (id, data) => apiClient.post(`/workouts/${id}/complete`, data),
  discard: (id) => apiClient.post(`/workouts/${id}/discard`),
  update: (id, data) => apiClient.put(`/workouts/${id}`, data),
  delete: (id) => apiClient.delete(`/workouts/${id}`),
  getHistory: (params = {}) => apiClient.get('/workouts', { params }),
  getById: (id) => apiClient.get(`/workouts/${id}`),
  getProgressiveOverload: (params = {}) =>
    apiClient.get('/workouts/analytics/progressive-overload', { params }),
};

export const progressionService = {
  getState: () => apiClient.get('/progression/state'),
  getHistory: (params = {}) => apiClient.get('/progression/history', { params }),
  claimSanctuaryOfRest: () => apiClient.post('/progression/sanctuary-of-rest'),
  getRecords: () => apiClient.get('/progression/records'),
};

export const questService = {
  getDaily: () => apiClient.get('/quests/daily'),
  claim: (questId) => apiClient.post(`/quests/${questId}/claim`),
};

export const competitionService = {
  list: (params = {}) => apiClient.get('/competitions', { params }),
  getById: (id) => apiClient.get(`/competitions/${id}`),
  create: (data) => apiClient.post('/competitions', data),
  delete: (id) => apiClient.delete(`/competitions/${id}`),
  join: (id, passcode) => apiClient.post(`/competitions/${id}/join`, { passcode }),
  submit: (id, data) => apiClient.post(`/competitions/${id}/submit`, data),
  getReviewQueue: (id, params = {}) => apiClient.get(`/competitions/${id}/review-queue`, { params }),
  reviewSubmission: (id, subId, data) =>
    apiClient.patch(`/competitions/${id}/submissions/${subId}/review`, data),
};

export const leaderboardService = {
  getGlobal: (params = {}) => apiClient.get('/leaderboards/global', { params }),
  getWeekly: (params = {}) => apiClient.get('/leaderboards/weekly', { params }),
  getBlood: (params = {}) => apiClient.get('/leaderboards/blood', { params }),
  getCompetition: (id, params = {}) => apiClient.get(`/leaderboards/competition/${id}`, { params }),
};

export const aiService = {
  askCoach: (message) => apiClient.post('/ai/coach', { message }),
  analyzeWorkout: (session) => apiClient.post('/ai/analyze-workout', { session }),
  generateRoutine: (options = {}) => apiClient.post('/ai/generate-routine', options),
};

export const socialService = {
  getFeed: (params = {}) => apiClient.get('/social/feed', { params }),
  createPost: (data) => apiClient.post('/social/posts', data),
  toggleKudos: (postId) => apiClient.post(`/social/posts/${postId}/kudos`),
  listTeams: (params = {}) => apiClient.get('/social/teams', { params }),
  createTeam: (data) => apiClient.post('/social/teams', data),
  joinTeam: (teamId, passcode) => apiClient.post(`/social/teams/${teamId}/join`, { passcode }),
  leaveTeam: (teamId) => apiClient.post(`/social/teams/${teamId}/leave`),
  fileReport: (data) => apiClient.post('/social/reports', data),
  blockUser: (targetUserId, isMuted) => apiClient.post(`/social/blocks/${targetUserId}`, { isMuted }),
  unblockUser: (targetUserId) => apiClient.delete(`/social/blocks/${targetUserId}`),
};

export const notificationService = {
  list: (params = {}) => apiClient.get('/notifications', { params }),
  markAsRead: (id) => apiClient.patch(`/notifications/${id}/read`),
  markAllAsRead: () => apiClient.post('/notifications/read-all'),
};

export const nutritionService = {
  listFoods: (params = {}) => apiClient.get('/nutrition/foods', { params }),
  adminListFoods: (params = {}) => apiClient.get('/nutrition/admin/foods', { params }),
  adminCreateFood: (data) => apiClient.post('/nutrition/admin/foods', data),
  adminUpdateFood: (id, data) => apiClient.put(`/nutrition/admin/foods/${id}`, data),
  adminArchiveFood: (id) => apiClient.delete(`/nutrition/admin/foods/${id}`),
  getDaily: (date) => apiClient.get('/nutrition/daily', { params: { date } }),
  addEntry: (data) => apiClient.post('/nutrition/entries', data),
  removeEntry: (entryId, date) =>
    apiClient.delete(`/nutrition/entries/${entryId}`, { params: { date } }),
  clearDaily: (date) => apiClient.delete('/nutrition/daily/clear', { params: { date } }),
  getHistory: (days = 14) => apiClient.get('/nutrition/history', { params: { days } }),
  copyDay: (data) => apiClient.post('/nutrition/copy-day', data),
  updateWater: (data) => apiClient.patch('/nutrition/daily/water', data),
  updateTargets: (data) => apiClient.patch('/nutrition/daily/targets', data),
};

export default apiClient;
