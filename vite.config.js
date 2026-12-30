import { env } from 'node:process'
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [
    react(),
    tailwindcss(),
  ],
  define: {
    'import.meta.env.VITE_SITE_MODE': JSON.stringify(
      env.CF_PAGES === '1' || env.WORKERS_CI === '1' || env.SITE_MODE === 'ipod' ? 'ipod' : ''
    ),
  },
})
