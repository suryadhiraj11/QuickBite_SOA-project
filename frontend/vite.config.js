import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const proxy = { '/api': { target: env.QUICKBITE_GATEWAY_URL || 'http://localhost:8080', changeOrigin: true } }
  return { plugins: [react(), tailwind()], server: { proxy, strictPort: true }, preview: { proxy } }
})
