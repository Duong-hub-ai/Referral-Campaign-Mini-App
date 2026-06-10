<script setup lang="ts">
import type { Campaign } from '~/types'

defineProps<{ campaigns: Campaign[] }>()
</script>

<template>
  <div>
    <!-- Desktop table -->
    <div class="hidden overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:block">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-sm">
          <thead class="bg-slate-50">
            <tr class="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th class="px-4 py-3">Campaign</th>
              <th class="px-4 py-3">Status</th>
              <th class="px-4 py-3">Rewards</th>
              <th class="px-4 py-3">Referrals</th>
              <th class="px-4 py-3">Created</th>
              <th class="px-4 py-3"><span class="sr-only">Actions</span></th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="campaign in campaigns" :key="campaign.id" class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <NuxtLink :to="`/campaigns/${campaign.id}`" class="font-medium text-slate-900 hover:text-indigo-600">
                  {{ campaign.name }}
                </NuxtLink>
                <p class="mt-0.5 text-xs text-slate-400">/{{ campaign.slug }}</p>
              </td>
              <td class="px-4 py-3">
                <StatusBadge :status="campaign.status" />
              </td>
              <td class="px-4 py-3 text-slate-600">{{ rewardSummary(campaign) }}</td>
              <td class="px-4 py-3 text-slate-600">{{ campaign._count?.referrals ?? 0 }}</td>
              <td class="px-4 py-3 text-slate-500">{{ formatDate(campaign.createdAt) }}</td>
              <td class="px-4 py-3 text-right">
                <NuxtLink
                  :to="`/campaigns/${campaign.id}`"
                  class="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-700 hover:bg-slate-50"
                >
                  Open
                </NuxtLink>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mobile cards -->
    <div class="mobile-card-list md:hidden">
      <article v-for="campaign in campaigns" :key="campaign.id" class="mobile-card">
        <div class="flex items-start justify-between gap-3">
          <div class="min-w-0">
            <NuxtLink :to="`/campaigns/${campaign.id}`" class="font-medium text-slate-900 hover:text-indigo-600">
              {{ campaign.name }}
            </NuxtLink>
            <p class="mt-0.5 truncate text-xs text-slate-400">/{{ campaign.slug }}</p>
          </div>
          <StatusBadge :status="campaign.status" />
        </div>

        <p class="text-sm text-slate-600">{{ rewardSummary(campaign) }}</p>

        <div class="flex items-center justify-between text-xs text-slate-500">
          <span>{{ campaign._count?.referrals ?? 0 }} referrals</span>
          <span>{{ formatDate(campaign.createdAt) }}</span>
        </div>

        <NuxtLink
          :to="`/campaigns/${campaign.id}`"
          class="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50"
        >
          Open campaign
        </NuxtLink>
      </article>
    </div>
  </div>
</template>
