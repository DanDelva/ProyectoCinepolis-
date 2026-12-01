import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';
import tailwindcss from '@tailwindcss/vite';
import { viteSingleFile } from 'vite-plugin-singlefile';
import { fileURLToPath } from 'node:url';

/** Versión de un solo archivo HTML: se abre con doble clic, sin servidor. */
export default defineConfig({
  plugins: [react(), tailwindcss(), viteSingleFile()],
  resolve: { alias: { 'virtual:pwa-register/react': fileURLToPath(new URL('./src/components/pwa/register-stub.ts', import.meta.url)) } },
  define: { 'import.meta.env.VITE_SINGLE_FILE': JSON.stringify('1') },
  build: { outDir: 'dist-single', assetsInlineLimit: 100_000_000 },
});
