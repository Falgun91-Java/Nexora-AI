import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  server: {
    // Dev-only proxy: lets the frontend call same-origin "/api/v1/..." while
    // Vite forwards it to the real Spring Boot backend. This avoids CORS
    // entirely in development WITHOUT touching the backend's API contract.
    // In production, VITE_API_BASE_URL is used directly and the backend
    // must have CORS configured for the frontend's origin (see README).
    proxy: {
      '/api': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
      // OAuth2 is a full-page browser redirect, not a fetch/XHR call, so it
      // doesn't need CORS — but proxying it too means the "Continue with
      // Google" button works the same way in dev whether it points at this
      // origin or straight at VITE_API_BASE_URL.
      '/oauth2': {
        target: 'http://localhost:8080',
        changeOrigin: true,
      },
    },
  },
})
