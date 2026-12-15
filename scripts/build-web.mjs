import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { dirname, join } from 'node:path'

const root = dirname(dirname(fileURLToPath(import.meta.url)))
const env = { ...process.env, VITE_WEB_SPLIT: 'yes' }

execFileSync(process.execPath, [join(root, 'node_modules/vite/bin/vite.js'), 'build'], {
  cwd: root,
  env,
  stdio: 'inherit',
})
execFileSync(process.execPath, [join(root, 'scripts/prerender-web.mjs')], {
  cwd: root,
  env,
  stdio: 'inherit',
})
