import { randomBytes, randomUUID } from 'node:crypto'
import { vault, makeHash, matches, validPassword } from './vault.mjs'

export class Failure extends Error {
  constructor(status, message) {
    super(message)
    this.status = status
  }
}
function requireValue(ok, message = 'Vérifiez les champs du formulaire.', status = 400) {
  if (!ok) throw new Failure(status, message)
}
function field(value, max, min = 1) {
  requireValue(typeof value === 'string' && value.trim().length >= min && value.length <= max)
  return value.trim()
}
const day = 86400000
const calendar = (date) => new Date(date).toISOString().slice(0, 10)
const uuid = (value) => typeof value === 'string' && /^[a-f0-9-]{36}$/.test(value)
const date = (value) =>
  typeof value === 'string' &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  Number.isFinite(Date.parse(value))
export async function accounts(db, secret) {
  const { index, seal, open } = vault(secret)
  await db.exec(`
    CREATE TABLE IF NOT EXISTS portal_key (id INTEGER PRIMARY KEY CHECK(id=1), check_value TEXT NOT NULL) STRICT;
    CREATE TABLE IF NOT EXISTS members (
      id TEXT PRIMARY KEY, lookup TEXT NOT NULL UNIQUE, handle TEXT NOT NULL, digest TEXT NOT NULL,
      role TEXT NOT NULL DEFAULT 'student' CHECK(role IN ('student','company','admin')),
      created INTEGER NOT NULL, request TEXT, status TEXT CHECK(status IN ('pending','approved','rejected')),
      requested INTEGER, review TEXT, reviewed INTEGER, workspace TEXT, revision INTEGER NOT NULL DEFAULT 0
    ) STRICT;
    CREATE UNIQUE INDEX IF NOT EXISTS single_admin ON members(role) WHERE role='admin';
    CREATE TABLE IF NOT EXISTS sessions (
      token TEXT PRIMARY KEY, member TEXT NOT NULL REFERENCES members(id) ON DELETE CASCADE,
      expires INTEGER NOT NULL
    ) STRICT;
    CREATE TABLE IF NOT EXISTS listings (
      id TEXT PRIMARY KEY, owner TEXT NOT NULL REFERENCES members(id), payload TEXT NOT NULL, created INTEGER NOT NULL
    ) STRICT;
    CREATE TRIGGER IF NOT EXISTS revoke_on_reset AFTER UPDATE OF digest ON members
    BEGIN DELETE FROM sessions WHERE member=NEW.id; END;
    CREATE TABLE IF NOT EXISTS traffic (day TEXT PRIMARY KEY, views INTEGER NOT NULL) STRICT;
  `)
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const get = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  await run('INSERT OR IGNORE INTO portal_key VALUES (1,?)', index('verification'))
  if ((await get('SELECT check_value FROM portal_key')).check_value !== index('verification'))
    throw Error('Clé différente de celle de la base')
  const byName = (name) => get('SELECT * FROM members WHERE lookup=?', index('name:' + name))
  const byId = (id) => get('SELECT * FROM members WHERE id=?', id)
  const profile = (m) => ({
    id: m.id,
    name: open('name:' + m.id, m.handle),
    role: m.role,
    created: m.created,
    request: m.request
      ? { ...open('request:' + m.id, m.request), status: m.status, submitted: m.requested }
      : null,
  })
  async function provision(password, reset = false) {
    requireValue(validPassword(password), 'Mot de passe attendu de 15 à 128 caractères.')
    const digest = await makeHash(password)
    const previous = await byName('admin')
    if (previous) {
      requireValue(reset && previous.role === 'admin', 'Administrateur déjà initialisé.', 409)
      await run('UPDATE members SET digest=? WHERE id=?', digest, previous.id)
    } else {
      const id = randomUUID()
      await run(
        "INSERT INTO members(id,lookup,handle,digest,role,created) VALUES(?,?,?,?,'admin',?)",
        id,
        index('name:admin'),
        seal('name:' + id, 'admin'),
        digest,
        Date.now(),
      )
    }
  }
  async function clean() {
    const now = Date.now()
    await run('DELETE FROM sessions WHERE expires<=?', now)
    await run('DELETE FROM traffic WHERE day<?', calendar(now - 89 * day))
    await run('UPDATE members SET review=NULL, reviewed=NULL WHERE reviewed<?', now - 90 * day)
  }
  await clean()
  function member(token) {
    return (
      token &&
      get(
        'SELECT m.* FROM sessions s JOIN members m ON m.id=s.member WHERE s.token=? AND s.expires>?',
        index('session:' + token),
        Date.now(),
      )
    )
  }
  async function logout(token) {
    await run('DELETE FROM sessions WHERE token=?', index('session:' + token))
  }
  let active = 0
  async function authenticate(action, data, token) {
    requireValue(active < 2, 'Service occupé. Réessayez dans quelques secondes.', 429)
    const name = field(data.name, 32, 3).toLowerCase()
    requireValue(
      /^[a-z0-9][a-z0-9_.-]{2,31}$/.test(name),
      'Choisissez un identifiant sans espace ni accent.',
    )
    requireValue(
      validPassword(data.password),
      'Utilisez de 15 à 128 caractères pour le mot de passe.',
    )
    active++
    try {
      const existing = await byName(name)
      let id
      if (action === 'register') {
        requireValue(Object.keys(data).every((k) => ['name', 'password'].includes(k)))
        requireValue(name !== 'admin' && !existing, 'Identifiant indisponible.', 409)
        id = randomUUID()
        const digest = await makeHash(data.password)
        const result = await run(
          'INSERT OR IGNORE INTO members(id,lookup,handle,digest,created) VALUES(?,?,?,?,?)',
          id,
          index('name:' + name),
          seal('name:' + id, name),
          digest,
          Date.now(),
        )
        requireValue(result.changes, 'Identifiant indisponible.', 409)
      } else {
        const ok = await matches(data.password, existing?.digest)
        requireValue(
          ok && (await byId(existing.id))?.digest === existing.digest,
          'Identifiant ou mot de passe incorrect.',
          401,
        )
        id = existing.id
      }
      if (token) await logout(token)
      const fresh = randomBytes(32).toString('base64url')
      const seconds = (await byId(id)).role === 'admin' ? 1800 : 28800
      const created = await run(
        'INSERT INTO sessions SELECT ?,id,? FROM members WHERE id=? AND (? IS NULL OR digest=?)',
        index('session:' + fresh),
        Date.now() + seconds * 1000,
        id,
        existing?.digest ?? null,
        existing?.digest ?? null,
      )
      requireValue(created.changes, 'Connexion à renouveler.', 401)
      return { token: fresh, seconds }
    } finally {
      active--
    }
  }
  const offer = (row) => open('listing:' + row.id, row.payload)
  async function state(m) {
    if (!m) return { user: null }
    const user = profile(m)
    if (user.role === 'admin') {
      const users = (await all(
        'SELECT id,handle,role,created,request,status,requested FROM members ORDER BY created DESC',
      )).map(profile)
      const reviews = (await all(
        'SELECT id,review,reviewed FROM members WHERE review IS NOT NULL ORDER BY reviewed DESC',
      )).map((row) => ({ ...open('review:' + row.id, row.review), date: row.reviewed }))
      const views = new Map((await all('SELECT day,views FROM traffic ORDER BY day DESC LIMIT 30')).map(row => [row.day, row.views]))
      const traffic = Array.from({ length: 30 }, (_, i) => {
        const d = calendar(Date.now() - (29 - i) * day)
        return { day: d, views: views.get(d) ?? 0 }
      })
      return {
        user,
        users,
        reviews,
        traffic,
        offerCount: (await get('SELECT COUNT(*) AS n FROM listings')).n,
      }
    }
    const offers = (
      m.role === 'company'
        ? await all('SELECT * FROM listings WHERE owner=? ORDER BY created DESC', m.id)
        : await all('SELECT * FROM listings ORDER BY created DESC')
    ).map(offer)
    return {
      user,
      offers,
      review: m.review ? open('review:' + m.id, m.review) : null,
      revision: m.revision,
      workspace: m.workspace ? open('workspace:' + m.id, m.workspace) : { jobs: [], tasks: [] },
    }
  }
  async function saveWorkspace(m, data) {
    const { jobs, tasks, revision } = data
    requireValue(
      Array.isArray(jobs) &&
        jobs.length <= 300 &&
        Array.isArray(tasks) &&
        tasks.length <= 1000 &&
        Number.isInteger(revision),
    )
    const ids = new Set(),
      offerIds = new Set(),
      taskIds = new Set()
    const listings = new Map((await all('SELECT id,payload FROM listings')).map(row => [row.id, row]))
    const cleanJobs = jobs.map((j) => {
      requireValue(uuid(j?.id) && !ids.has(j.id) && uuid(j.offer?.id) && !offerIds.has(j.offer.id))
      const row = listings.get(j.offer.id)
      requireValue(row, 'Offre inconnue.')
      const source = offer(row)
      requireValue(date(j.date) && Number.isInteger(j.stage) && j.stage >= 0 && j.stage <= 5)
      requireValue(
        j.meeting === '' ||
          (typeof j.meeting === 'string' &&
            /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}$/.test(j.meeting) &&
            Number.isFinite(Date.parse(j.meeting))),
      )
      ids.add(j.id)
      offerIds.add(source.id)
      return {
        id: j.id,
        company: source.company,
        city: source.city,
        position: source.position,
        offer: source,
        date: j.date,
        meeting: j.meeting,
        stage: j.stage,
        notes: field(j.notes, 5000, 0),
      }
    })
    const cleanTasks = tasks.map((t) => {
      requireValue(
        uuid(t?.id) &&
          !taskIds.has(t.id) &&
          ids.has(t.job) &&
          date(t.due) &&
          typeof t.done === 'boolean',
      )
      taskIds.add(t.id)
      return { id: t.id, title: field(t.title, 200), job: t.job, due: t.due, done: t.done }
    })
    const changed = await run(
      'UPDATE members SET workspace=?,revision=revision+1 WHERE id=? AND revision=?',
      seal('workspace:' + m.id, { jobs: cleanJobs, tasks: cleanTasks }),
      m.id,
      revision,
    )
    requireValue(changed.changes, 'Le suivi a changé dans un autre onglet. Rechargez la page.', 409)
    return { revision: revision + 1 }
  }
  async function perform(action, m, data) {
    requireValue(m, 'Connectez-vous pour continuer.', 401)
    const allow = (...permitted) => requireValue(permitted.includes(m.role), 'Accès refusé.', 403)
    switch (action) {
      case 'catalog':
        allow('student')
        return { offers: (await all('SELECT * FROM listings ORDER BY created DESC')).map(offer) }
      case 'request': {
        allow('student')
        requireValue(m.status !== 'pending', 'Votre demande est déjà en attente.', 409)
        const request = {
          company: field(data.company, 100, 2),
          reference: field(data.reference, 220, 4),
          id: randomUUID(),
        }
        const submitted = await run(
          "UPDATE members SET request=?,status='pending',requested=? WHERE id=? AND role='student' AND status IS NOT 'pending'",
          seal('request:' + m.id, request),
          Date.now(),
          m.id,
        )
        requireValue(submitted.changes, 'Demande déjà traitée.', 409)
        break
      }
      case 'decision': {
        allow('admin')
        requireValue(uuid(data.member) && uuid(data.request) && typeof data.approve === 'boolean')
        const target = await byId(data.member)
        requireValue(
          target?.status === 'pending' &&
            target.role === 'student' &&
            profile(target).request.id === data.request,
          'Demande déjà traitée ou expirée.',
          409,
        )
        const decided = await run(
          "UPDATE members SET role=?,status=? WHERE id=? AND status='pending' AND request=? AND role='student'",
          data.approve ? 'company' : 'student',
          data.approve ? 'approved' : 'rejected',
          target.id,
          target.request,
        )
        requireValue(decided.changes, 'Demande déjà traitée.', 409)
        break
      }
      case 'publish': {
        allow('company')
        requireValue(
          m.status === 'approved' && ['Hybride', 'Sur site', 'Télétravail'].includes(data.mode),
        )
        const id = randomUUID()
        const skills = [
          ...new Set(
            field(data.skills, 450)
              .split(',')
              .map((s) => s.trim())
              .filter(Boolean),
          ),
        ]
        requireValue(
          skills.length > 0 && skills.length <= 20 && skills.every((s) => s.length <= 60),
        )
        const listing = {
          id,
          company: profile(m).request.company,
          position: field(data.position, 100, 3),
          city: field(data.city, 90),
          duration: field(data.duration, 40),
          mode: data.mode,
          description: field(data.description, 4000, 20),
          skills,
        }
        await run(
          'INSERT INTO listings VALUES (?,?,?,?)',
          id,
          m.id,
          seal('listing:' + id, listing),
          Date.now(),
        )
        break
      }
      case 'review': {
        allow('student', 'company')
        requireValue(Number.isInteger(data.rating) && data.rating >= 1 && data.rating <= 5)
        await run(
          'UPDATE members SET review=?,reviewed=? WHERE id=?',
          seal('review:' + m.id, { rating: data.rating, comment: field(data.comment, 1000, 0) }),
          Date.now(),
          m.id,
        )
        break
      }
      case 'withdraw-review':
        allow('student', 'company')
        await run('UPDATE members SET review=NULL,reviewed=NULL WHERE id=?', m.id)
        break
      case 'workspace':
        allow('student')
        return saveWorkspace(m, data)
      default:
        throw new Failure(404, 'Action inconnue.')
    }
    return state(await byId(m.id))
  }
  async function visit() {
    await run(
      'INSERT INTO traffic VALUES(?,1) ON CONFLICT(day) DO UPDATE SET views=views+1',
      calendar(Date.now()),
    )
  }
  return {
    state,
    visit,
    member,
    authenticate,
    logout,
    perform,
    provision,
    clean,
    ready: async () => !!(await byName('admin')),
  }
}
