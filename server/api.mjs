import { createServer } from 'node:http'
import { db, test } from './db.mjs'
import { vault } from './vault.mjs'
import { randomBytes } from 'node:crypto'
import c from '../src/validation.json' with { type: 'json' }
import p from '../src/protocol.json' with { type: 'json' }

if (!test) await import('./release.mjs')
const { index, seal } = vault(
  process.env.CT_MASTER_KEY ?? (test ? randomBytes(32).toString('hex') : undefined),
)
if (db.prepare("SELECT 1 FROM signups WHERE email NOT LIKE 'v1:%' LIMIT 1").get())
  throw Error('Ancienne base détectée. Migrer les inscriptions avant toute reprise.')
db.exec(
  'CREATE TABLE IF NOT EXISTS campaign_key (id INTEGER PRIMARY KEY, check_value TEXT NOT NULL) STRICT',
)
if (!test) {
  db.prepare('INSERT OR IGNORE INTO campaign_key VALUES(1,?)').run(index('verification'))
  if (
    db.prepare('SELECT check_value FROM campaign_key WHERE id=1').get().check_value !==
    index('verification')
  )
    throw Error('Clé de campagne invalide')
}
db.exec('CREATE UNIQUE INDEX IF NOT EXISTS email_index ON signups(substr(email,1,67))')
const origin = test ? 'http://127.0.0.1:5175' : process.env.CT_ORIGIN || 'https://vinc3e.github.io'
if (!test && (new URL(origin).protocol !== 'https:' || new URL(origin).origin !== origin)) {
  throw Error('CT_ORIGIN doit être une origine HTTPS sans chemin, par exemple https://exemple.fr')
}

const [qualification, method, time] = p.questions
const visit = db.prepare('INSERT OR IGNORE INTO visitors VALUES (?,?,?,?)')
const lookup = db.prepare('SELECT answer FROM visitors WHERE id=?')
const signup = db.prepare('INSERT OR IGNORE INTO signups VALUES (?,?,?,?,?,?)')
const validId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i

// Limiteur en mémoire défensif (complémentaire au reverse proxy HTTPS)
const RATE_WINDOW_MS = 60_000
const rawRateMax = process.env.CT_RATE_MAX
const RATE_MAX_REQ = rawRateMax === undefined ? 120 : Number(rawRateMax)
if (!Number.isInteger(RATE_MAX_REQ) || RATE_MAX_REQ < 1) {
  throw Error('CT_RATE_MAX doit être un entier positif')
}
// En-tête IP injecté par le reverse proxy local (ex. CT_TRUST_PROXY_HEADER=x-real-ip), désactivé par défaut
const proxyHeader = (process.env.CT_TRUST_PROXY_HEADER || '').trim().toLowerCase()
const buckets = new Map()
function rateLimited(key, now) {
  let entry = buckets.get(key)
  if (!entry || now >= entry.resetAt) {
    entry = { count: 0, resetAt: now + RATE_WINDOW_MS }
    buckets.set(key, entry)
  }
  entry.count += 1
  if (buckets.size > 5000) {
    for (const [k, v] of buckets) {
      if (now >= v.resetAt) buckets.delete(k)
    }
  }
  return entry.count > RATE_MAX_REQ
}

const startMs = Date.parse(c.start)
const endMs = Date.parse(c.end)

const server = createServer(async (req, res) => {
  res.setHeader('X-Content-Type-Options', 'nosniff')
  res.setHeader('Vary', 'Origin')

  function reply(status) {
    if (status === 204) {
      res.writeHead(204, { 'Cache-Control': 'no-store' })
      res.end()
      return
    }
    res.writeHead(status, { 'Content-Type': 'application/json', 'Cache-Control': 'no-store' })
    res.end(JSON.stringify({ ok: status === 200 }))
  }

  if (req.headers.origin !== origin) return reply(403)
  res.setHeader('Access-Control-Allow-Origin', origin)
  res.setHeader('Access-Control-Allow-Methods', 'POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type')
  if (req.method === 'OPTIONS') return reply(204)
  if (req.method !== 'POST' || !['/visit', '/signup'].includes(req.url)) return reply(405)
  if (req.headers['content-type'] !== 'application/json') return reply(415)

  const now = Date.now()
  if (
    !test &&
    !(Number.isFinite(startMs) && Number.isFinite(endMs) && now >= startMs && now < endMs)
  ) {
    return reply(410)
  }

  const forwarded = proxyHeader ? req.headers[proxyHeader] : undefined
  const clientKey =
    (typeof forwarded === 'string' && forwarded.split(',')[0].trim()) ||
    req.socket.remoteAddress ||
    'unknown'
  if (rateLimited(clientKey, now)) return reply(429)

  try {
    let size = 0
    const chunks = []
    for await (const chunk of req) {
      size += chunk.length
      if (size > 4096) return reply(413)
      chunks.push(chunk)
    }
    const data = JSON.parse(Buffer.concat(chunks).toString())
    const { id, answer, source, email, recontact } = data
    if (typeof id !== 'string' || !validId.test(id) || !qualification.answers.includes(answer)) {
      return reply(400)
    }
    if (req.url === '/visit') {
      if (!p.sources.includes(source)) return reply(400)
      visit.run(id, source, answer, now)
      // Première réponse et premier canal conservés pour toute la campagne.
      return reply(lookup.get(id)?.answer === answer ? 200 : 409)
    }
    if (
      lookup.get(id)?.answer !== answer ||
      !method.answers.includes(data.method) ||
      !time.answers.includes(data.time) ||
      typeof recontact !== 'boolean' ||
      typeof email !== 'string' ||
      email.length > 254 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)
    ) {
      return reply(400)
    }
    if (test && !email.endsWith('@example.invalid')) return reply(400)
    const normalized = email.trim().toLowerCase()
    const protectedEmail =
      'v1:' + index('email:' + normalized) + ':' + seal('email:' + id, normalized)
    signup.run(
      id,
      protectedEmail,
      seal('method:' + id, data.method),
      seal('time:' + id, data.time),
      Number(recontact),
      now,
    )
    // Même réponse en cas de doublon pour préserver la confidentialité des adresses.
    reply(200)
  } catch (error) {
    reply(error instanceof SyntaxError || error instanceof TypeError ? 400 : 500)
  }
})

server.requestTimeout = 15000
server.headersTimeout = 10000
server.keepAliveTimeout = 5000
server.listen(Number(process.env.PORT ?? 8787), '127.0.0.1', () =>
  console.log('Collecte locale', server.address().port, test ? 'simulation' : 'campagne'),
)
export default server
