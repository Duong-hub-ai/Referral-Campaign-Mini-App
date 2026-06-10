<script setup lang="ts">
import type { Campaign, CampaignStats, Paginated, Referral, Referrer } from '~/types'

definePageMeta({ middleware: 'auth', requiredRole: 'ADMIN' })

const route = useRoute()
const campaignId = route.params.id as string

const apiBase = useApiBase()
const apiHeaders = useApiHeaders()
const api = useApiClient()

const {
  data: campaign,
  pending: campaignPending,
  error: campaignError,
  refresh: refreshCampaign,
} = useFetch<Campaign>(`/campaigns/${campaignId}`, { baseURL: apiBase, headers: apiHeaders })

const { data: stats, refresh: refreshStats } = useFetch<CampaignStats>(
  `/campaigns/${campaignId}/stats`,
  { baseURL: apiBase, headers: apiHeaders },
)

// --- Referrers (paginated + searchable) -------------------------------------
const referrerPage = ref(1)
const referrerSearch = ref('')

const {
  data: referrers,
  pending: referrersPending,
  refresh: refreshReferrers,
} = useFetch<Paginated<Referrer>>(`/campaigns/${campaignId}/referrers`, {
  baseURL: apiBase,
  headers: apiHeaders,
  query: { page: referrerPage, limit: 10, search: referrerSearch },
})

// --- Referrals (paginated + filterable + searchable) ------------------------
const referralPage = ref(1)
const referralStatus = ref<'' | 'SIGNED_UP' | 'QUALIFIED'>('')
const referralSearchInput = ref('')
const referralSearch = ref('')

let searchTimer: ReturnType<typeof setTimeout> | undefined
watch(referralSearchInput, (value) => {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => {
    referralSearch.value = value.trim()
    referralPage.value = 1
  }, 300)
})
watch(referralStatus, () => (referralPage.value = 1))

const {
  data: referrals,
  pending: referralsPending,
  refresh: refreshReferrals,
} = useFetch<Paginated<Referral>>(`/campaigns/${campaignId}/referrals`, {
  baseURL: apiBase,
  headers: apiHeaders,
  query: computed(() => ({
    page: referralPage.value,
    limit: 10,
    ...(referralStatus.value ? { status: referralStatus.value } : {}),
    ...(referralSearch.value ? { search: referralSearch.value } : {}),
  })),
})

const referralsAreFiltered = computed(() => Boolean(referralStatus.value || referralSearch.value))

// --- Pause / reactivate ------------------------------------------------------
const togglingStatus = ref(false)
const actionError = ref('')

async function toggleStatus() {
  if (!campaign.value) return
  togglingStatus.value = true
  actionError.value = ''
  try {
    await api(`/campaigns/${campaignId}`, {
      method: 'PATCH',
      body: { status: campaign.value.status === 'ACTIVE' ? 'PAUSED' : 'ACTIVE' },
    })
    await refreshCampaign()
  } catch (error) {
    actionError.value = getApiErrorMessage(error, 'Could not update the campaign status.')
  } finally {
    togglingStatus.value = false
  }
}

// --- Add referrer ------------------------------------------------------------
const showReferrerModal = ref(false)

function onReferrerCreated() {
  showReferrerModal.value = false
  refreshReferrers()
}

// --- Qualify referral ---------------------------------------------------------
const qualifyingId = ref<string | null>(null)

async function qualify(referral: Referral) {
  qualifyingId.value = referral.id
  actionError.value = ''
  try {
    await api(`/admin/referrals/${referral.id}/qualify`, { method: 'POST' })
    await Promise.all([refreshReferrals(), refreshStats()])
  } catch (error) {
    actionError.value = getApiErrorMessage(error, 'Could not qualify the referral.')
  } finally {
    qualifyingId.value = null
  }
}

const filterButtonClass = (active: boolean) =>
  active
    ? 'rounded-md bg-slate-900 px-2.5 py-1 text-xs font-medium text-white'
    : 'rounded-md border border-slate-300 bg-white px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50'
</script>

<template>
  <div>
    <LoadingState v-if="campaignPending" label="Loading campaign…" />

    <ErrorAlert
      v-else-if="campaignError || !campaign"
      message="Campaign not found or the backend is unreachable."
      @retry="refreshCampaign"
    />

    <div v-else class="space-y-8">
      <!-- Header -->
      <div class="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
        <div class="min-w-0">
          <NuxtLink to="/campaigns" class="text-xs font-medium text-slate-400 hover:text-slate-600">
            &larr; All campaigns
          </NuxtLink>
          <div class="mt-1 flex flex-wrap items-center gap-2 sm:gap-3">
            <h1 class="text-xl font-semibold text-slate-900 sm:text-2xl">{{ campaign.name }}</h1>
            <StatusBadge :status="campaign.status" />
          </div>
          <p class="mt-1 text-sm text-slate-500">{{ rewardSummary(campaign) }}</p>
        </div>
        <button
          type="button"
          :disabled="togglingStatus"
          class="inline-flex min-h-10 w-full shrink-0 items-center justify-center rounded-md border px-4 py-2 text-sm font-medium shadow-sm disabled:cursor-not-allowed disabled:opacity-60 sm:w-auto"
          :class="
            campaign.status === 'ACTIVE'
              ? 'border-amber-300 bg-amber-50 text-amber-700 hover:bg-amber-100'
              : 'border-emerald-300 bg-emerald-50 text-emerald-700 hover:bg-emerald-100'
          "
          @click="toggleStatus"
        >
          <template v-if="togglingStatus">Saving…</template>
          <template v-else>{{ campaign.status === 'ACTIVE' ? 'Pause campaign' : 'Reactivate campaign' }}</template>
        </button>
      </div>

      <ErrorAlert v-if="actionError" :message="actionError" />

      <!-- KPI cards -->
      <CampaignStatsCards v-if="stats" :stats="stats" />

      <!-- Referrers -->
      <section>
        <div class="mb-3 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 class="text-base font-semibold text-slate-900">Referrers</h2>
          <div class="flex w-full flex-col gap-2 sm:w-auto sm:flex-row sm:items-center">
            <input
              v-model="referrerSearch"
              type="search"
              placeholder="Search referrers…"
              class="min-h-10 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:w-44 sm:text-xs"
            />
            <button
              type="button"
              class="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 shadow-sm hover:bg-slate-50 sm:w-auto sm:py-1.5"
              @click="showReferrerModal = true"
            >
              Add referrer
            </button>
          </div>
        </div>

        <LoadingState v-if="referrersPending" label="Loading referrers…" />
        <EmptyState
          v-else-if="!referrers || referrers.items.length === 0"
          :title="referrerSearch ? 'No referrers match your search' : 'No referrers yet'"
          :description="referrerSearch ? 'Try a different name or email.' : 'Add a referrer to generate their personal referral link.'"
        >
          <template v-if="!referrerSearch" #action>
            <button
              type="button"
              class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
              @click="showReferrerModal = true"
            >
              Add referrer
            </button>
          </template>
        </EmptyState>
        <template v-else>
          <ReferrerList :referrers="referrers.items" :campaign-slug="campaign.slug" />
          <PaginationControls :pagination="referrers" @change="referrerPage = $event" />
        </template>
      </section>

      <!-- Referrals -->
      <section>
        <div class="mb-3 flex flex-col gap-3">
          <h2 class="text-base font-semibold text-slate-900">Recent referrals</h2>
          <div class="flex w-full flex-col gap-2 sm:flex-row sm:items-center">
            <input
              v-model="referralSearchInput"
              type="search"
              placeholder="Search name or email…"
              class="min-h-10 w-full rounded-md border border-slate-300 px-3 py-2 text-sm shadow-sm focus:border-indigo-500 focus:outline-none focus:ring-1 focus:ring-indigo-500 sm:max-w-xs sm:text-xs"
            />
            <div class="scroll-tabs">
              <button type="button" class="shrink-0" :class="filterButtonClass(referralStatus === '')" @click="referralStatus = ''">
                All
              </button>
              <button
                type="button"
                class="shrink-0"
                :class="filterButtonClass(referralStatus === 'SIGNED_UP')"
                @click="referralStatus = 'SIGNED_UP'"
              >
                Signed up
              </button>
              <button
                type="button"
                class="shrink-0"
                :class="filterButtonClass(referralStatus === 'QUALIFIED')"
                @click="referralStatus = 'QUALIFIED'"
              >
                Qualified
              </button>
            </div>
          </div>
        </div>

        <LoadingState v-if="referralsPending" label="Loading referrals…" />
        <EmptyState
          v-else-if="!referrals || referrals.items.length === 0"
          :title="referralsAreFiltered ? 'No referrals match your filters' : 'No referrals yet'"
          :description="
            referralsAreFiltered
              ? 'Try changing the status filter or search.'
              : 'Referrals appear here once people sign up through a referral link.'
          "
        />
        <template v-else>
          <ReferralTable :referrals="referrals.items" :qualifying-id="qualifyingId" @qualify="qualify" />
          <PaginationControls :pagination="referrals" @change="referralPage = $event" />
        </template>
      </section>
    </div>

    <BaseModal v-if="showReferrerModal" title="Add referrer" @close="showReferrerModal = false">
      <ReferrerForm :campaign-id="campaignId" @created="onReferrerCreated" />
    </BaseModal>
  </div>
</template>
