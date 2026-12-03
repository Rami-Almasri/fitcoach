import { QueryClient } from '@tanstack/react-query'

/** Never retry client errors (4xx); retry network/5xx up to twice. */
function shouldRetry(failureCount, error) {
  const status = error?.status ?? 0
  if (status >= 400 && status < 500) return false
  return failureCount < 2
}

export const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30 * 1000,
      gcTime: 5 * 60 * 1000,
      refetchOnWindowFocus: false,
      retry: shouldRetry,
    },
    mutations: { retry: false },
  },
})
