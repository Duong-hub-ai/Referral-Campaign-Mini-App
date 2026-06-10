<script setup lang="ts">
import type { Paginated, RewardListItem, RewardStatus } from '~/types'

definePageMeta({ middleware: 'auth', requiredRole: 'ADMIN' })

const api = useApiClient()

const page = ref(1)
const statusFilter = ref<'' | RewardStatus>('')
watch(statusFilter, () => (page.value = 1))

const {
  data: rewards,
  pending,
  error,
  refresh,
} = useFetch<Paginated<RewardListItem>>('/admin/rewards', {
  baseURL: useApiBase(),
  headers: useApiHeaders(),
  query: computed(() => ({
    page: page.value,
    limit: 10,
    ...(statusFilter.value ? { status: statusFilter.value } : {}),
  })),
})

const actingId = ref<string | null>(null)
const actionError = ref('')

async function act(reward: RewardListItem, action: 'approve' | 'pay') {
  actingId.value = reward.id
  actionError.value = ''
  try {
    await api(`/admin/rewards/${reward.id}/${action}`, { method: 'POST' })
    await refresh()
  } catch (err) {
    actionError.value = getApiErrorMessage(err, 'Could not update the reward.')
  } finally {
    actingId.value = null
  }
}

const tabs: Array<{ label: string; value: '' | RewardStatus }> = [
  { label: 'All', value: '' },
  { label: 'Pending', value: 'PENDING' },
  { label: 'Approved', value: 'APPROVED' },
  { label: 'Paid', value: 'PAID' },
]

const tabClass = (active: boolean) =>
  active
    ? 'shrink-0 rounded-md bg-slate-900 px-3 py-2 text-sm font-medium text-white sm:py-1.5'
    : 'shrink-0 rounded-md border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-600 hover:bg-slate-50 sm:py-1.5'
</script>

<template>
  <div>
    <div class="mb-6 flex flex-col gap-4">
      <div>
        <h1 class="text-xl font-semibold text-slate-900 sm:text-2xl">Rewards</h1>
        <p class="mt-0.5 text-sm text-slate-500">Review and pay out referral rewards.</p>
      </div>
      <div class="scroll-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          :class="tabClass(statusFilter === tab.value)"
          @click="statusFilter = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>
    </div>

    <ErrorAlert v-if="actionError" :message="actionError" class="mb-4" />

    <LoadingState v-if="pending" label="Loading rewards…" />

    <ErrorAlert v-else-if="error" message="Could not load rewards." @retry="refresh" />

    <EmptyState
      v-else-if="!rewards || rewards.items.length === 0"
      title="No rewards here"
      description="Rewards are created automatically when referrals qualify."
    />

    <template v-else>
      <RewardTable
        :rewards="rewards.items"
        :acting-id="actingId"
        @approve="act($event, 'approve')"
        @pay="act($event, 'pay')"
      />
      <PaginationControls :pagination="rewards" @change="page = $event" />
    </template>
  </div>
</template>
