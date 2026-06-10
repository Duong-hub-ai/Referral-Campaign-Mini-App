<script setup lang="ts">
definePageMeta({ layout: 'public' })

const route = useRoute()
const { user, homePath, login } = useAuth()

// Already logged in? Go straight to the app.
if (user.value) {
  await navigateTo(homePath.value)
}

const form = reactive({ email: '', password: '' })
const fieldErrors = reactive<Record<string, string>>({})
const submitting = ref(false)
const serverError = ref('')

function validate(): boolean {
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) fieldErrors.email = 'Enter a valid email address'
  if (!form.password) fieldErrors.password = 'Password is required'
  return Object.keys(fieldErrors).length === 0
}

async function onSubmit() {
  serverError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    const loggedIn = await login(form.email.trim(), form.password)
    const redirect = typeof route.query.redirect === 'string' ? route.query.redirect : null
    await navigateTo(redirect ?? (loggedIn.role === 'REFERRER' ? '/portal' : '/campaigns'))
  } catch (error) {
    serverError.value = getApiErrorMessage(error, 'Could not log in. Please try again.')
  } finally {
    submitting.value = false
  }
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
</script>

<template>
  <div class="w-full rounded-xl border border-slate-200 bg-white p-6 shadow-sm sm:p-8">
    <div class="mb-6 text-center">
      <span class="mx-auto mb-3 flex h-9 w-9 items-center justify-center rounded-md bg-indigo-600 text-sm font-bold text-white">R</span>
      <h1 class="text-lg font-semibold text-slate-900">Sign in</h1>
      <p class="mt-1 text-sm text-slate-500">Referral Campaigns dashboard</p>
    </div>

    <form class="space-y-4" novalidate @submit.prevent="onSubmit">
      <ErrorAlert v-if="serverError" :message="serverError" />

      <div>
        <label for="login-email" class="mb-1 block text-sm font-medium text-slate-700">Email</label>
        <input id="login-email" v-model="form.email" type="email" autocomplete="email" :class="inputClass" />
        <p v-if="fieldErrors.email" class="mt-1 text-xs text-red-600">{{ fieldErrors.email }}</p>
      </div>

      <div>
        <label for="login-password" class="mb-1 block text-sm font-medium text-slate-700">Password</label>
        <input
          id="login-password"
          v-model="form.password"
          type="password"
          autocomplete="current-password"
          :class="inputClass"
        />
        <p v-if="fieldErrors.password" class="mt-1 text-xs text-red-600">{{ fieldErrors.password }}</p>
      </div>

      <button
        type="submit"
        :disabled="submitting"
        class="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {{ submitting ? 'Signing in…' : 'Sign in' }}
      </button>
    </form>

    <div class="mt-6 rounded-md bg-slate-50 px-4 py-3 text-xs text-slate-500">
      <p class="font-medium text-slate-600">Demo accounts</p>
      <p class="mt-1">Admin: admin@example.com / admin123</p>
      <p>Referrer: alice@example.com / referrer123</p>
    </div>
  </div>
</template>
