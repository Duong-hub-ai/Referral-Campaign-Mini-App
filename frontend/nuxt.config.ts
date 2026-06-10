import tailwindcss from '@tailwindcss/vite'

export default defineNuxtConfig({
  compatibilityDate: '2025-07-15',
  devtools: { enabled: false },

  css: ['~/assets/css/main.css'],
  vite: {
    plugins: [tailwindcss()],
  },

  // Auto-import components without directory path prefixes
  // (e.g. components/campaigns/CampaignTable.vue -> <CampaignTable />).
  components: [{ path: '~/components', pathPrefix: false }],

  runtimeConfig: {
    public: {
      // Override with NUXT_PUBLIC_API_BASE if the backend runs elsewhere.
      apiBase: 'http://localhost:3001',
      // Optional separate base for SSR (e.g. http://backend:3001 in docker-compose).
      apiBaseSsr: '',
    },
  },

  typescript: {
    strict: true,
  },

  app: {
    head: {
      title: 'Referral Campaigns',
      meta: [{ name: 'viewport', content: 'width=device-width, initial-scale=1' }],
    },
  },
})
