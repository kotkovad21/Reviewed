import react from '@vitejs/plugin-react'
import process from 'node:process'
import { defineConfig } from 'vite'

// Adresa backendu (Spring Boot). Výchozí je localhost:8080, jinou lze zadat proměnnou BACKEND_URL.
const backend = process.env.BACKEND_URL ?? 'http://localhost:8080'

export default defineConfig({
  plugins: [react()],
  // stejné přesměrování pro vývojový server (npm run dev) i pro náhled sestavení (npm run preview)
  server: {
    proxy: { '/api': backend, '/image': backend },
  },
  preview: {
    proxy: { '/api': backend, '/image': backend },
  },
  test: {
    environment: 'jsdom',
    globals: true,
    setupFiles: './src/setupTests.js',
  },
})
