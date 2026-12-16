import { build } from 'vite'
import { readFileSync, writeFileSync } from 'node:fs'

process.env.VITE_PORTAL = 'yes'
process.env.VITE_RELEASE = 'no'
process.env.VITE_WEB_SPLIT = 'yes'
process.env.VITE_LOCAL_TEST = 'no'
await build({ build: { outDir: 'dist-portal' } })
const file = 'dist-portal/index.html'
const page = readFileSync(file, 'utf8')
  .replace(/<script id="local-open">[\s\S]*?<\/script>/, '')
  .replace(/<div id="root">[\s\S]*?<\/div>/, '<div id="root">Chargement de CandiTrack…</div>')
writeFileSync(file, page)
