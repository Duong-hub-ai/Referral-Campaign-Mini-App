<script setup lang="ts">
const props = defineProps<{
  campaignSlug: string
  referralCode: string
}>()

const emit = defineEmits<{ success: [] }>()

const api = useApiClient()

const form = reactive({ name: '', email: '' })
const fieldErrors = reactive<Record<string, string>>({})
const submitting = ref(false)
const serverError = ref('')

function validate(): boolean {
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])
  if (!form.name.trim()) fieldErrors.name = 'Please enter your name'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) fieldErrors.email = 'Please enter a valid email address'
  return Object.keys(fieldErrors).length === 0
}

async function onSubmit() {
  serverError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    await api(`/referrals/${props.campaignSlug}/${props.referralCode}/signup`, {
      method: 'POST',
      body: { name: form.name.trim(), email: form.email.trim() },
    })
    emit('success')
  } catch (error) {
    serverError.value = getApiErrorMessage(error, 'Something went wrong. Please try again.')
  } finally {
    submitting.value = false
  }
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2.5 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="onSubmit">
    <ErrorAlert v-if="serverError" :message="serverError" />

    <div>
      <label for="signup-name" class="mb-1 block text-sm font-medium text-slate-700">Your name</label>
      <input id="signup-name" v-model="form.name" type="text" autocomplete="name" :class="inputClass" />
      <p v-if="fieldErrors.name" class="mt-1 text-xs text-red-600">{{ fieldErrors.name }}</p>
    </div>

    <div>
      <label for="signup-email" class="mb-1 block text-sm font-medium text-slate-700">Email address</label>
      <input id="signup-email" v-model="form.email" type="email" autocomplete="email" :class="inputClass" />
      <p v-if="fieldErrors.email" class="mt-1 text-xs text-red-600">{{ fieldErrors.email }}</p>
    </div>

    <button
      type="submit"
      :disabled="submitting"
      class="w-full rounded-md bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
    >
      {{ submitting ? 'Signing up…' : 'Claim my reward' }}
    </button>

    <p class="text-center text-xs text-slate-400">No spam. We only use your email to set up your account.</p>
  </form>
</template>
