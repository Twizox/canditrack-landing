import { createServer } from 'node:http'
import { readFileSync, existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { join, extname } from 'node:path'
import { accounts, Failure } from './accounts.mjs'
import { portalDatabase } from './portal-db.mjs'
const test = process.env.CT_MODE === 'test'
import validation from '../src/validation.json' with { type: 'json' }

const local = test
const port = Number(process.env.PORT ?? 8790)
const origin = local ? 'http://127.0.0.1:' + port : process.env.CT_ORIGIN
if (!local) {
  if (!origin || !origin.startsWith('https://') || new URL(origin).origin !== origin)
    throw Error('Définir CT_ORIGIN en HTTPS.')
  if (
    !validation.privacyApproved ||
    !validation.signedOn ||
    !validation.verbatimApproved ||
    !process.env.CT_PRIVACY_NOTICE?.trim() ||
    process.env.CT_PORTAL_APPROVED !== 'yes'
  )
    throw Error('Accès public fermé. Valider le protocole et la notice dédiée aux comptes.')
  await import('./release.mjs')
}
const db = await portalDatabase()
const app = await accounts(db, process.env.CT_MASTER_KEY)
const demoKey = local && process.argv.includes('--seed-demo') ? process.env.CT_MASTER_KEY : null
delete process.env.CT_MASTER_KEY
const cookie = local ? 'ct_local_' + port : '__Host-ct'
const base = '/canditrack-landing/'
const dist = fileURLToPath(new URL('../dist-portal/', import.meta.url))
const types = {
  '.html': 'text/html; charset=utf-8',
  '.png': 'image/png',
  '.svg': 'image/svg+xml',
  '.woff2': 'font/woff2',
  '.css': 'text/css',
  '.js': 'text/javascript',
}
const limits = new Map()
function limited(key, max, interval) {
  const now = Date.now()
  let entry = limits.get(key)
  if (!entry || entry.end <= now) {
    if (limits.size >= 10000) return true
    entry = { count: 0, end: now + interval }
    limits.set(key, entry)
  }
  return ++entry.count > max
}
const cleanup = setInterval(() => {
  for (const [key, value] of limits) if (value.end < Date.now()) limits.delete(key)
  app.clean().catch(() => console.error('Nettoyage différé'))
}, 60000)
cleanup.unref()

async function start() {
  if (!await app.ready()) throw Error('Initialiser le compte admin avant le démarrage.')
  if (!existsSync(join(dist, 'index.html'))) throw Error('Exécuter npm run build:portal')
  const server = createServer(async (req, res) => {
    res.setHeader('X-Frame-Options', 'DENY')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.setHeader('Referrer-Policy', 'no-referrer')
    res.setHeader('Cache-Control', 'no-store')
    res.setHeader('Cross-Origin-Resource-Policy', 'same-origin')
    res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=()')
    res.setHeader(
      'Content-Security-Policy',
      "default-src 'none'; script-src 'self'; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' blob: data:; connect-src 'self'; frame-ancestors 'none'; object-src 'none'; form-action 'none'; base-uri 'none'",
    )
    if (!local) res.setHeader('Strict-Transport-Security', 'max-age=31536000')
    const reply = (status, value) => {
      res.writeHead(status, { 'Content-Type': 'application/json; charset=utf-8' })
      res.end(JSON.stringify(value))
    }
    const setSession = (value, seconds) =>
      res.setHeader(
        'Set-Cookie',
        cookie +
          '=' +
          value +
          '; Path=/; HttpOnly; SameSite=Strict; Max-Age=' +
          seconds +
          (local ? '' : '; Secure'),
      )
    try {
      if (req.headers.host !== new URL(origin).host) return reply(403, {})
      const path = req.url.split('?')[0]
      if (path === '/healthz' && req.method === 'GET') return reply(200, { ok: true })
      if (req.method === 'GET') {
        if (path === '/') {
          res.writeHead(302, { Location: base })
          return res.end()
        }
        if (!path.startsWith(base)) return reply(404, {})
        const file = path.slice(base.length) || 'index.html'
        if (
          !/^(?:index\.html|[a-zA-Z0-9_-]+\.png|assets\/[\w.-]+\.(?:js|css|svg|woff2|png))$/.test(
            file,
          )
        )
          return reply(404, {})
        if (!existsSync(join(dist, file))) return reply(404, {})
        const body = readFileSync(join(dist, file))
        res.writeHead(200, { 'Content-Type': types[extname(file)] })
        return res.end(body)
      }
      if (req.method !== 'POST' || !/^\/api\/[a-z-]+$/.test(req.url)) return reply(405, {})
      if (
        req.headers.origin !== origin ||
        req.headers['content-type'] !== 'application/json' ||
        req.headers['x-ct-request'] !== '1'
      )
        return reply(403, {})
      // Sur Render, appliquer un quota partagé si le proxy n'est pas vérifié.
      const ip = local ? req.socket.remoteAddress : process.env.RENDER === 'true' ? 'shared' : req.headers['x-real-ip']
      if (!ip || typeof ip !== 'string' || ip.includes(',')) return reply(403, {})
      if (limited(ip, 180, 60000))
        return reply(429, { error: 'Trop de requêtes. Patientez une minute.' })
      const action = path.slice(5)
      const token = req.headers.cookie
        ?.split(';')
        .map((x) => x.trim())
        .find((x) => x.startsWith(cookie + '='))
        ?.slice(cookie.length + 1)
      const cap =
        action === 'workspace' && (await app.member(token))?.role === 'student' ? 1024 * 1024 : 24000
      let length = 0
      const chunks = []
      for await (const part of req) {
        length += part.length
        if (length > cap) return reply(413, { error: 'Données trop volumineuses.' })
        chunks.push(part)
      }
      let data
      try {
        data = JSON.parse(Buffer.concat(chunks).toString())
      } catch {
        return reply(400, {})
      }
      if (!data || typeof data !== 'object' || Array.isArray(data)) return reply(400, {})
      // Une session a pu être révoquée pendant la réception du corps de la requête.
      const user = await app.member(token)
      if (action === 'register' || action === 'login') {
        if (limited('auth:' + ip, 15, 600000))
          return reply(429, { error: 'Trop de tentatives. Réessayez dans dix minutes.' })
        const session = await app.authenticate(action, data, token)
        setSession(session.token, session.seconds)
        return reply(200, await app.state(await app.member(session.token)))
      }
      if (action === 'logout') {
        await app.logout(token)
        setSession('', 0)
        return reply(200, { user: null })
      }
      if (action === 'session')
        return reply(200, { user: user ? { id: user.id, role: user.role } : null })
      if (action === 'open' || action === 'state') {
        if (action === 'open') await app.visit()
        return reply(200, {
          ...await app.state(user),
          local,
          notice: local
            ? 'Essai local réservé aux données fictives.'
            : process.env.CT_PRIVACY_NOTICE,
        })
      }
      return reply(200, await app.perform(action, user, data))
    } catch (error) {
      if (error instanceof Failure) return reply(error.status, { error: error.message })
      reply(500, { error: 'Opération impossible. Réessayez plus tard.' })
    }
  })
  server.requestTimeout = 15000
  server.headersTimeout = 10000
  server.listen(port, !local && process.env.RENDER === 'true' ? '0.0.0.0' : '127.0.0.1', () => console.log('CandiTrack', origin + base))
}
if (process.argv.includes('--seed-demo')) {
  if (!demoKey) throw Error('Import interdit hors du mode test.')
  const { seedCompanies } = await import('../scripts/seed-companies.mjs')
  let input = ''
  for await (const part of process.stdin) input += part
  try {
    const result = await seedCompanies(db, app, demoKey, JSON.parse(input))
    console.log('Ajouts dans la démo locale', result)
  } catch {
    console.error('Import annulé. Vérifiez le compte admin et les accès de démonstration locaux.')
    process.exitCode = 1
  } finally {
    db.close()
  }
} else if (process.argv.includes('--init') || process.argv.includes('--reset-admin')) {
  let input = ''
  for await (const part of process.stdin) input += part
  await app.provision(input.replace(/\r?\n$/, ''), process.argv.includes('--reset-admin'))
  db.close()
} else if (process.argv.includes('--local-start') && local) {
  if (!await app.ready()) {
    const { randomBytes } = await import('node:crypto')
    await app.provision(randomBytes(32).toString('base64url'))
  }
  await start()
} else {
  if (!local && process.env.CT_INITIAL_ADMIN && !(await app.ready()))
    await app.provision(process.env.CT_INITIAL_ADMIN)
  delete process.env.CT_INITIAL_ADMIN
  await start()
}
