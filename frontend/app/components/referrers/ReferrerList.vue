<script setup lang="ts">
import type { Referrer } from '~/types'

const props = defineProps<{
  referrers: Referrer[]
  campaignSlug: string
}>()

const copiedId = ref<string | null>(null)

function fullLink(referrer: Referrer): string {
  const path = referralLinkPath(props.campaignSlug, referrer.referralCode)
  return import.meta.client ? `${window.location.origin}${path}` : path
}

async function copyLink(referrer: Referrer) {
  await navigator.clipboard.writeText(fullLink(referrer))
  copiedId.value = referrer.id
  setTimeout(() => {
    if (copiedId.value === referrer.id) copiedId.value = null
  }, 2000)
}
</script>

<template>
  <div>
    <!-- Desktop table -->
    <div class="hidden overflow-hidden rounded-lg border border-slate-200 bg-white shadow-sm md:block">
      <div class="overflow-x-auto">
        <table class="min-w-full divide-y divide-slate-200 text-sm">
          <thead class="bg-slate-50">
            <tr class="text-left text-xs font-semibold uppercase tracking-wide text-slate-500">
              <th class="px-4 py-3">Referrer</th>
              <th class="px-4 py-3">Visits</th>
              <th class="px-4 py-3">Referrals</th>
              <th class="px-4 py-3">Referral link</th>
            </tr>
          </thead>
          <tbody class="divide-y divide-slate-100">
            <tr v-for="referrer in referrers" :key="referrer.id" class="hover:bg-slate-50">
              <td class="px-4 py-3">
                <p class="font-medium text-slate-900">{{ referrer.name }}</p>
                <p class="mt-0.5 text-xs text-slate-400">{{ referrer.email }}</p>
              </td>
              <td class="px-4 py-3 text-slate-600">{{ referrer.visits ?? 0 }}</td>
              <td class="px-4 py-3 text-slate-600">{{ referrer.referrals ?? 0 }}</td>
              <td class="px-4 py-3">
                <div class="flex items-center gap-2">
                  <code class="max-w-[16rem] truncate rounded bg-slate-100 px-2 py-1 text-xs text-slate-600">
                    {{ referralLinkPath(campaignSlug, referrer.referralCode) }}
                  </code>
                  <button
                    type="button"
                    class="shrink-0 rounded-md border border-slate-300 px-2 py-1 text-xs font-medium hover:bg-slate-50"
                    :class="copiedId === referrer.id ? 'border-emerald-300 text-emerald-700' : 'text-slate-700'"
                    @click="copyLink(referrer)"
                  >
                    {{ copiedId === referrer.id ? 'Copied!' : 'Copy' }}
                  </button>
                </div>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>

    <!-- Mobile cards -->
    <div class="mobile-card-list md:hidden">
      <article v-for="referrer in referrers" :key="referrer.id" class="mobile-card">
        <div>
          <p class="font-medium text-slate-900">{{ referrer.name }}</p>
          <p class="mt-0.5 break-all text-xs text-slate-400">{{ referrer.email }}</p>
        </div>

        <div class="flex gap-4 text-sm text-slate-600">
          <span><span class="mobile-card-label">Visits</span> {{ referrer.visits ?? 0 }}</span>
          <span><span class="mobile-card-label">Referrals</span> {{ referrer.referrals ?? 0 }}</span>
        </div>

        <div>
          <p class="mobile-card-label mb-1">Referral link</p>
          <code class="block break-all rounded bg-slate-100 px-2 py-1.5 text-xs text-slate-600">
            {{ referralLinkPath(campaignSlug, referrer.referralCode) }}
          </code>
        </div>

        <button
          type="button"
          class="inline-flex min-h-10 w-full items-center justify-center rounded-md border border-slate-300 px-3 py-2 text-sm font-medium hover:bg-slate-50"
          :class="copiedId === referrer.id ? 'border-emerald-300 text-emerald-700' : 'text-slate-700'"
          @click="copyLink(referrer)"
        >
          {{ copiedId === referrer.id ? 'Copied to clipboard!' : 'Copy referral link' }}
        </button>
      </article>
    </div>
  </div>
</template>
