<script setup lang="ts">
import type { Campaign, CreateCampaignPayload } from '~/types'

const emit = defineEmits<{ created: [campaign: Campaign] }>()

const api = useApiClient()

const form = reactive<CreateCampaignPayload>({
  name: '',
  slug: '',
  status: 'ACTIVE',
  referrerRewardType: 'CREDIT',
  referrerRewardValue: 25,
  refereeRewardType: 'DISCOUNT',
  refereeRewardValue: 10,
})

const fieldErrors = reactive<Record<string, string>>({})
const submitting = ref(false)
const serverError = ref('')

const slugManuallyEdited = ref(false)

watch(
  () => form.name,
  (name) => {
    if (!slugManuallyEdited.value) form.slug = slugify(name)
  },
)

function slugify(value: string): string {
  return value
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/[\s-]+/g, '-')
    .replace(/^-|-$/g, '')
}

function validate(): boolean {
  Object.keys(fieldErrors).forEach((key) => delete fieldErrors[key])

  if (!form.name.trim()) fieldErrors.name = 'Campaign name is required'
  if (!form.slug.trim()) {
    fieldErrors.slug = 'Slug is required'
  } else if (!/^[a-z0-9]+(?:-[a-z0-9]+)*$/.test(form.slug)) {
    fieldErrors.slug = 'Use lowercase letters, numbers and hyphens only'
  }
  if (form.referrerRewardValue < 0 || Number.isNaN(form.referrerRewardValue)) {
    fieldErrors.referrerRewardValue = 'Enter a value of 0 or more'
  }
  if (form.refereeRewardType !== 'NONE' && (form.refereeRewardValue < 0 || Number.isNaN(form.refereeRewardValue))) {
    fieldErrors.refereeRewardValue = 'Enter a value of 0 or more'
  }

  return Object.keys(fieldErrors).length === 0
}

async function onSubmit() {
  serverError.value = ''
  if (!validate()) return

  submitting.value = true
  try {
    const payload = {
      ...form,
      name: form.name.trim(),
      refereeRewardValue: form.refereeRewardType === 'NONE' ? 0 : form.refereeRewardValue,
    }
    const campaign = await api<Campaign>('/campaigns', { method: 'POST', body: payload })
    emit('created', campaign)
  } catch (error) {
    serverError.value = getApiErrorMessage(error, 'Could not create the campaign. Please try again.')
  } finally {
    submitting.value = false
  }
}

const inputClass =
  'w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500'
const labelClass = 'mb-1 block text-sm font-medium text-slate-700'
const errorClass = 'mt-1 text-xs text-red-600'
const groupTitleClass = 'text-xs font-semibold uppercase tracking-wide text-slate-400'
</script>

<template>
  <form class="space-y-5" novalidate @submit.prevent="onSubmit">
    <ErrorAlert v-if="serverError" :message="serverError" />

    <fieldset class="space-y-3">
      <legend :class="groupTitleClass">Basic info</legend>
      <div>
        <label for="campaign-name" :class="labelClass">Name</label>
        <input id="campaign-name" v-model="form.name" type="text" placeholder="Spring Promo 2026" :class="inputClass" />
        <p v-if="fieldErrors.name" :class="errorClass">{{ fieldErrors.name }}</p>
      </div>
      <div>
        <label for="campaign-slug" :class="labelClass">Slug</label>
        <input
          id="campaign-slug"
          v-model="form.slug"
          type="text"
          placeholder="spring-promo-2026"
          :class="inputClass"
          @input="slugManuallyEdited = true"
        />
        <p v-if="fieldErrors.slug" :class="errorClass">{{ fieldErrors.slug }}</p>
        <p v-else class="mt-1 text-xs text-slate-400">Used in referral links: /r/{{ form.slug || 'your-slug' }}/code</p>
      </div>
    </fieldset>

    <fieldset class="space-y-3">
      <legend :class="groupTitleClass">Referrer reward</legend>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="referrer-reward-type" :class="labelClass">Type</label>
          <select id="referrer-reward-type" v-model="form.referrerRewardType" :class="inputClass">
            <option value="CREDIT">Credit</option>
            <option value="CASH">Cash</option>
          </select>
        </div>
        <div>
          <label for="referrer-reward-value" :class="labelClass">Value ($)</label>
          <input
            id="referrer-reward-value"
            v-model.number="form.referrerRewardValue"
            type="number"
            min="0"
            step="1"
            :class="inputClass"
          />
          <p v-if="fieldErrors.referrerRewardValue" :class="errorClass">{{ fieldErrors.referrerRewardValue }}</p>
        </div>
      </div>
    </fieldset>

    <fieldset class="space-y-3">
      <legend :class="groupTitleClass">Referred user reward</legend>
      <div class="grid grid-cols-1 gap-3 sm:grid-cols-2">
        <div>
          <label for="referee-reward-type" :class="labelClass">Type</label>
          <select id="referee-reward-type" v-model="form.refereeRewardType" :class="inputClass">
            <option value="DISCOUNT">Discount</option>
            <option value="CREDIT">Credit</option>
            <option value="NONE">None</option>
          </select>
        </div>
        <div v-if="form.refereeRewardType !== 'NONE'">
          <label for="referee-reward-value" :class="labelClass">
            Value ({{ form.refereeRewardType === 'DISCOUNT' ? '%' : '$' }})
          </label>
          <input
            id="referee-reward-value"
            v-model.number="form.refereeRewardValue"
            type="number"
            min="0"
            step="1"
            :class="inputClass"
          />
          <p v-if="fieldErrors.refereeRewardValue" :class="errorClass">{{ fieldErrors.refereeRewardValue }}</p>
        </div>
      </div>
    </fieldset>

    <fieldset>
      <legend :class="groupTitleClass">Status</legend>
      <div class="mt-2 flex gap-4">
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input v-model="form.status" type="radio" value="ACTIVE" class="text-indigo-600 focus:ring-indigo-500" />
          Active
        </label>
        <label class="flex items-center gap-2 text-sm text-slate-700">
          <input v-model="form.status" type="radio" value="PAUSED" class="text-indigo-600 focus:ring-indigo-500" />
          Paused
        </label>
      </div>
    </fieldset>

    <div class="flex justify-end border-t border-slate-100 pt-4">
      <button
        type="submit"
        :disabled="submitting"
        class="inline-flex items-center gap-2 rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 disabled:cursor-not-allowed disabled:opacity-60"
      >
        <svg v-if="submitting" class="h-4 w-4 animate-spin" fill="none" viewBox="0 0 24 24">
          <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" />
          <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8v4a4 4 0 00-4 4H4z" />
        </svg>
        {{ submitting ? 'Creating…' : 'Create campaign' }}
      </button>
    </div>
  </form>
</template>
