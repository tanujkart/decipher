import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

export default defineConfig({
  plugins: [react()],
  server: {
    proxy: {
      '/submissions': 'http://localhost:8000',
      '/queue': 'http://localhost:8000',
      '/segments': 'http://localhost:8000',
      '/audit': 'http://localhost:8000',
      '/eval': 'http://localhost:8000',
      '/health': 'http://localhost:8000',
    }
  }
})
