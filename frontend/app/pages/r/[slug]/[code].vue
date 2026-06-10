<script setup lang="ts">
import type { ReferralLinkInfo } from '~/types'

definePageMeta({ layout: 'public' })

const route = useRoute()
const campaignSlug = route.params.slug as string
const referralCode = route.params.code as string

const apiBase = useApiBase()

const {
  data: link,
  pending,
  error,
} = useFetch<ReferralLinkInfo>(`/referrals/${campaignSlug}/${referralCode}`, {
  baseURL: apiBase,
})

const submitted = ref(false)

const benefitText = computed(() => {
  if (!link.value) return ''
  const { refereeRewardType, refereeRewardValue } = link.value.campaign
  switch (refereeRewardType) {
    case 'DISCOUNT':
      return `Sign up now and get ${refereeRewardValue}% off.`
    case 'CREDIT':
      return `Sign up now and get $${refereeRewardValue} in credit.`
    default:
      return 'Sign up now through this invite.'
  }
})
</script>

<template>
  <div>
    <LoadingState v-if="pending" label="Checking your invite…" />

    <!-- Invalid link -->
    <div
      v-else-if="error || !link"
      class="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm"
    >
      <div class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-red-50 text-red-500">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
        </svg>
      </div>
      <h1 class="text-lg font-semibold text-slate-900">This invite link isn't valid</h1>
      <p class="mt-1 text-sm text-slate-500">
        The link may have been mistyped or is no longer available. Please check with the person who invited you.
      </p>
    </div>

    <!-- Success state -->
    <div v-else-if="submitted" class="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm">
      <div class="mx-auto mb-3 flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50 text-emerald-500">
        <svg class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="2" stroke="currentColor">
          <path stroke-linecap="round" stroke-linejoin="round" d="M4.5 12.75l6 6 9-13.5" />
        </svg>
      </div>
      <h1 class="text-lg font-semibold text-slate-900">You're in!</h1>
      <p class="mt-1 text-sm text-slate-500">
        Thanks for signing up for {{ link.campaign.name }}. We'll be in touch shortly with the next steps.
      </p>
    </div>

    <!-- Paused campaign -->
    <div
      v-else-if="link.campaign.status !== 'ACTIVE'"
      class="rounded-xl border border-slate-200 bg-white p-8 text-center shadow-sm"
    >
      <h1 class="text-lg font-semibold text-slate-900">{{ link.campaign.name }} is paused</h1>
      <p class="mt-1 text-sm text-slate-500">
        This campaign isn't accepting new signups right now. Please check back later.
      </p>
    </div>

    <!-- Signup form -->
    <div v-else class="rounded-xl border border-slate-200 bg-white p-8 shadow-sm">
      <div class="mb-6 text-center">
        <p class="text-xs font-medium uppercase tracking-wide text-indigo-600">
          {{ link.referrer.name }} invited you
        </p>
        <h1 class="mt-1.5 text-xl font-semibold text-slate-900">{{ link.campaign.name }}</h1>
        <p class="mt-1.5 text-sm text-slate-500">{{ benefitText }}</p>
      </div>

      <PublicReferralSignupForm
        :campaign-slug="campaignSlug"
        :referral-code="referralCode"
        @success="submitted = true"
      />
    </div>
  </div>
</template>
