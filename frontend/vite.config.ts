/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url';

import react from '@vitejs/plugin-react';
import { defineConfig } from 'vite';
import { VitePWA } from 'vite-plugin-pwa';

export default defineConfig(({ mode }) => ({
  plugins: [
    react(),
    VitePWA({
      // 'prompt' + własna logika w registerServiceWorker.ts: aktualizacja jest automatyczna,
      // ale czeka na zamknięcie otwartego dialogu (inaczej 'autoUpdate' przeładowałby stronę w trakcie edycji).
      registerType: 'prompt',
      injectRegister: false,
      disable: mode === 'e2e',
      includeAssets: ['favicon.svg', 'icons/*.png'],
      manifest: {
        name: 'Delegacje',
        short_name: 'Delegacje',
        description: 'Aplikacja do obsługi delegacji służbowych.',
        lang: 'pl',
        id: '/',
        start_url: '/',
        scope: '/',
        display: 'standalone',
        orientation: 'portrait',
        theme_color: '#002e7a',
        background_color: '#0a1a3a',
        icons: [
          { src: '/icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: '/icons/icon-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
      },
      workbox: {
        globPatterns: ['**/*.{js,css,html,svg,png,woff2}'],
        cleanupOutdatedCaches: true,
        // Trasy SPA działają offline; API (inna domena) nigdy nie jest cache'owane przez SW.
        navigateFallback: '/index.html',
      },
    }),
  ],
  resolve: {
    alias: { '@': fileURLToPath(new URL('./src', import.meta.url)) },
  },
  build: {
    sourcemap: false,
    target: 'es2022',
    // Biblioteki zewnętrzne w osobnych chunkach: kod aplikacji zmienia się często, zależności rzadko (lepszy cache).
    rolldownOptions: {
      output: {
        codeSplitting: {
          groups: [
            // Rolldown normalizuje identyfikatory modułów do ukośników, także na Windows.
            { name: 'react-vendor', test: /node_modules\/(react|react-dom|scheduler)\// },
            { name: 'router', test: /node_modules\/react-router/ },
            {
              name: 'data-vendor',
              test: /node_modules\/(@tanstack|react-hook-form|@hookform|zod)\//,
            },
          ],
        },
      },
    },
  },
  test: {
    globals: true,
    environment: 'jsdom',
    env: { VITE_API_BASE_URL: 'http://api.test', VITE_APP_ENV: 'development' },
    setupFiles: ['./src/test/setup.ts'],
    include: ['src/**/*.test.{ts,tsx}'],
    css: { modules: { classNameStrategy: 'non-scoped' } },
  },
}));
