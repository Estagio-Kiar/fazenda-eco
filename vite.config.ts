/// <reference types="vitest/config" />
import path from 'node:path'
import tailwindcss from '@tailwindcss/vite'
import react from '@vitejs/plugin-react'
import { defineConfig, loadEnv } from 'vite'

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  // Para onde o "/api" é encaminhado em desenvolvimento (por omissão, a API publicada no Render).
  const alvo = env.API_PROXY_TARGET || 'https://fazenda-eco-server.onrender.com'

  return {
    plugins: [react(), tailwindcss()],
    resolve: {
      alias: { '@': path.resolve(import.meta.dirname, './src') },
    },
    server: {
      proxy: {
        // O navegador fala só com o Vite (mesmo domínio), por isso o cookie de sessão "sid" funciona
        // sem CORS. Em produção, o render.yaml faz o mesmo encaminhamento.
        '/api': {
          target: alvo,
          changeOrigin: true,
          secure: true,
          rewrite: (p) => p.replace(/^\/api/, ''),
          cookieDomainRewrite: '',
        },
      },
    },
    test: {
      globals: true,
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      css: false,
    },
  }
})
