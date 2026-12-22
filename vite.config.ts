import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig } from 'vite'
import { offline } from './offlinePlugin.ts'

export default defineConfig({
  plugins: [react(), tailwindcss(), offline()],
})