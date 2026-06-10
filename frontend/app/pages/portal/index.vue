<script setup lang="ts">
import type { PortalData } from '~/types'

definePageMeta({ middleware: 'auth', requiredRole: 'REFERRER' })

const {
  data: portal,
  pending,
  error,
  refresh,
} = useFetch<PortalData>('/me/portal', { baseURL: useApiBase(), headers: useApiHeaders() })

const copiedId = ref<string | null>(null)

async function copyLink(campaignId: string, linkPath: string) {
  await navigator.clipboard.writeText(`${window.location.origin}${linkPath}`)
  copiedId.value = campaignId
  setTimeout(() => {
    if (copiedId.value === campaignId) copiedId.value = null
  }, 2000)
}
</script>

<template>
  <div>
    <LoadingState v-if="pending" label="Loading your portal…" />

    <ErrorAlert v-else-if="error || !portal" message="Could not load your referrer portal." @retry="refresh" />

    <div v-else class="space-y-8">
      <div>
        <h1 class="text-xl font-semibold text-slate-900 sm:text-2xl">Welcome back, {{ portal.referrer.name }}</h1>
        <p class="mt-0.5 text-sm text-slate-500">
          Share your referral links and track your rewards.
        </p>
        <p class="mt-1 text-sm text-slate-500">
          Your code:
          <code class="break-all rounded bg-slate-100 px-1.5 py-0.5 text-xs text-slate-700">{{ portal.referrer.referralCode }}</code>
        </p>
      </div>

      <!-- Campaigns -->
      <section>
        <h2 class="mb-3 text-base font-semibold text-slate-900">Your campaigns</h2>

        <EmptyState
          v-if="portal.campaigns.length === 0"
          title="No campaigns yet"
          description="You will see your referral links here once an admin adds you to a campaign."
        />

        <div v-else class="grid gap-4 md:grid-cols-2">
          <div
            v-for="campaign in portal.campaigns"
            :key="campaign.id"
            class="rounded-lg border border-slate-200 bg-white p-4 shadow-sm"
          >
            <div class="flex items-center justify-between gap-3">
              <h3 class="font-medium text-slate-900">{{ campaign.name }}</h3>
              <StatusBadge :status="campaign.status" />
            </div>
            <p class="mt-1 text-xs text-slate-500">
              You earn {{ formatReward(campaign.referrerRewardType, campaign.referrerRewardValue) }} per qualified referral
            </p>

            <div class="mt-3 flex flex-col gap-2 sm:flex-row sm:items-center">
              <code class="min-w-0 break-all rounded bg-slate-100 px-2 py-1.5 text-xs text-slate-600 sm:flex-1 sm:truncate">
                {{ campaign.linkPath }}
              </code>
              <button
                type="button"
                class="inline-flex min-h-10 shrink-0 items-center justify-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50 sm:min-h-0 sm:px-2.5 sm:py-1.5 sm:text-xs"
                :class="copiedId === campaign.id ? 'border-emerald-300 text-emerald-700' : 'text-slate-700'"
                @click="copyLink(campaign.id, campaign.linkPath)"
              >
                {{ copiedId === campaign.id ? 'Copied!' : 'Copy link' }}
              </button>
            </div>

            <dl class="mt-4 grid grid-cols-3 gap-2 border-t border-slate-100 pt-3 text-center">
              <div>
                <dt class="text-xs text-slate-400">Visits</dt>
                <dd class="text-sm font-semibold text-slate-900">{{ campaign.visits }}</dd>
              </div>
              <div>
                <dt class="text-xs text-slate-400">Signups</dt>
                <dd class="text-sm font-semibold text-slate-900">{{ campaign.signups }}</dd>
              </div>
              <div>
                <dt class="text-xs text-slate-400">Qualified</dt>
                <dd class="text-sm font-semibold text-slate-900">{{ campaign.qualified }}</dd>
              </div>
            </dl>
          </div>
        </div>
      </section>

      <!-- Rewards -->
      <section>
        <h2 class="mb-3 text-base font-semibold text-slate-900">Your rewards</h2>

        <EmptyState
          v-if="portal.rewards.length === 0"
          title="No rewards yet"
          description="Rewards appear here when your referrals qualify."
        />

        <!-- Desktop table -->
        <div v-else class="hidden overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:block">
          <table class="min-w-full divide-y divide-slate-200 text-sm">
            <thead class="bg-slate-50">
              <tr class="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
                <th class="px-4 py-3">Reward</th>
                <th class="px-4 py-3">Campaign</th>
                <th class="px-4 py-3">Referred user</th>
                <th class="px-4 py-3">Status</th>
                <th class="px-4 py-3">Earned</th>
              </tr>
            </thead>
            <tbody class="divide-y divide-slate-100">
              <tr v-for="reward in portal.rewards" :key="reward.id">
                <td class="px-4 py-3 font-medium text-slate-900">
                  {{ formatReward(reward.type, reward.value) }}
                </td>
                <td class="px-4 py-3 text-slate-600">{{ reward.campaignName }}</td>
                <td class="px-4 py-3 text-slate-600">{{ reward.referralName }}</td>
                <td class="px-4 py-3">
                  <StatusBadge :status="reward.status" />
                </td>
                <td class="px-4 py-3 text-slate-500">{{ formatDate(reward.createdAt) }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- Mobile cards -->
        <div v-if="portal.rewards.length > 0" class="mobile-card-list md:hidden">
          <article v-for="reward in portal.rewards" :key="reward.id" class="mobile-card">
            <div class="flex items-start justify-between gap-3">
              <p class="font-medium text-slate-900">{{ formatReward(reward.type, reward.value) }}</p>
              <StatusBadge :status="reward.status" />
            </div>
            <div class="grid grid-cols-2 gap-3 text-sm">
              <div>
                <p class="mobile-card-label">Campaign</p>
                <p class="mobile-card-value">{{ reward.campaignName }}</p>
              </div>
              <div>
                <p class="mobile-card-label">Earned</p>
                <p class="mobile-card-value">{{ formatDate(reward.createdAt) }}</p>
              </div>
            </div>
            <div>
              <p class="mobile-card-label">Referred user</p>
              <p class="mobile-card-value">{{ reward.referralName }}</p>
            </div>
          </article>
        </div>
      </section>
    </div>
  </div>
</template>
