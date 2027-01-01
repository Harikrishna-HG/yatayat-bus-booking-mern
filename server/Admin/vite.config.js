import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vitejs.dev/config/
export default defineConfig({
  plugins: [react()],
  // Fixed port: the API only accepts requests from the origins it knows.
  server: { port: 5174, strictPort: true },
})
