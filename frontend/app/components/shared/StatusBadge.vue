<script setup lang="ts">
const props = defineProps<{ status: string }>()

const styles: Record<string, { label: string; classes: string }> = {
  ACTIVE: { label: 'Active', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  PAUSED: { label: 'Paused', classes: 'bg-amber-50 text-amber-700 ring-amber-600/20' },
  SIGNED_UP: { label: 'Signed up', classes: 'bg-sky-50 text-sky-700 ring-sky-600/20' },
  QUALIFIED: { label: 'Qualified', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
  PENDING: { label: 'Pending', classes: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
  APPROVED: { label: 'Approved', classes: 'bg-indigo-50 text-indigo-700 ring-indigo-600/20' },
  PAID: { label: 'Paid', classes: 'bg-emerald-50 text-emerald-700 ring-emerald-600/20' },
}

const badge = computed(
  () => styles[props.status] ?? { label: props.status, classes: 'bg-slate-100 text-slate-600 ring-slate-500/20' },
)
</script>

<template>
  <span
    class="inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium ring-1 ring-inset"
    :class="badge.classes"
  >
    {{ badge.label }}
  </span>
</template>
