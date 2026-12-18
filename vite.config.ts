import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { VitePWA } from 'vite-plugin-pwa'

export default defineConfig({
  server: { allowedHosts: true },
  preview: { allowedHosts: true },
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'autoUpdate', 
      manifest: {                 //makes the app installable
        name: 'TableTap',
        short_name: 'TableTap',
        description: 'Scan, browse and order from your table',
        start_url: '/',
        display: 'standalone',
        theme_color: '#1f2937',
        background_color: '#ffffff',
        icons: [
          { src: '/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icon-maskable.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        navigateFallback: '/index.html', // so /t/5 opens offline
        globPatterns: ['**/*.{js,css,html,svg,png,webp,woff2}'],    //these files are saved on first visit.
        runtimeCaching: [
          {
            urlPattern: ({ request }) => request.destination === 'image',
            handler: 'CacheFirst',
            options: {  cacheName: 'images',
            expiration: { maxEntries: 80, maxAgeSeconds: 60 * 60 * 24 * 30 },
            cacheableResponse: { statuses: [0, 200] }, },
          },
        ],
      },
      devOptions: { enabled: true }, // lets you test the service worker in dev
    }),
  ],
})