<script setup lang="ts">
import type { RewardListItem } from '~/types'

defineProps<{
  rewards: RewardListItem[]
  actingId: string | null
}>()

defineEmits<{ approve: [reward: RewardListItem]; pay: [reward: RewardListItem] }>()
</script>

<template>
  <div>
    <!-- Desktop table -->
    <div class="hidden overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:block">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-sm">
          <thead class="bg-slate-50">
            <tr class="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th class="px-4 py-3">Reward</th>
              <th class="px-4 py-3">Campaign</th>
              <th class="px-4 py-3">Referrer</th>
              <th class="px-4 py-3">Referred user</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="reward in rewards" :key="reward.id" class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <p class="font-medium text-slate-900">{{ formatReward(reward.type, reward.value) }}</p>
                <p class="mt-0.5 text-xs text-slate-400">Created {{ formatDate(reward.createdAt) }}</p>
              </td>
              <td class="px-4 py-3 text-slate-600">{{ reward.campaignName }}</td>
              <td class="px-4 py-3">
                <p class="text-slate-700">{{ reward.referrerName }}</p>
                <p class="text-xs text-slate-400">{{ reward.referrerEmail }}</p>
              </td>
              <td class="px-4 py-3 text-slate-600">{{ reward.referralName }}</td>
              <td class="px-4 py-3">
                <StatusBadge :status="reward.status" />
              </td>
              <td class="px-4 py-3 text-right">
                <button
                  v-if="reward.status === 'PENDING'"
                  type="button"
                  :disabled="actingId !== null"
                  class="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                  @click="$emit('approve', reward)"
                >
                  {{ actingId === reward.id ? 'Approving…' : 'Approve' }}
                </button>
                <button
                  v-else-if="reward.status === 'APPROVED'"
                  type="button"
                  :disabled="actingId !== null"
                  class="rounded-md border border-indigo-300 bg-indigo-50 px-2.5 py-1 text-xs font-medium text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
                  @click="$emit('pay', reward)"
                >
                  {{ actingId === reward.id ? 'Saving…' : 'Mark paid' }}
                </button>
                <span v-else class="text-xs text-slate-400">Paid {{ formatDate(reward.paidAt) }}</span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mobile cards -->
    <div class="mobile-card-list md:hidden">
      <article v-for="reward in rewards" :key="reward.id" class="mobile-card">
        <div class="flex items-start justify-between gap-3">
          <div>
            <p class="font-medium text-slate-900">{{ formatReward(reward.type, reward.value) }}</p>
            <p class="mt-0.5 text-xs text-slate-400">Created {{ formatDate(reward.createdAt) }}</p>
          </div>
          <StatusBadge :status="reward.status" />
        </div>

        <div class="space-y-2 text-sm">
          <div>
            <p class="mobile-card-label">Campaign</p>
            <p class="mobile-card-value">{{ reward.campaignName }}</p>
          </div>
          <div>
            <p class="mobile-card-label">Referrer</p>
            <p class="mobile-card-value">{{ reward.referrerName }}</p>
            <p class="break-all text-xs text-slate-400">{{ reward.referrerEmail }}</p>
          </div>
          <div>
            <p class="mobile-card-label">Referred user</p>
            <p class="mobile-card-value">{{ reward.referralName }}</p>
          </div>
        </div>

        <button
          v-if="reward.status === 'PENDING'"
          type="button"
          :disabled="actingId !== null"
          class="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
          @click="$emit('approve', reward)"
        >
          {{ actingId === reward.id ? 'Approving…' : 'Approve reward' }}
        </button>
        <button
          v-else-if="reward.status === 'APPROVED'"
          type="button"
          :disabled="actingId !== null"
          class="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-indigo-300 bg-indigo-50 px-3 py-2 text-sm font-medium text-indigo-700 hover:bg-indigo-100 disabled:cursor-not-allowed disabled:opacity-60"
          @click="$emit('pay', reward)"
        >
          {{ actingId === reward.id ? 'Saving…' : 'Mark as paid' }}
        </button>
        <p v-else class="text-xs text-slate-400">Paid {{ formatDate(reward.paidAt) }}</p>
      </article>
    </div>
  </div>
</template>
