import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
// The production build is served at rudrajadon.in/interviewiq/
export default defineConfig(({ command }) => ({
  base: command === 'build' ? '/interviewiq/' : '/',
  plugins: [react()],
}))
