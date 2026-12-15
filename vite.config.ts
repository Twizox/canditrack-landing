import { readFileSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { deflateRawSync } from 'node:zlib'
import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwind from '@tailwindcss/vite'

const fromRoot = (rel: string) => fileURLToPath(new URL(rel, import.meta.url))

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
      return (
        'export default ' +
        JSON.stringify(deflateRawSync(readFileSync(file), { level: 9 }).toString('base64'))
      )
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), 'VITE_')
  const release = env.VITE_RELEASE === 'yes'
  const webSplit = env.VITE_WEB_SPLIT === 'yes'
  const empty = fromRoot('./src/empty.ts')

  const aliases = [
    // Neutralise les modules optionnels inutilisés de jsPDF (html2canvas, canvg, dompurify ≈ 383 Ko économisés)
    { find: 'html2canvas', replacement: empty },
    { find: 'canvg', replacement: empty },
    { find: 'dompurify', replacement: empty },
  ]

  if (release) {
    // La page de campagne n’affiche jamais l’espace candidat : on l’exclut du build public.
    aliases.push({
      find: /^\.\/Workspace$/,
      replacement: fromRoot('./src/WorkspaceOff.tsx'),
    })
  }

  return {
    base: '/canditrack-landing/',
    plugins: [deflate(), react(), tailwind()],
    resolve: { alias: aliases },
    build: {
      rollupOptions: {
        output: webSplit
          ? {
              manualChunks(id) {
                if (id.includes('node_modules/react')) return 'vendor-react'
                if (id.includes('node_modules/jspdf')) return 'vendor-jspdf'
                if (id.includes('pdfjs-dist')) return 'vendor-pdfjs'
              },
            }
          : {
              inlineDynamicImports: true,
            },
      },
    },
    server: { host: '127.0.0.1' },
    preview: { host: '127.0.0.1' },
  }
})
