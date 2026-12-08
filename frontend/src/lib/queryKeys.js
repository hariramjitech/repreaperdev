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
  workouts: {
    all: ['workouts'],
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
