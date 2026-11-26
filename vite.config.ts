import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
// @ts-ignore Vite runs this Node configuration file; the browser app has no Node typings.
import fs from 'node:fs'

const runtimeEnv = (globalThis as any).process?.env ?? {}
const useHttps = runtimeEnv.SAATHI_HTTPS === '1'
const certDirectory = './certs'

if (useHttps && (!fs.existsSync(`${certDirectory}/server.key`) || !fs.existsSync(`${certDirectory}/server.crt`))) {
  throw new Error('Trusted HTTPS certificate missing. Start with npm run dev:https.')
}

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      '@': '/src',
    },
  },
  server: {
    host: '0.0.0.0',
    https: useHttps ? {
      key: fs.readFileSync(`${certDirectory}/server.key`),
      // Send the issuing local CA with the leaf certificate. This lets LAN
      // browsers build the complete chain after the Root CA is trusted.
      cert: fs.readFileSync(`${certDirectory}/fullchain.pem`),
    } : undefined,
    port: Number(runtimeEnv.SAATHI_PORT || 5175),
    strictPort: true,
    proxy: {
      '/api': {
        target: 'http://localhost:8000',
        changeOrigin: true,
        secure: false,
      },
    },
  },
})
