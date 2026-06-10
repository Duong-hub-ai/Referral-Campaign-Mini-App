<script setup lang="ts">
import type { Referral } from '~/types'

defineProps<{
  referrals: Referral[]
  qualifyingId: string | null
}>()

defineEmits<{ qualify: [referral: Referral] }>()
</script>

<template>
  <div>
    <!-- Desktop table -->
    <div class="hidden overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:block">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-sm">
          <thead class="bg-slate-50">
            <tr class="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th class="px-4 py-3">Referred user</th>
              <th class="px-4 py-3">Referrer</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Reward</th>
              <th class="px-4 py-3">Signed up</th>
              <th class="px-4 py-3 text-right">Action</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="referral in referrals" :key="referral.id" class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <p class="font-medium text-slate-900">{{ referral.name }}</p>
                <p class="mt-0.5 text-xs text-slate-400">{{ referral.email }}</p>
              </td>
              <td class="px-4 py-3 text-slate-600">{{ referral.referrerName }}</td>
              <td class="px-4 py-3">
                <StatusBadge :status="referral.status" />
              </td>
              <td class="px-4 py-3">
                <span v-if="referral.reward" class="inline-flex items-center gap-1.5 text-slate-600">
                  {{ formatReward(referral.reward.type, referral.reward.value) }}
                  <StatusBadge :status="referral.reward.status" />
                </span>
                <span v-else class="text-slate-400">—</span>
              </td>
              <td class="px-4 py-3 text-slate-500">{{ formatDate(referral.createdAt) }}</td>
              <td class="px-4 py-3 text-right">
                <button
                  v-if="referral.status === 'SIGNED_UP'"
                  type="button"
                  :disabled="qualifyingId !== null"
                  class="rounded-md border border-emerald-300 bg-emerald-50 px-2.5 py-1 text-xs font-medium text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
                  @click="$emit('qualify', referral)"
                >
                  {{ qualifyingId === referral.id ? 'Qualifying…' : 'Qualify' }}
                </button>
                <span v-else class="text-xs text-slate-400" :title="`Qualified ${formatDate(referral.qualifiedAt)}`">
                  Qualified {{ formatDate(referral.qualifiedAt) }}
                </span>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mobile cards -->
    <div class="mobile-card-list md:hidden">
      <article v-for="referral in referrals" :key="referral.id" class="mobile-card">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <p class="font-medium text-slate-900">{{ referral.name }}</p>
            <p class="mt-0.5 break-all text-xs text-slate-400">{{ referral.email }}</p>
          </div>
          <StatusBadge :status="referral.status" />
        </div>

        <div class="grid grid-cols-2 gap-3 text-sm">
          <div>
            <p class="mobile-card-label">Referrer</p>
            <p class="mobile-card-value">{{ referral.referrerName }}</p>
          </div>
          <div>
            <p class="mobile-card-label">Signed up</p>
            <p class="mobile-card-value">{{ formatDate(referral.createdAt) }}</p>
          </div>
        </div>

        <div v-if="referral.reward">
          <p class="mobile-card-label">Reward</p>
          <div class="mt-1 flex flex-wrap items-center gap-2">
            <span class="text-sm text-slate-700">{{ formatReward(referral.reward.type, referral.reward.value) }}</span>
            <StatusBadge :status="referral.reward.status" />
          </div>
        </div>

        <button
          v-if="referral.status === 'SIGNED_UP'"
          type="button"
          :disabled="qualifyingId !== null"
          class="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-emerald-300 bg-emerald-50 px-3 py-2 text-sm font-medium text-emerald-700 hover:bg-emerald-100 disabled:cursor-not-allowed disabled:opacity-60"
          @click="$emit('qualify', referral)"
        >
          {{ qualifyingId === referral.id ? 'Qualifying…' : 'Qualify referral' }}
        </button>
        <p v-else class="text-xs text-slate-400">Qualified {{ formatDate(referral.qualifiedAt) }}</p>
      </article>
    </div>
  </div>
</template>
