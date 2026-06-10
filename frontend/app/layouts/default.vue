<script setup lang="ts">
const route = useRoute()
const { user, isAdmin, isReferrer, homePath, logout } = useAuth()

const mobileMenuOpen = ref(false)

watch(() => route.path, () => {
  mobileMenuOpen.value = false
})

const navLinkClass =
  'block rounded-md px-3 py-2 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900'
</script>

<template>
  <div class="min-h-screen">
    <header class="border-b border-slate-200 bg-white">
      <div class="mx-auto flex h-14 max-w-6xl items-center justify-between gap-3 px-4 sm:px-6">
        <NuxtLink :to="homePath" class="flex min-w-0 items-center gap-2 font-semibold text-slate-900">
          <span class="flex h-7 w-7 shrink-0 items-center justify-center rounded-md bg-indigo-600 text-sm font-bold text-white">R</span>
          <span class="truncate text-sm sm:text-base">Referral Campaigns</span>
        </NuxtLink>

        <!-- Desktop nav -->
        <nav class="hidden items-center gap-1 text-sm md:flex md:gap-3">
          <template v-if="isAdmin">
            <NuxtLink to="/campaigns" class="rounded-md px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900" active-class="bg-slate-100 text-slate-900">
              Campaigns
            </NuxtLink>
            <NuxtLink to="/rewards" class="rounded-md px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900" active-class="bg-slate-100 text-slate-900">
              Rewards
            </NuxtLink>
          </template>
          <NuxtLink
            v-if="isReferrer"
            to="/portal"
            class="rounded-md px-3 py-1.5 font-medium text-slate-600 hover:bg-slate-100 hover:text-slate-900"
            active-class="bg-slate-100 text-slate-900"
          >
            My portal
          </NuxtLink>
          <div v-if="user" class="ml-2 flex items-center gap-3 border-l border-slate-200 pl-3 sm:pl-4">
            <span class="hidden max-w-[12rem] truncate text-xs text-slate-500 lg:inline">{{ user.email }}</span>
            <button
              type="button"
              class="rounded-md border border-slate-300 px-2.5 py-1 text-xs font-medium text-slate-600 hover:bg-slate-50"
              @click="logout"
            >
              Log out
            </button>
          </div>
        </nav>

        <!-- Mobile menu toggle -->
        <button
          type="button"
          class="inline-flex shrink-0 items-center justify-center rounded-md border border-slate-300 p-2 text-slate-600 hover:bg-slate-50 md:hidden"
          :aria-expanded="mobileMenuOpen"
          aria-label="Open navigation menu"
          @click="mobileMenuOpen = !mobileMenuOpen"
        >
          <svg v-if="!mobileMenuOpen" class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M3.75 6.75h16.5M3.75 12h16.5m-16.5 5.25h16.5" />
          </svg>
          <svg v-else class="h-5 w-5" fill="none" viewBox="0 0 24 24" stroke-width="1.5" stroke="currentColor">
            <path stroke-linecap="round" stroke-linejoin="round" d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>
      </div>

      <!-- Mobile nav panel -->
      <nav
        v-if="mobileMenuOpen"
        class="border-t border-slate-200 bg-white px-4 py-3 text-sm md:hidden"
      >
        <template v-if="isAdmin">
          <NuxtLink to="/campaigns" :class="navLinkClass" active-class="bg-slate-100 text-slate-900">Campaigns</NuxtLink>
          <NuxtLink to="/rewards" :class="navLinkClass" active-class="bg-slate-100 text-slate-900">Rewards</NuxtLink>
        </template>
        <NuxtLink v-if="isReferrer" to="/portal" :class="navLinkClass" active-class="bg-slate-100 text-slate-900">
          My portal
        </NuxtLink>
        <div v-if="user" class="mt-3 border-t border-slate-100 pt-3">
          <p class="truncate px-3 text-xs text-slate-500">{{ user.email }}</p>
          <button
            type="button"
            class="mt-2 w-full rounded-md border border-slate-300 px-3 py-2 text-left text-sm font-medium text-slate-600 hover:bg-slate-50"
            @click="logout"
          >
            Log out
          </button>
        </div>
      </nav>
    </header>

    <main class="mx-auto max-w-6xl px-4 py-6 sm:px-6 sm:py-8">
      <slot />
    </main>
  </div>
</template>
