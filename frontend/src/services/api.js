import axios from 'axios';
import { API_BASE_URL, API_TIMEOUT_MS } from '../config/env';

// Create Centralized Axios Client
const apiClient = axios.create({
  baseURL: API_BASE_URL,
  headers: {
    'Content-Type': 'application/json',
  },
  withCredentials: true,
  timeout: API_TIMEOUT_MS,
});

// Reference to Clerk's getToken function (injected at runtime via AuthContext)
let tokenProvider = null;
let authReady = false;
let resolveAuthReady = null;
let inFlightTokenPromise = null;
let authReadyPromise = new Promise((resolve) => {
  resolveAuthReady = resolve;
});

export const setTokenProvider = (provider) => {
  tokenProvider = provider;
};

export const setAuthReady = (loaded) => {
  if (loaded) {
    authReady = true;
    if (resolveAuthReady) {
      resolveAuthReady();
      resolveAuthReady = null;
    }
  } else if (authReady) {
    authReady = false;
    authReadyPromise = new Promise((resolve) => {
      resolveAuthReady = resolve;
    });
  }
};

function generateHex(bytes) {
  const arr = new Uint8Array(bytes);
  if (typeof crypto !== 'undefined' && typeof crypto.getRandomValues === 'function') {
    crypto.getRandomValues(arr);
  } else {
    for (let i = 0; i < bytes; i += 1) {
      arr[i] = Math.floor(Math.random() * 256);
    }
  }
  return Array.from(arr, (b) => b.toString(16).padStart(2, '0')).join('');
}

function generateRequestId() {
  if (typeof crypto !== 'undefined' && typeof crypto.randomUUID === 'function') {
    return crypto.randomUUID();
  }
  return `req_${generateHex(8)}`;
}

function generateTraceparent() {
  return `00-${generateHex(16)}-${generateHex(8)}-01`;
}

async function waitForAuthReady(timeoutMs = 6000) {
  if (authReady) return;
  let timerId = null;
  try {
    await Promise.race([
      authReadyPromise,
      new Promise((resolve) => {
        timerId = setTimeout(resolve, timeoutMs);
      }),
    ]);
  } finally {
    if (timerId) clearTimeout(timerId);
  }
}

async function fetchTokenDirect(options = {}) {
  const tokenOptions = options.skipCache ? { skipCache: true } : undefined;
  if (tokenProvider) {
    try {
      const token = await tokenProvider(tokenOptions);
      if (token) return token;
    } catch (err) {
      console.warn('[API Client] tokenProvider error:', err);
    }
  }

  // Direct fallback to window.Clerk active session
  if (typeof window !== 'undefined' && window.Clerk?.session) {
    try {
      const token = await window.Clerk.session.getToken(tokenOptions);
      if (token) return token;
    } catch (err) {
      console.warn('[API Client] window.Clerk session token note:', err);
    }
  }

  return null;
}

async function acquireToken(options = {}) {
  if (!authReady) {
    await waitForAuthReady();
  }

  if (options.skipCache) {
    return fetchTokenDirect({ skipCache: true });
  }

  if (inFlightTokenPromise) {
    return inFlightTokenPromise;
  }

  inFlightTokenPromise = fetchTokenDirect();

  try {
    return await inFlightTokenPromise;
  } finally {
    inFlightTokenPromise = null;
  }
}

// Request Interceptor: Injects Correlation IDs & Clerk Session Bearer Token
apiClient.interceptors.request.use(
  async (config) => {
    const requestId = generateRequestId();
    const traceparent = generateTraceparent();
    if (config.headers && typeof config.headers.set === 'function') {
      config.headers.set('X-Request-Id', requestId);
      config.headers.set('traceparent', traceparent);
    } else if (config.headers) {
      config.headers['X-Request-Id'] = requestId;
      config.headers.traceparent = traceparent;
    }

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

// Response Interceptor: Formats Responses & Preserves Envelope Metadata
apiClient.interceptors.response.use(
  (response) => {
    const body = response.data;
    if (body && typeof body === 'object') {
      const meta = {
        status: response.status,
        requestId: response.headers?.['x-request-id'] || body?.meta?.requestId || null,
        envelopeMeta: body.meta || null,
      };
      if (!Object.prototype.hasOwnProperty.call(body, '__responseMeta')) {
        Object.defineProperty(body, '__responseMeta', {
          value: meta,
          enumerable: false,
          configurable: true,
        });
      }
    }
    return body;
  },
  async (error) => {
    const config = error.config;
    const status = error.response?.status;
    const method = (config?.method || 'get').toLowerCase();

    if (config && status === 401 && !config.__isAuthRetry) {
      config.__isAuthRetry = true;
      try {
        const freshToken = await acquireToken({ skipCache: true });
        if (freshToken) {
          if (config.headers && typeof config.headers.set === 'function') {
            config.headers.set('Authorization', `Bearer ${freshToken}`);
          } else if (config.headers) {
            config.headers.Authorization = `Bearer ${freshToken}`;
            config.headers['Authorization'] = `Bearer ${freshToken}`;
          }
          return apiClient(config);
        }
      } catch {
        // Fall through to standard error normalization
      }
    }

    if (config && method === 'get' && status === 429 && !isBrowserOffline()) {
      const retryCount = config.__retryCount || 0;
      if (retryCount < 1) {
        config.__retryCount = retryCount + 1;
        const retryAfterHeader = Number(error.response?.headers?.['retry-after']);
        const delayMs = Number.isFinite(retryAfterHeader) && retryAfterHeader > 0
          ? Math.min(retryAfterHeader * 1000, 5000)
          : 1000;
        await new Promise((resolve) => setTimeout(resolve, delayMs));
        return apiClient(config);
      }
    }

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
      requestId:
        error.response?.headers?.['x-request-id'] ||
        error.response?.data?.meta?.requestId ||
        error.config?.headers?.['X-Request-Id'] ||
        (typeof error.config?.headers?.get === 'function' ? error.config.headers.get('X-Request-Id') : null) ||
        null,
    };

    return Promise.reject(errorPayload);
  }
);

// Single-flight GET coalescing
const inFlightGetRequests = new Map();
const rawApiGet = apiClient.get.bind(apiClient);

function isBrowserOffline() {
  return typeof navigator !== 'undefined' && navigator.onLine === false;
}

function buildGetRequestKey(url, config = {}) {
  const responseTypePrefix = config?.responseType ? `${config.responseType}:` : '';
  const params = config?.params;
  if (!params || typeof params !== 'object') return `${responseTypePrefix}${url}`;
  if (params instanceof URLSearchParams) {
    const serialized = params.toString();
    return serialized ? `${responseTypePrefix}${url}?${serialized}` : `${responseTypePrefix}${url}`;
  }
  const sortedEntries = Object.keys(params)
    .sort()
    .filter((k) => params[k] !== undefined)
    .map((k) => `${k}=${JSON.stringify(params[k])}`);
  return sortedEntries.length
    ? `${responseTypePrefix}${url}?${sortedEntries.join('&')}`
    : `${responseTypePrefix}${url}`;
}

apiClient.get = (url, config) => {
  if (config?.signal || config?.dedupe === false) {
    return rawApiGet(url, config);
  }

  const requestKey = buildGetRequestKey(url, config);
  const existing = inFlightGetRequests.get(requestKey);
  if (existing) {
    return existing;
  }

  const promise = rawApiGet(url, config).finally(() => {
    inFlightGetRequests.delete(requestKey);
  });
  inFlightGetRequests.set(requestKey, promise);
  return promise;
};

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
  deleteMyAccount: () => apiClient.delete('/profile/me'),
};

export const exerciseService = {
  getMetadata: () => apiClient.get('/exercises/metadata'),
  list: (params = {}) => apiClient.get('/exercises', { params }),
  smartSearch: (query, limit = 15, filters = {}) => {
    const params = { q: query, limit };
    if (filters && typeof filters === 'object') {
      Object.entries(filters).forEach(([k, v]) => {
        if (v !== undefined && v !== null && v !== '' && v !== 'ALL') {
          params[k] = v;
        }
      });
    }
    return apiClient.get('/exercises/smart-search', { params });
  },
  discover: (query) => apiClient.post('/exercises/discover', { query }),
  getById: (id) => apiClient.get(`/exercises/${id}`),
  getLastPerformance: (id) => apiClient.get(`/exercises/${id}/last-performance`),
  adminList: (params = {}) => apiClient.get('/exercises/admin/catalog', { params }),
  create: (data) => apiClient.post('/exercises', data),
  update: (id, data) => apiClient.put(`/exercises/${id}`, data),
  delete: (id) => apiClient.delete(`/exercises/${id}`),
  submitRequest: (data) => apiClient.post('/exercises/requests', data),
  listMyRequests: () => apiClient.get('/exercises/requests/mine'),
};

export const routineService = {
  list: () => apiClient.get('/routines'),
  getById: (id) => apiClient.get(`/routines/${id}`),
  create: (data) => apiClient.post('/routines', data),
  update: (id, data) => apiClient.put(`/routines/${id}`, data),
  delete: (id) => apiClient.delete(`/routines/${id}`),
  createFromWorkout: (workoutId, data = {}) => apiClient.post(`/routines/from-workout/${workoutId}`, data),
  updateFromWorkout: (routineId, workoutId, data = {}) =>
    apiClient.put(`/routines/${routineId}/from-workout/${workoutId}`, data),
  toggleActive: (id, isActive) =>
    apiClient.patch(`/routines/${id}/toggle-active`, isActive !== undefined ? { isActive } : {}),
  addExercise: (id, data) => apiClient.post(`/routines/${id}/exercises`, data),
  removeExercise: (id, exerciseId, dayNumber) =>
    apiClient.delete(`/routines/${id}/exercises/${exerciseId}`, {
      params: dayNumber ? { dayNumber } : undefined,
    }),
  reorderExercises: (id, data) => apiClient.patch(`/routines/${id}/exercises/reorder`, data),
  generate: (overrides = {}) => apiClient.post('/routines/generate', overrides),
  generateAi: (overrides = {}) => apiClient.post('/routines/preview', overrides),
  preview: (overrides = {}) => apiClient.post('/routines/preview', overrides),
  adminListTemplates: () => apiClient.get('/routines/admin/templates'),
  adminCreateTemplate: (data) => apiClient.post('/routines/admin/templates', data),
  adminUpdateTemplate: (id, data) => apiClient.put(`/routines/admin/templates/${id}`, data),
  adminArchiveTemplate: (id) => apiClient.delete(`/routines/admin/templates/${id}`),
};

export const workoutService = {
  getActive: () => apiClient.get('/workouts/active'),
  start: (data) => {
    const timezone = data?.timezone || (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC');
    return apiClient.post('/workouts', { ...data, timezone });
  },
  pause: (id) => apiClient.post(`/workouts/${id}/pause`),
  resume: (id) => apiClient.post(`/workouts/${id}/resume`),
  syncSets: (id, sets, expectedRevision, meta = {}) =>
    apiClient.patch(`/workouts/${id}/sets`, {
      sets,
      expectedRevision,
      ...(meta?.title ? { title: meta.title } : {}),
      ...(meta?.notes !== undefined ? { notes: meta.notes } : {}),
    }),
  complete: (id, data) => {
    const timezone = data?.timezone || (typeof Intl !== 'undefined' ? Intl.DateTimeFormat().resolvedOptions().timeZone : 'UTC');
    return apiClient.post(`/workouts/${id}/complete`, { ...data, timezone });
  },
  discard: (id) => apiClient.post(`/workouts/${id}/discard`),
  update: (id, data) => apiClient.put(`/workouts/${id}`, data),
  delete: (id) => apiClient.delete(`/workouts/${id}`),
  getHistory: (params = {}) => apiClient.get('/workouts', { params }),
  getById: (id) => apiClient.get(`/workouts/${id}`),
  getProgressiveOverload: (params = {}) =>
    apiClient.get('/workouts/analytics/progressive-overload', { params }),
  analyze: (payload) => apiClient.post('/ai/analyze-workout', payload),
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
  join: (id, passcode) =>
    apiClient.post(`/competitions/${id}/join`, passcode ? { passcode } : {}),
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
  getFoodFilters: () => apiClient.get('/nutrition/foods/filters'),
  smartSearchFoods: (query, category = 'ALL', limit = 15, extra = {}) =>
    apiClient.get('/nutrition/foods/smart-search', { params: { q: query, category, limit, ...extra } }),
  adminListFoods: (params = {}) => apiClient.get('/nutrition/admin/foods', { params }),
  adminCreateFood: (data) => apiClient.post('/nutrition/admin/foods', data),
  adminUpdateFood: (id, data) => apiClient.put(`/nutrition/admin/foods/${id}`, data),
  adminArchiveFood: (id) => apiClient.delete(`/nutrition/admin/foods/${id}`),
  getDaily: (date) => apiClient.get('/nutrition/daily', { params: { date } }),
  addEntry: (data) => apiClient.post('/nutrition/entries', data),
  updateEntry: (entryId, data) => apiClient.patch(`/nutrition/entries/${entryId}`, data),
  removeEntry: (entryId, date) =>
    apiClient.delete(`/nutrition/entries/${entryId}`, { params: { date } }),
  clearDaily: (date) => apiClient.delete('/nutrition/daily/clear', { params: { date } }),
  getHistory: (days = 14, timezone) =>
    apiClient.get('/nutrition/history', { params: { days, ...(timezone ? { timezone } : {}) } }),
  copyDay: (data) => apiClient.post('/nutrition/copy-day', data),
  updateWater: (data) => apiClient.patch('/nutrition/daily/water', data),
  updateTargets: (data) => apiClient.patch('/nutrition/daily/targets', data),
  getManager: () => apiClient.get('/nutrition/manager'),
  saveCustomFood: (data) => apiClient.post('/nutrition/manager/foods', data),
  deleteCustomFood: (itemId) => apiClient.delete(`/nutrition/manager/foods/${itemId}`),
  saveMealTemplate: (data) => apiClient.post('/nutrition/manager/templates', data),
  deleteMealTemplate: (templateId) => apiClient.delete(`/nutrition/manager/templates/${templateId}`),
  logMealTemplate: (templateId, data) => apiClient.post(`/nutrition/manager/templates/${templateId}/log`, data),
};

export default apiClient;
