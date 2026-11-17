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
  getById: (id) => apiClient.get(`/exercises/${id}`),
};

export const routineService = {
  list: () => apiClient.get('/routines'),
  getById: (id) => apiClient.get(`/routines/${id}`),
  create: (data) => apiClient.post('/routines', data),
  update: (id, data) => apiClient.put(`/routines/${id}`, data),
  delete: (id) => apiClient.delete(`/routines/${id}`),
  generate: (overrides = {}) => apiClient.post('/routines/generate', overrides),
};

export const workoutService = {
  getActive: () => apiClient.get('/workouts/active'),
  start: (data) => apiClient.post('/workouts', data),
  syncSets: (id, sets) => apiClient.patch(`/workouts/${id}/sets`, { sets }),
  complete: (id, data) => apiClient.post(`/workouts/${id}/complete`, data),
  discard: (id) => apiClient.post(`/workouts/${id}/discard`),
  update: (id, data) => apiClient.put(`/workouts/${id}`, data),
  delete: (id) => apiClient.delete(`/workouts/${id}`),
  getHistory: (params = {}) => apiClient.get('/workouts', { params }),
  getById: (id) => apiClient.get(`/workouts/${id}`),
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

export default apiClient;
