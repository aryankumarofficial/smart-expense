import process from 'node:process'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'

// https://vite.dev/config/
export default defineConfig({
  server: {
    proxy: {
      '/api': process.env.SMARTEXPANSE_API_TARGET || 'http://127.0.0.1:3000',
    },
  },
  devtools: false,
  plugins: [react()],
})
