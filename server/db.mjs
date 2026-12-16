import { DatabaseSync } from 'node:sqlite'
import { chmodSync, mkdirSync, realpathSync, existsSync } from 'node:fs'
import { resolve, relative, isAbsolute, join, sep } from 'node:path'
import { fileURLToPath } from 'node:url'

export const test = process.env.CT_MODE === 'test'
const path = process.env.CT_DATA_DIR
if (!path || !isAbsolute(path)) {
  throw Error('CT_DATA_DIR doit désigner un dossier privé absolu hors du dépôt')
}
const root = realpathSync(fileURLToPath(new URL('../', import.meta.url)))
function outside(dir) {
  const rel = relative(root, dir)
  if (!isAbsolute(rel) && !rel.startsWith('..' + sep) && rel !== '..') {
    throw Error('Stockage interdit dans le dépôt')
  }
}
outside(resolve(path))
mkdirSync(path, { recursive: true, mode: 0o700 })
outside(realpathSync(path))
const portal = process.argv[1]?.endsWith('portal.mjs')
const file = join(
  path,
  portal
    ? test
      ? 'comptes-test.sqlite'
      : 'comptes.sqlite'
    : test
      ? 'simulation.sqlite'
      : 'campagne.sqlite',
)
if (existsSync(file)) outside(realpathSync(file))
export const db = new DatabaseSync(file)
if (process.platform !== 'win32') {
  try {
    chmodSync(file, 0o600)
  } catch {
    /* Permissions POSIX non applicables */
  }
}
db.exec(`
  PRAGMA foreign_keys=ON;
  PRAGMA secure_delete=ON;
  PRAGMA busy_timeout=5000;
  CREATE TABLE IF NOT EXISTS visitors(
    id TEXT PRIMARY KEY, source TEXT NOT NULL, answer TEXT NOT NULL, visited INTEGER NOT NULL
  ) STRICT;
  CREATE TABLE IF NOT EXISTS signups(
    visitor TEXT PRIMARY KEY REFERENCES visitors(id) ON DELETE CASCADE,
    email TEXT NOT NULL UNIQUE, method TEXT NOT NULL, time_spent TEXT NOT NULL,
    recontact INTEGER NOT NULL, registered INTEGER NOT NULL
  ) STRICT;
`)
