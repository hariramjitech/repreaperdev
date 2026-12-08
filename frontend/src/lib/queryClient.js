import { QueryClient } from '@tanstack/react-query';

const NON_RETRYABLE_STATUSES = new Set([400, 401, 403, 404, 409, 422, 429]);

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 0,
      gcTime: 10 * 60 * 1000,
      retry: (failureCount, error) => {
        if (error?.status && NON_RETRYABLE_STATUSES.has(error.status)) return false;
        return failureCount < 2;
      },
      retryDelay: (attemptIndex) => Math.min(800 * (2 ** attemptIndex), 3000),
      refetchOnMount: true,
      refetchOnWindowFocus: true,
      refetchOnReconnect: true,
    },
  },
});

export default queryClient;
