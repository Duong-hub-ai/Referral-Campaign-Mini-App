import type { AuthResponse, User } from '~/types'

const COOKIE_OPTIONS = { maxAge: 60 * 60 * 24, sameSite: 'lax' as const }

/**
 * Cookie-backed auth state (works for both SSR and client navigation).
 * The JWT is stored alongside a copy of the user profile for display.
 */
export function useAuth() {
  const token = useCookie<string | null>('auth_token', COOKIE_OPTIONS)
  const user = useCookie<User | null>('auth_user', COOKIE_OPTIONS)

  async function login(email: string, password: string): Promise<User> {
    const baseURL = useRuntimeConfig().public.apiBase
    const response = await $fetch<AuthResponse>('/auth/login', {
      baseURL,
      method: 'POST',
      body: { email, password },
    })
    token.value = response.accessToken
    user.value = response.user
    return response.user
  }

  function logout() {
    token.value = null
    user.value = null
    return navigateTo('/login')
  }

  const isAdmin = computed(() => user.value?.role === 'ADMIN')
  const isReferrer = computed(() => user.value?.role === 'REFERRER')
  const homePath = computed(() => (isReferrer.value ? '/portal' : '/campaigns'))

  return { token, user, isAdmin, isReferrer, homePath, login, logout }
}
