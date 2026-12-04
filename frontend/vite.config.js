import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), tailwindcss()],
  // Relative asset paths, so the same build works at a domain root or under a
  // sub-path such as GitHub Pages (username.github.io/trade-journal/).
  base: './',
  // host: true also serves the app on your Wi-Fi, so you can open it on your phone.
  server: { host: true, port: 5173 },
  preview: { host: true, port: 4173 },
  test: { environment: 'node' },
})
