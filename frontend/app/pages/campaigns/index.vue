<script setup lang="ts">
import type { Campaign } from '~/types'

definePageMeta({ middleware: 'auth', requiredRole: 'ADMIN' })

const {
  data: campaigns,
  pending,
  error,
  refresh,
} = useFetch<Campaign[]>('/campaigns', { baseURL: useApiBase(), headers: useApiHeaders() })

const showCreateModal = ref(false)
const successMessage = ref('')

function onCreated(campaign: Campaign) {
  showCreateModal.value = false
  successMessage.value = `Campaign "${campaign.name}" created.`
  refresh()
  setTimeout(() => (successMessage.value = ''), 4000)
}
</script>

<template>
  <div>
    <div class="mb-6 flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
      <div>
        <h1 class="text-xl font-semibold text-slate-900 sm:text-2xl">Campaigns</h1>
        <p class="mt-0.5 text-sm text-slate-500">Manage your referral campaigns and rewards.</p>
      </div>
      <button
        type="button"
        class="inline-flex min-h-10 w-full items-center justify-center rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700 sm:w-auto"
        @click="showCreateModal = true"
      >
        Create campaign
      </button>
    </div>

    <div
      v-if="successMessage"
      class="mb-4 rounded-lg border border-emerald-200 bg-emerald-50 px-4 py-3 text-sm text-emerald-700"
    >
      {{ successMessage }}
    </div>

    <LoadingState v-if="pending" label="Loading campaigns…" />

    <ErrorAlert
      v-else-if="error"
      message="Could not load campaigns. Make sure the backend is running on the configured API base URL."
      @retry="refresh"
    />

    <EmptyState
      v-else-if="!campaigns || campaigns.length === 0"
      title="No campaigns yet"
      description="Create your first referral campaign to start generating referral links."
    >
      <template #action>
        <button
          type="button"
          class="rounded-md bg-indigo-600 px-4 py-2 text-sm font-medium text-white shadow-sm hover:bg-indigo-700"
          @click="showCreateModal = true"
        >
          Create campaign
        </button>
      </template>
    </EmptyState>

    <CampaignTable v-else :campaigns="campaigns" />

    <BaseModal v-if="showCreateModal" title="Create campaign" @close="showCreateModal = false">
      <CampaignForm @created="onCreated" />
    </BaseModal>
  </div>
</template>
