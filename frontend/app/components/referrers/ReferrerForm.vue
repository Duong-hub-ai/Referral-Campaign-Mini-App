<script setup lang="ts">
import type { Referrer } from '~/types'

const props = defineProps<{ campaignId: string }>()
const emit = defineEmits<{ created: [referrer: Referrer] }>()

const api = useApiClient()

const form = reactive({ name: '', email: '' })
const fieldErrors = reactive<Record<string, string>>({})
const submitting = ref(false)
const serverError = ref('')

function validate(): boolean {
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])
  if (!form.name.trim()) fieldErrors.name = 'Name is required'
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email)) fieldErrors.email = 'Enter a valid email address'
  return Object.keys(fieldErrors).length === 0
}

async function onSubmit() {
  serverError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    const referrer = await api<Referrer>(`/campaigns/${props.campaignId}/referrers`, {
      method: 'POST',
      body: { name: form.name.trim(), email: form.email.trim() },
    })
    emit('created', referrer)
  } catch (error) {
    serverError.value = getApiErrorMessage(error, 'Could not add the referrer. Please try again.')
  } finally {
    submitting.value = false
  }
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
</script>

<template>
  <form class="space-y-4" novalidate @submit.prevent="onSubmit">
    <ErrorAlert v-if="serverError" :message="serverError" />

    <div>
      <label for="referrer-name" class="mb-1 block text-sm font-medium text-slate-700">Name</label>
      <input id="referrer-name" v-model="form.name" type="text" placeholder="Alice Nguyen" :class="inputClass" />
      <p v-if="fieldErrors.name" class="mt-1 text-xs text-red-600">{{ fieldErrors.name }}</p>
    </div>

    <div>
      <label for="referrer-email" class="mb-1 block text-sm font-medium text-slate-700">Email</label>
      <input id="referrer-email" v-model="form.email" type="email" placeholder="alice@example.com" :class="inputClass" />
      <p v-if="fieldErrors.email" class="mt-1 text-xs text-red-600">{{ fieldErrors.email }}</p>
      <p v-else class="mt-1 text-xs text-slate-400">A unique referral link is generated automatically.</p>
    </div>

    <div class="flex justify-end border-t border-slate-100 pt-4">
      <button
        type="submit"
        :disabled="submitting"
        class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        {{ submitting ? 'Adding…' : 'Add referrer' }}
      </button>
    </div>
  </form>
</template>
