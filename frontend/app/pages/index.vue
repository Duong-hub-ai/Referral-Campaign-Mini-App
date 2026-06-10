<script setup lang="ts">
const { user, homePath } = useAuth()

await navigateTo(user.value ? homePath.value : '/login')
</script>

<template>
  <div />
</template>
