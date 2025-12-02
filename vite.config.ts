import { fileURLToPath, URL } from 'node:url'

import { defineConfig } from 'vite'
import vue from '@vitejs/plugin-vue'
import dotenv from 'dotenv'
import path from 'path'

const env = dotenv.config({ path: path.resolve(__dirname, '.') }).parsed;

export default defineConfig({
  plugins: [
    vue(),
  ],
  resolve: {
    alias: {
      '@': fileURLToPath(new URL('./src', import.meta.url))
    },
  },
  server: {
    port: 5173,
    open:true,
    proxy: {
      '/api/v1': {
        target: 'http://localhost:8000',  // /api/v1 前缀的路径都会路由到8000，解决跨域问题
        changeOrigin: true,
      }
    }
  }
})
