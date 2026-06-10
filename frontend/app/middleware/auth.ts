import type { UserRole } from '~/types'

/**
 * Route middleware for authenticated pages. Pages declare it via
 * `definePageMeta({ middleware: 'auth', requiredRole: 'ADMIN' })`.
 */
export default defineNuxtRouteMiddleware((to) => {
  const { user, homePath } = useAuth()

  if (!user.value) {
    return navigateTo({ path: '/login', query: { redirect: to.fullPath } })
  }

  const requiredRole = to.meta.requiredRole as UserRole | undefined
  if (requiredRole && user.value.role !== requiredRole) {
    return navigateTo(homePath.value)
  }
})
