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
    //
    // IMPORTANT: this key must be "/api/v1", not the shorter "/api". Vite's
    // proxy match is a plain string-prefix check (`path.startsWith(key)`),
    // not a path-segment match — with a "/api" key, a hard page load or
    // refresh on the SPA route "/api-review" (React Router, client-side)
    // ALSO starts with "/api" and gets hijacked by this proxy and sent to
    // the backend, which has no GET mapping for it, producing Spring's own
    // Whitelabel error page instead of the app. Every real API call this
    // app makes already goes through the "/api/v1" prefix (see
    // api/httpClient.js's API_PREFIX), so scoping the proxy to exactly
    // that prefix fixes the collision without affecting any real request.
    proxy: {
      '/api/v1': {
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
