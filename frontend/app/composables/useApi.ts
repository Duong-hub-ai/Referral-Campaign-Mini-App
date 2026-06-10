import type { FetchError } from 'ofetch'

/**
 * Backend base URL. The browser and the SSR process may need different
 * hosts (e.g. inside docker-compose SSR reaches the backend via the
 * internal service name while the browser uses localhost).
 */
export function useApiBase(): string {
  const { apiBase, apiBaseSsr } = useRuntimeConfig().public
  if (import.meta.server && apiBaseSsr) return apiBaseSsr
  return apiBase
}

/** Authorization headers for the current session (empty when logged out). */
export function useApiHeaders(): Record<string, string> {
  const { token } = useAuth()
  return token.value ? { Authorization: `Bearer ${token.value}` } : {}
}

/** `$fetch` pre-configured with base URL + auth header, for user-triggered mutations. */
export function useApiClient() {
  return $fetch.create({ baseURL: useApiBase(), headers: useApiHeaders() })
}

/**
 * Extracts a human-readable message from a failed API call.
 * NestJS validation errors arrive as `message: string[]`.
 */
export function getApiErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  const fetchError = error as FetchError<{ message?: string | string[] }>
  const message = fetchError?.data?.message
  if (Array.isArray(message)) return message.join('. ')
  if (typeof message === 'string') return message
  return fallback
}
