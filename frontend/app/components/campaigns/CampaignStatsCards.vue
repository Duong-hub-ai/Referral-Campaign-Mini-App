<script setup lang="ts">
import type { CampaignStats } from '~/types'

const props = defineProps<{ stats: CampaignStats }>()

const cards = computed(() => [
  {
    label: 'Visits',
    value: String(props.stats.visits),
    hint: `${props.stats.uniqueVisitors} unique visitors`,
  },
  { label: 'Signups', value: String(props.stats.signups), hint: 'Referred users signed up' },
  { label: 'Qualified', value: String(props.stats.qualified), hint: `${props.stats.pendingRewards} pending rewards` },
  { label: 'Conversion rate', value: `${props.stats.conversionRate}%`, hint: 'Visits to signups' },
])
</script>

<template>
  <div class="grid grid-cols-1 gap-3 sm:grid-cols-2 sm:gap-4 lg:grid-cols-4">
    <div
      v-for="card in cards"
      :key="card.label"
      class="rounded-lg border border-slate-200 bg-white px-4 py-4 shadow-sm"
    >
      <p class="text-xs font-medium uppercase tracking-wide text-slate-500">{{ card.label }}</p>
      <p class="mt-1.5 text-2xl font-semibold text-slate-900">{{ card.value }}</p>
      <p class="mt-0.5 text-xs text-slate-400">{{ card.hint }}</p>
    </div>
  </div>
</template>
