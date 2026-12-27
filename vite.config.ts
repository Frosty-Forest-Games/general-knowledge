import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { VitePWA } from 'vite-plugin-pwa'

// The app is served from https://frosty-forest-games.github.io/general-knowledge/
const base = '/general-knowledge/'

export default defineConfig({
  base,
  plugins: [
    react(),
    VitePWA({
      registerType: 'autoUpdate',
      includeAssets: ['favicon.ico', 'apple-touch-icon-180x180.png', 'icon.svg'],
      manifest: {
        name: 'General Knowledge',
        short_name: 'Knowledge',
        description: 'A calm app for learning general knowledge.',
        lang: 'en',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        background_color: '#f7f5f0',
        theme_color: '#f7f5f0',
        icons: [
          { src: 'pwa-64x64.png', sizes: '64x64', type: 'image/png' },
          { src: 'pwa-192x192.png', sizes: '192x192', type: 'image/png' },
          { src: 'pwa-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'any' },
          { src: 'maskable-icon-512x512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        // Offline: the app itself, its data, maps and flags are stored on install.
        globPatterns: ['**/*.{js,css,html,svg,png,ico,woff2,json}'],
        globIgnores: ['media/**', 'sources/**'],
        // Photos and other pictures are saved the first time they are viewed.
        runtimeCaching: [
          {
            // The sources of a page's facts, loaded only while the sources are switched on (src/sources/).
            urlPattern: ({ url }) => url.pathname.includes('/sources/') && url.pathname.endsWith('.json'),
            handler: 'StaleWhileRevalidate',
            options: { cacheName: 'sources', expiration: { maxEntries: 400, purgeOnQuotaError: true }, cacheableResponse: { statuses: [200] } },
          },
          {
            // The Art section's small paintings: their own store, never cleared out, filled by src/categories/art/offline.ts.
            urlPattern: ({ url }) => url.pathname.includes('/media/art/'),
            handler: 'CacheFirst',
            options: { cacheName: 'art-small', cacheableResponse: { statuses: [200] } },
          },
          {
            // The app's own pictures only: large paintings are saved only on request (Keep offline).
            urlPattern: ({ request, sameOrigin, url }) => sameOrigin && request.destination === 'image' && !url.pathname.includes('/media/art-large/'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'pictures',
              expiration: { maxEntries: 3000, purgeOnQuotaError: true },
            },
          },
          {
            // Words' sound files (data:audio), fetched whole by the speaker button.
            urlPattern: ({ url }) => url.pathname.includes('/audio/') && url.pathname.endsWith('.m4a'),
            handler: 'CacheFirst',
            options: {
              cacheName: 'sounds',
              expiration: { maxEntries: 5000, purgeOnQuotaError: true },
              cacheableResponse: { statuses: [200] },
              rangeRequests: true,
            },
          },
        ],
      },
    }),
  ],
})
