import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { VitePWA } from 'vite-plugin-pwa';

/** Ruta base: "/" en local; "/ProyectoCinepolis-/" al publicar en GitHub Pages (BASE_PATH). */
const base = process.env.BASE_PATH ?? '/';

export default defineConfig({
  base,
  plugins: [
    react(),
    tailwindcss(),
    VitePWA({
      registerType: 'prompt',
      includeAssets: ['favicon.svg', 'icons/apple-touch-icon.png'],
      manifest: {
        id: base,
        name: 'Cinépolis · Rediseño UX (demostración)',
        short_name: 'Cinépolis',
        description: 'Cartelera, horarios y compra de boletos y alimentos. Prototipo académico con datos y pagos simulados.',
        lang: 'es-MX',
        dir: 'ltr',
        start_url: base,
        scope: base,
        display: 'standalone',
        orientation: 'any',
        theme_color: '#071330',
        background_color: '#040a1c',
        categories: ['entertainment', 'lifestyle'],
        icons: [
          { src: 'icons/icon-192.png', sizes: '192x192', type: 'image/png' },
          { src: 'icons/icon-512.png', sizes: '512x512', type: 'image/png' },
          { src: 'icons/icon-maskable-512.png', sizes: '512x512', type: 'image/png', purpose: 'maskable' },
        ],
        shortcuts: [
          { name: 'Cartelera', url: `${base}cartelera`, icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Horarios', url: `${base}horarios`, icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
          { name: 'Mis boletos', url: `${base}mis-boletos`, icons: [{ src: 'icons/icon-192.png', sizes: '192x192' }] },
        ],
      },
      workbox: {
        // Toda la app (incluidos los datos de demostración) queda en caché: funciona sin conexión.
        globPatterns: ['**/*.{js,css,html,woff2,png,svg}'],
        navigateFallback: `${base}index.html`,
        cleanupOutdatedCaches: true,
        maximumFileSizeToCacheInBytes: 3 * 1024 * 1024,
      },
    }),
  ],
  test: {
    include: ['tests/unit/**/*.test.ts'],
    environment: 'node',
    setupFiles: ['tests/unit/setup.ts'],
  },
} as never);
