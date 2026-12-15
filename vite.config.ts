import { fileURLToPath } from 'node:url'
import { defineConfig, loadEnv } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

export default defineConfig(({ mode }) => {
  const release = loadEnv(mode, process.cwd(), 'VITE_').VITE_RELEASE === 'yes'
  return {
    base: '/canditrack-landing/',
    plugins: [react(), tailwind()],
    // La page de campagne n’affiche jamais l’espace candidat : on l’exclut du build public.
    resolve: release ? { alias: [{ find: /^\.\/Workspace$/, replacement: fileURLToPath(new URL('./src/WorkspaceOff.tsx', import.meta.url)) }] } : undefined,
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
  }
})
