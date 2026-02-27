import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/randomuser-api': {
        target: 'https://randomuser.me',
        changeOrigin: true,
        rewrite: (path) => path.replace(/^\/randomuser-api/, '/api'),
      },
    },
  },
})
