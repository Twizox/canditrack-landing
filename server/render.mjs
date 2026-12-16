import { createServer } from 'node:http'
import { portalDatabase } from './portal-db.mjs'
import { vault } from './vault.mjs'

const env = process.env
if (env.RENDER !== 'true' || env.CT_MODE) throw Error('Configuration Render attendue.')
if (/^[A-Za-z0-9+/]{43}=$/.test(env.CT_MASTER_KEY ?? ''))
  env.CT_MASTER_KEY = Buffer.from(env.CT_MASTER_KEY, 'base64').toString('hex')
if (env.CT_PORTAL_APPROVED === 'yes') {
  env.CT_ORIGIN ||= env.RENDER_EXTERNAL_URL
  await import('./portal.mjs')
} else {
  // Aucun compte, formulaire, fichier ni suivi avant validation.
  vault(env.CT_MASTER_KEY)
  const db = await portalDatabase()
  try {
    await db.prepare('SELECT 1').get()
  } catch {
    throw Error('Connexion à la base indisponible.')
  } finally {
    db.close()
  }
  createServer((req, res) => {
    const health = req.method === 'GET' && req.url === '/healthz'
    res.writeHead(health ? 200 : 503, {
      'Content-Type': 'text/plain; charset=utf-8',
      'Cache-Control': 'no-store',
      'X-Robots-Tag': 'noindex',
    })
    res.end(health ? 'OK' : 'Portail fermé.')
  }).listen(Number(env.PORT), '0.0.0.0')
}
