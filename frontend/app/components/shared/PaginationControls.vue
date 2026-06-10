<script setup lang="ts">
import type { Paginated } from '~/types'

defineProps<{ pagination: Pick<Paginated<unknown>, 'page' | 'totalPages' | 'total'> }>()
defineEmits<{ change: [page: number] }>()
</script>

<template>
  <div
    v-if="pagination.totalPages > 1"
    class="flex flex-col gap-2 border-t border-slate-100 bg-white px-4 py-3 text-sm sm:flex-row sm:items-center sm:justify-between sm:py-2.5"
  >
    <p class="text-center text-xs text-slate-500 sm:text-left">
      Page {{ pagination.page }} of {{ pagination.totalPages }} · {{ pagination.total }} total
    </p>
    <div class="flex justify-center gap-2 sm:justify-end">
      <button
        type="button"
        :disabled="pagination.page <= 1"
        class="min-h-9 min-w-[5.5rem] rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        @click="$emit('change', pagination.page - 1)"
      >
        Previous
      </button>
      <button
        type="button"
        :disabled="pagination.page >= pagination.totalPages"
        class="min-h-9 min-w-[5.5rem] rounded-md border border-slate-300 px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-40"
        @click="$emit('change', pagination.page + 1)"
      >
        Next
      </button>
    </div>
  </div>
</template>
