import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

import ledger from './api/ledger.ts'

export default defineConfig(({ mode }) => ({
  plugins: [
    {
      name: 'finance-local-api',
      apply: 'serve',
      configureServer(server) {
        const env = loadEnv(mode, process.cwd(), ['FINANCE_', 'GOOGLE_SERVICE_ACCOUNT_JSON', 'VITE_SUPABASE_'])
        for (const [key, value] of Object.entries(env)) process.env[key] ??= value
        server.middlewares.use('/api/ledger', ledger)
      },
    },
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.svg'],
      manifest: {
        name: 'Finance — Personal dashboard',
        short_name: 'Finance',
        description: 'A clear view of your personal finances.',
        theme_color: '#f7f7f5',
        background_color: '#f7f7f5',
        display: 'standalone',
        orientation: 'portrait-primary',
        start_url: '/',
        icons: [{ src: '/icons/finance-mark.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any maskable' }],
      },
      workbox: { navigateFallback: '/index.html', navigateFallbackDenylist: [/^\/api\//] },
    }),
  ],
}))
