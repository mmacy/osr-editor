/// <reference types="vitest/config" />
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { fileURLToPath } from 'node:url'
import { defineConfig } from 'vite'

import { completeNoticesPlugin, NOTICES_FILE_NAME } from './notices.ts'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss(), completeNoticesPlugin()],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url)),
    },
  },
  build: {
    // The backend serves exactly what the wheel will someday ship.
    outDir: '../src/osreditor/static',
    emptyOutDir: true,
    // The bundle includes the npm dependencies' code, and their licenses
    // (MIT and others) require their notices to travel with it. Vite writes
    // every bundled package's name, version, and license text to this file
    // beside index.html, so the wheel ships it with the static tree.
    // completeNoticesPlugin fills in packages that include no LICENSE file.
    license: { fileName: NOTICES_FILE_NAME },
  },
  server: {
    proxy: {
      '/api': 'http://localhost:8630',
    },
  },
  test: {
    // Pure-logic tests run in node; component tests opt into jsdom with a
    // `// @vitest-environment jsdom` pragma.
    environment: 'node',
    setupFiles: ['./src/test/setup.ts'],
  },
})
