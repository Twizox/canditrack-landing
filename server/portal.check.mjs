import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { randomBytes, randomUUID } from 'node:crypto'
import { accounts } from './accounts.mjs'
import { createClient } from '@libsql/client'
import { adaptLibsql, portalDatabase } from './portal-db.mjs'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { pathToFileURL } from 'node:url'
import { execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import { vault } from './vault.mjs'
import { seedCompanies } from '../scripts/seed-companies.mjs'
import { companies, fictive } from '../scripts/companies-sample.mjs'

const secret = () => randomBytes(32).toString('hex')
test('Turso refuse le mode test et les configurations incomplètes', async () => {
  await assert.rejects(portalDatabase({ RENDER: 'true' }))
  await assert.rejects(portalDatabase({ CT_MODE: 'test', TURSO_DATABASE_URL: 'libsql://db.turso.io' }))
  await assert.rejects(portalDatabase({ TURSO_DATABASE_URL: 'libsql://example.org', TURSO_AUTH_TOKEN: secret() }))
})
test('libSQL conserve les comptes après fermeture et révoque les sessions', async () => {
  // Le pilote natif peut conserver le fichier ouvert sous Windows jusqu’à la fin du processus.
  if (!process.env.CT_LIBSQL_CHILD) {
    const dir = mkdtempSync(join(tmpdir(), 'ct-libsql-'))
    try {
      execFileSync(process.execPath, ['--test', '--test-name-pattern=libSQL', fileURLToPath(import.meta.url)], {
        env: { ...process.env, NODE_TEST_CONTEXT: undefined, CT_LIBSQL_CHILD: dir },
      })
    } finally {
      rmSync(dir, { recursive: true, force: true })
    }
    return
  }
  const url = pathToFileURL(join(process.env.CT_LIBSQL_CHILD, 'test.db')).href
  const connect = () => adaptLibsql(createClient({ url }))
  const key = secret()
  let db = connect()
  try {
    let app = await accounts(db, key)
    const password = secret()
    await app.provision(password)
    const session = await app.authenticate('login', { name: 'admin', password })
    const student = await app.authenticate('register', { name: 'test-user', password: secret() })
    await app.visit()
    db.close()
    db = connect()
    app = await accounts(db, key)
    const state = await app.state(await app.member(session.token))
    assert.equal(state.users.length, 2)
    assert.equal(state.traffic.at(-1).views, 1)
    assert.equal((await app.member(student.token)).role, 'student')
    await app.provision(secret(), true)
    assert.ok(!(await app.member(session.token)))
  } finally {
    db.close()
  }
})
const create = async () => {
  const db = new DatabaseSync(':memory:')
  return { db, app: await accounts(db, secret()) }
}
const fails = (status) => (error) => error.status === status
test('import fictif réversible sur erreur et sans doublons à la seconde exécution', async () => {
  const db = new DatabaseSync(':memory:')
  const key = secret()
  const app = await accounts(db, key)
  await app.provision(secret())
  const credentials = Object.fromEntries(companies.map(({ name }) => [name, secret()]))
  try {
    await assert.rejects(seedCompanies(db, app, key, { ...credentials, [companies[1].name]: null }))
    assert.equal(db.prepare('SELECT count(*) AS n FROM members').get().n, 1)
    assert.equal(db.prepare('SELECT count(*) AS n FROM listings').get().n, 0)
    assert.deepEqual(await seedCompanies(db, app, key, credentials), { companies: 4, listings: 8 })
    assert.deepEqual(await seedCompanies(db, app, key, credentials), { companies: 0, listings: 0 })
    assert.equal(db.prepare('SELECT count(*) AS n FROM sessions').get().n, 0)
    const { token } = await app.authenticate('register', {
      name: 'etudiant-catalogue',
      password: secret(),
    })
    const { offers } = await app.perform('catalog', await app.member(token), {})
    assert.equal(offers.length, 8)
    for (const { company, jobs } of companies) {
      const entries = offers.filter((o) => o.company === company)
      assert.equal(entries.length, 2)
      assert.ok(entries.every((o) => o.description.endsWith(fictive)))
      assert.deepEqual(entries.map((o) => o.position).sort(), jobs.map((j) => j[0]).sort())
    }
  } finally {
    db.close()
  }
})
test('chiffrement authentifié et séparation des champs', () => {
  const box = vault(secret())
  const value = secret()
  const sealed = box.seal('a', value)
  assert.ok(!sealed.includes(value))
  assert.equal(box.open('a', sealed), value)
  assert.throws(() => box.open('b', sealed))
  assert.throws(() => vault(secret()).open('a', sealed))
  assert.throws(() => vault(''))
})
test('compte créé étudiant, mot de passe non récupérable et session révocable', async () => {
  const { db, app } = await create()
  const password = secret()
  const name = 'etudiant-test'
  await assert.rejects(app.authenticate('register', { name, password, role: 'admin' }), fails(400))
  await assert.rejects(app.authenticate('register', { name: 'admin', password }), fails(409))
  const session = await app.authenticate('register', { name, password })
  const member = await app.member(session.token)
  assert.equal(member.role, 'student')
  assert.ok(!JSON.stringify(member).includes(password))
  assert.ok(!JSON.stringify(member).includes(name))
  assert.notEqual(db.prepare('SELECT token FROM sessions').get().token, session.token)
  await assert.rejects(app.authenticate('login', { name, password: secret() }), fails(401))
  const next = await app.authenticate('login', { name, password }, session.token)
  assert.ok(!await app.member(session.token))
  await app.logout(next.token)
  assert.ok(!await app.member(next.token))
  await assert.rejects(() => accounts(db, secret()))
  db.close()
})
test('demande, refus, approbation, diffusion et isolation des suivis et avis', async () => {
  const { db, app } = await create()
  const password = secret()
  await app.provision(password)
  const admin = (await app.authenticate('login', { name: 'admin', password })).token
  const register = async (name) =>
    (await app.authenticate('register', { name, password: secret() })).token
  const a = await register('societe'),
    b = await register('candidat')
  const call = async (token, action, body = {}) => await app.perform(action, await app.member(token), body)
  const read = async (token) => await app.state(await app.member(token))
  const listing = {
    position: 'Développement web',
    city: 'Rennes',
    duration: '12 mois',
    mode: 'Sur site',
    skills: 'CSS, JS',
    description: 'Concevoir un site avec une équipe produit.',
    company: 'usurpation',
  }
  for (const t of [admin, a, b]) await assert.rejects(() => call(t, 'publish', listing), fails(403))
  await assert.rejects(() => call(undefined, 'publish', listing), fails(401))
  const request = { company: 'Entreprise test', reference: 'Référence fictive' }
  const user = (await call(a, 'request', request)).user
  const decision = { member: user.id, request: user.request.id, approve: true }
  await assert.rejects(() => call(a, 'decision', decision), fails(403))
  await assert.rejects(() => call(a, 'publish', listing), fails(403))
  await call(admin, 'decision', { ...decision, approve: false })
  assert.equal((await read(a)).user.role, 'student')
  const retry = (await call(a, 'request', request)).user
  await assert.rejects(() => call(admin, 'decision', decision), fails(409))
  await call(admin, 'decision', { ...decision, request: retry.request.id })
  assert.equal((await read(a)).user.role, 'company')
  await call(a, 'publish', listing)
  const offer = (await read(b)).offers[0]
  assert.equal(offer.company, request.company)
  assert.equal((await read(b)).users, undefined)
  const job = {
    id: randomUUID(),
    date: '2026-12-16',
    stage: 0,
    meeting: '',
    notes: secret(),
    offer,
  }
  const update = { jobs: [job], tasks: [], revision: 0 }
  await assert.rejects(
    () => call(b, 'workspace', { ...update, jobs: [{ ...job, offer: { id: randomUUID() } }] }),
    fails(400),
  )
  await call(b, 'workspace', update)
  await assert.rejects(() => call(b, 'workspace', update), fails(409))
  assert.equal((await read(b)).workspace.jobs[0].notes, job.notes)
  assert.ok(!JSON.stringify((await read(admin))).includes(job.notes))
  const comment = secret()
  await call(b, 'review', { rating: 4, comment })
  await app.visit()
  await app.visit()
  assert.equal((await read(admin)).traffic.at(-1).views, 2)
  assert.equal((await read(admin)).reviews[0].comment, comment)
  assert.ok(!JSON.stringify((await read(a))).includes(comment))
  const stored = JSON.stringify(db.prepare('SELECT * FROM members').all())
  for (const text of [job.notes, comment, request.reference, password])
    assert.ok(!stored.includes(text))
  await call(b, 'withdraw-review')
  assert.equal((await read(admin)).reviews.length, 0)
  await app.provision(secret(), true)
  assert.ok(!await app.member(admin))
  db.close()
})
