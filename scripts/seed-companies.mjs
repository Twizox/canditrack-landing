import { companies, offer } from './companies-sample.mjs'
import { vault } from '../server/vault.mjs'

// Import local uniquement, sur la base de simulation ou en mémoire pour les tests.
export async function seedCompanies(db, app, key, credentials) {
  const file = db.prepare('PRAGMA database_list').get().file
  if (file && (process.env.CT_MODE !== 'test' || !/(^|[\\/])comptes-test\.sqlite$/.test(file)))
    throw Error('Import limité à la base de test.')
  const { index } = vault(key)
  const admin = db.prepare("SELECT id,role,handle,created FROM members WHERE role='admin'").get()
  if (!admin) throw Error('Initialisez le compte admin local.')
  const counts = { companies: 0, listings: 0 }
  db.exec('BEGIN IMMEDIATE')
  try {
    for (const { name, company, jobs } of companies) {
      const password = credentials[name]
      if (typeof password !== 'string' || password.length < 32)
        throw Error('Accès de démonstration manquant.')
      const exists = db.prepare('SELECT id FROM members WHERE lookup=?').get(index('name:' + name))
      const { token } = await app.authenticate(exists ? 'login' : 'register', { name, password })
      const reference = 'Jeu de test local CandiTrack · Entreprise fictive · ' + name
      if (!exists) {
        const { user } = await app.perform('request', await app.member(token), { company, reference })
        await app.perform('decision', admin, { member: user.id, request: user.request.id, approve: true })
        counts.companies++
      }
      const member = await app.member(token)
      const { user, offers } = await app.state(member)
      if (
        user.role !== 'company' ||
        user.request?.status !== 'approved' ||
        user.request.company !== company ||
        user.request.reference !== reference
      )
        throw Error('Compte existant étranger au jeu de démonstration.')
      for (const tuple of jobs) {
        const listing = offer(tuple)
        if (offers.some((o) => o.position === listing.position)) continue
        await app.perform('publish', member, listing)
        counts.listings++
      }
      await app.logout(token)
    }
    db.exec('COMMIT')
    return counts
  } catch (error) {
    db.exec('ROLLBACK')
    throw error
  }
}
