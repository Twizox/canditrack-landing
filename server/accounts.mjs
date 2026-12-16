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
export function accounts(db, secret) {
  const { index, seal, open } = vault(secret)
  db.exec(`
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
    CREATE TABLE IF NOT EXISTS traffic (day TEXT PRIMARY KEY, views INTEGER NOT NULL) STRICT;
  `)
  const run = (sql, ...args) => db.prepare(sql).run(...args)
  const get = (sql, ...args) => db.prepare(sql).get(...args)
  const all = (sql, ...args) => db.prepare(sql).all(...args)
  run('INSERT OR IGNORE INTO portal_key VALUES (1,?)', index('verification'))
  if (get('SELECT check_value FROM portal_key').check_value !== index('verification'))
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
    const previous = byName('admin')
    if (previous) {
      requireValue(reset && previous.role === 'admin', 'Administrateur déjà initialisé.', 409)
      run('UPDATE members SET digest=? WHERE id=?', digest, previous.id)
      run('DELETE FROM sessions WHERE member=?', previous.id)
    } else {
      const id = randomUUID()
      run(
        "INSERT INTO members(id,lookup,handle,digest,role,created) VALUES(?,?,?,?,'admin',?)",
        id,
        index('name:admin'),
        seal('name:' + id, 'admin'),
        digest,
        Date.now(),
      )
    }
  }
  function clean() {
    const now = Date.now()
    run('DELETE FROM sessions WHERE expires<=?', now)
    run('DELETE FROM traffic WHERE day<?', calendar(now - 89 * day))
    run('UPDATE members SET review=NULL, reviewed=NULL WHERE reviewed<?', now - 90 * day)
  }
  clean()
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
  function logout(token) {
    run('DELETE FROM sessions WHERE token=?', index('session:' + token))
  }
  let active = 0
  async function authenticate(action, data, token) {
    requireValue(active < 3, 'Service occupé. Réessayez dans quelques secondes.', 429)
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
      const existing = byName(name)
      let id
      if (action === 'register') {
        requireValue(Object.keys(data).every((k) => ['name', 'password'].includes(k)))
        requireValue(name !== 'admin' && !existing, 'Identifiant indisponible.', 409)
        id = randomUUID()
        const digest = await makeHash(data.password)
        const result = run(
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
          ok && byId(existing.id)?.digest === existing.digest,
          'Identifiant ou mot de passe incorrect.',
          401,
        )
        id = existing.id
      }
      if (token) logout(token)
      const fresh = randomBytes(32).toString('base64url')
      const seconds = byId(id).role === 'admin' ? 1800 : 28800
      run(
        'INSERT INTO sessions VALUES(?,?,?)',
        index('session:' + fresh),
        id,
        Date.now() + seconds * 1000,
      )
      return { token: fresh, seconds }
    } finally {
      active--
    }
  }
  const offer = (row) => open('listing:' + row.id, row.payload)
  function state(m) {
    if (!m) return { user: null }
    const user = profile(m)
    if (user.role === 'admin') {
      const users = all(
        'SELECT id,handle,role,created,request,status,requested FROM members ORDER BY created DESC',
      ).map(profile)
      const reviews = all(
        'SELECT id,review,reviewed FROM members WHERE review IS NOT NULL ORDER BY reviewed DESC',
      ).map((row) => ({ ...open('review:' + row.id, row.review), date: row.reviewed }))
      const traffic = Array.from({ length: 30 }, (_, i) => {
        const d = calendar(Date.now() - (29 - i) * day)
        return { day: d, views: get('SELECT views FROM traffic WHERE day=?', d)?.views ?? 0 }
      })
      return {
        user,
        users,
        reviews,
        traffic,
        offerCount: get('SELECT COUNT(*) AS n FROM listings').n,
      }
    }
    const offers = (
      m.role === 'company'
        ? all('SELECT * FROM listings WHERE owner=? ORDER BY created DESC', m.id)
        : all('SELECT * FROM listings ORDER BY created DESC')
    ).map(offer)
    return {
      user,
      offers,
      review: m.review ? open('review:' + m.id, m.review) : null,
      revision: m.revision,
      workspace: m.workspace ? open('workspace:' + m.id, m.workspace) : { jobs: [], tasks: [] },
    }
  }
  function saveWorkspace(m, data) {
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
    const cleanJobs = jobs.map((j) => {
      requireValue(uuid(j?.id) && !ids.has(j.id) && uuid(j.offer?.id) && !offerIds.has(j.offer.id))
      const row = get('SELECT * FROM listings WHERE id=?', j.offer.id)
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
    const changed = run(
      'UPDATE members SET workspace=?,revision=revision+1 WHERE id=? AND revision=?',
      seal('workspace:' + m.id, { jobs: cleanJobs, tasks: cleanTasks }),
      m.id,
      revision,
    )
    requireValue(changed.changes, 'Le suivi a changé dans un autre onglet. Rechargez la page.', 409)
    return { revision: revision + 1 }
  }
  function perform(action, m, data) {
    requireValue(m, 'Connectez-vous pour continuer.', 401)
    const allow = (...permitted) => requireValue(permitted.includes(m.role), 'Accès refusé.', 403)
    switch (action) {
      case 'catalog':
        allow('student')
        return { offers: all('SELECT * FROM listings ORDER BY created DESC').map(offer) }
      case 'request': {
        allow('student')
        requireValue(m.status !== 'pending', 'Votre demande est déjà en attente.', 409)
        const request = {
          company: field(data.company, 100, 2),
          reference: field(data.reference, 220, 4),
          id: randomUUID(),
        }
        run(
          "UPDATE members SET request=?,status='pending',requested=? WHERE id=?",
          seal('request:' + m.id, request),
          Date.now(),
          m.id,
        )
        break
      }
      case 'decision': {
        allow('admin')
        requireValue(uuid(data.member) && uuid(data.request) && typeof data.approve === 'boolean')
        const target = byId(data.member)
        requireValue(
          target?.status === 'pending' &&
            target.role === 'student' &&
            profile(target).request.id === data.request,
          'Demande déjà traitée ou expirée.',
          409,
        )
        run(
          'UPDATE members SET role=?,status=? WHERE id=?',
          data.approve ? 'company' : 'student',
          data.approve ? 'approved' : 'rejected',
          target.id,
        )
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
        run(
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
        run(
          'UPDATE members SET review=?,reviewed=? WHERE id=?',
          seal('review:' + m.id, { rating: data.rating, comment: field(data.comment, 1000, 0) }),
          Date.now(),
          m.id,
        )
        break
      }
      case 'withdraw-review':
        allow('student', 'company')
        run('UPDATE members SET review=NULL,reviewed=NULL WHERE id=?', m.id)
        break
      case 'workspace':
        allow('student')
        return saveWorkspace(m, data)
      default:
        throw new Failure(404, 'Action inconnue.')
    }
    return state(byId(m.id))
  }
  function visit() {
    run(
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
    ready: () => !!byName('admin'),
  }
}
