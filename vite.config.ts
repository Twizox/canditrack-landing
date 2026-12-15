import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { deflateRawSync } from 'node:zlib'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

// `import data from 'fichier?deflate'` donne le fichier compressé (DEFLATE brut) en base64.
// La démo autonome tient en un seul fichier HTML : c’est ainsi qu’elle embarque PDF.js sans 1,2 Mo de texte en plus.
function deflate(): Plugin {
  const prefix = '\0deflate:'
  return {
    name: 'canditrack-deflate',
    enforce: 'pre',
    async resolveId(id, importer) {
      if (!id.endsWith('?deflate')) return
      const file = await this.resolve(id.slice(0, -'?deflate'.length), importer, { skipSelf: true })
      // Suffixe neutre : sans lui, un fichier .json serait relu comme du JSON par Vite.
      return file && prefix + file.id + '.deflate.js'
    },
    load(id) {
      if (!id.startsWith(prefix)) return
      const file = id.slice(prefix.length, -'.deflate.js'.length)
      this.addWatchFile(file)
      return 'export default ' + JSON.stringify(deflateRawSync(readFileSync(file), { level: 9 }).toString('base64'))
    },
  }
}

export default defineConfig(({ mode }) => {
  const release = loadEnv(mode, process.cwd(), 'VITE_').VITE_RELEASE === 'yes'
  return {
    base: '/canditrack-landing/',
    plugins: [deflate(), react(), tailwind()],
    // La page de campagne n’affiche jamais l’espace candidat : on l’exclut du build public.
    resolve: release ? { alias: [{ find: /^\.\/Workspace$/, replacement: fileURLToPath(new URL('./src/WorkspaceOff.tsx', import.meta.url)) }] } : undefined,
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
  }
})
