/**
 * Centralized TanStack Query key factory.
 * Keeps cache invalidation and prefetching consistent across features.
 */
export const queryKeys = {
  dashboard: {
    all: ['dashboard'],
    overview: () => [...queryKeys.dashboard.all, 'overview'],
  },
  competitions: {
    all: ['competitions'],
    list: () => [...queryKeys.competitions.all, 'list'],
    detail: (id) => [...queryKeys.competitions.all, 'detail', id],
  },
  leaderboard: {
    all: ['leaderboard'],
    board: (boardType) => [...queryKeys.leaderboard.all, boardType],
  },
  exercises: {
    all: ['exercises'],
    metadata: () => [...queryKeys.exercises.all, 'metadata'],
    list: (params = {}) => [...queryKeys.exercises.all, 'list', params],
    myRequests: () => [...queryKeys.exercises.all, 'my-requests'],
  },
  routines: {
    all: ['routines'],
    list: () => [...queryKeys.routines.all, 'list'],
    detail: (id) => [...queryKeys.routines.all, 'detail', id],
  },
  workouts: {
    all: ['workouts'],
    active: () => [...queryKeys.workouts.all, 'active'],
    history: (params = {}) => [...queryKeys.workouts.all, 'history', params],
    overload: (exerciseId = 'default') => [...queryKeys.workouts.all, 'overload', exerciseId],
    summary: (id) => [...queryKeys.workouts.all, 'summary', id],
  },
  nutrition: {
    all: ['nutrition'],
    daily: (dateKey) => [...queryKeys.nutrition.all, 'daily', dateKey],
    history: (days) => [...queryKeys.nutrition.all, 'history', days],
  },
  notifications: {
    all: ['notifications'],
    list: () => [...queryKeys.notifications.all, 'list'],
  },
};

export default queryKeys;
