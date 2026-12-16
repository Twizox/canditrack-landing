import { ThemeSwitch } from './ThemeSwitch'
import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowRight,
  BriefcaseBusiness,
  CalendarDays,
  Check,
  ChevronRight,
  Clock3,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Pencil,
  Plus,
  RotateCcw,
  Search,
  SearchCheck,
  Send,
  Sparkles,
  Video,
  X,
} from 'lucide-react'
import { Company } from './Company'
import { Panorama } from './Flight'
import mark from './mark.svg'
import './workspace.css'
import { Opportunities } from './Opportunities'
import { examples as catalog, type Offer } from './offers'

export const routes = [
  { path: '#espace', name: 'Vue d’ensemble', short: 'Accueil', icon: LayoutDashboard },
  { path: '#offres', name: 'Offres', short: 'Offres', icon: SearchCheck },
  { path: '#smart-cv', name: 'Smart CV', short: 'CV', icon: Sparkles },
  { path: '#candidatures', name: 'Candidatures', short: 'Suivi', icon: BriefcaseBusiness },
  { path: '#actions', name: 'Actions', short: 'Actions', icon: ListChecks },
  { path: '#entretiens', name: 'Entretiens', short: 'Agenda', icon: CalendarDays },
]

const stages = [
  'À préparer',
  'Envoyée',
  'Relancée',
  'Entretien',
  'Offre reçue',
  'Terminée',
] as const

type Job = {
  id: string
  company: string
  position: string
  city: string
  stage: number
  date: string
  meeting: string
  notes: string
  offer: Offer
}
type Task = { id: string; job: string; title: string; due: string; done: boolean }
export type Data = { jobs: Job[]; tasks: Task[] }
type Modal = { type: 'job'; job: Job } | { type: 'task'; task: Task } | { type: 'reset' }

const storage = 'ct:demo:v2'
const offersStorage = 'ct:offers:v2'
const defaultTitle = 'CandiTrack — Adapter son CV et suivre ses candidatures d’alternance'

const today = (n = 0) => {
  const d = new Date()
  d.setDate(d.getDate() + n)
  return [
    d.getFullYear(),
    String(d.getMonth() + 1).padStart(2, '0'),
    String(d.getDate()).padStart(2, '0'),
  ].join('-')
}

const pretty = (date: string) =>
  date === today()
    ? 'Aujourd’hui'
    : date === today(1)
      ? 'Demain'
      : new Date(date + 'T12:00').toLocaleDateString('fr-FR', {
          day: 'numeric',
          month: 'short',
          year: date.slice(0, 4) !== today().slice(0, 4) ? 'numeric' : undefined,
        })

const uuid = () => crypto.randomUUID()

const fromOffer = (offer: Offer): Job => ({
  id: uuid(),
  company: offer.company,
  position: offer.position,
  city: offer.city,
  offer,
  stage: 0,
  date: today(),
  meeting: '',
  notes: '',
})

function isValidOffer(item: unknown): item is Offer {
  if (!item || typeof item !== 'object') return false
  const o = item as Record<string, unknown>
  return (
    typeof o.id === 'string' &&
    typeof o.company === 'string' &&
    typeof o.position === 'string' &&
    typeof o.description === 'string' &&
    Array.isArray(o.skills)
  )
}

function restoreImportedOffers(): Offer[] {
  try {
    const parsed = JSON.parse(sessionStorage.getItem(offersStorage) || '[]')
    if (Array.isArray(parsed)) return parsed.filter(isValidOffer)
  } catch {
    /* Stockage indisponible */
  }
  return []
}

function examples(): Data {
  const jobs = ['design', 'cloud', 'project', 'marketing', 'rh'].map((offerId, i) => ({
    ...fromOffer(catalog.find((o) => o.id === offerId)!),
    id: String(i),
    stage: [3, 1, 0, 2, 3][i],
    date: today(-[6, 8, 1, 13, 5][i]),
    meeting: i === 0 ? today(1) + 'T10:30' : i === 4 ? today(5) + 'T14:00' : '',
    notes: i === 0 ? 'Visio avec l’équipe design. Préparer deux projets du portfolio.' : '',
  }))
  const tasks = [
    'Relancer le recruteur',
    'Préparer mon portfolio',
    'Adapter mon CV à l’offre',
    'Confirmer le créneau',
    'Envoyer un mail de suivi',
  ].map((title, i) => ({
    id: String(i),
    job: String([1, 0, 2, 4, 3][i]),
    title,
    due: today([0, 0, 1, 3, -1][i]),
    done: i === 4,
  }))
  return { jobs, tasks }
}

function restore(): Data {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storage) || 'null')
    if (
      Array.isArray(saved?.jobs) &&
      Array.isArray(saved?.tasks) &&
      saved.jobs.every((j: Job) => isValidOffer(j?.offer))
    ) {
      return saved
    }
  } catch {
    /* Stockage indisponible, la démo reste utilisable. */
  }
  return examples()
}

function Pop({
  children,
  close,
  title,
}: {
  children: ReactNode
  close: () => void
  title: string
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog className="editor" ref={ref} onClose={close} aria-label={title}>
      <button className="close" type="button" aria-label="Fermer" onClick={close}>
        <X size={20} aria-hidden="true" />
      </button>
      <h2>{title}</h2>
      {children}
    </dialog>
  )
}

function Badge({ stage }: { stage: number }) {
  return (
    <span className={'badge s' + stage}>
      <i aria-hidden="true" />
      {stages[stage]}
    </span>
  )
}

type MemberSpace = {
  name: string
  offers: Offer[]
  data: Data
  persist: (value: Data) => void
  logout: () => void
}
export function Workspace({ route, account }: { route: string; account?: MemberSpace }) {
  const [{ jobs, tasks }, update] = useState(() => account?.data ?? restore())
  function save(next: Data) {
    update(next)
    account?.persist(next)
  }
  const [modal, edit] = useState<Modal | null>(null)
  const [filter, filterBy] = useState('active')
  const [query, search] = useState('')
  const [done, completed] = useState(false)
  const [notice, notify] = useState<{ text: string; undo?: Task } | null>(null)
  const [temporary, warn] = useState(false)
  const [target, setTarget] = useState<Offer | null>(null)
  const [imported, addOffers] = useState<Offer[]>(() => (account ? [] : restoreImportedOffers()))

  useEffect(() => {
    if (!notice) return
    const timer = window.setTimeout(() => notify(null), notice.undo ? 7000 : 3500)
    return () => window.clearTimeout(timer)
  }, [notice])

  function toggle(t: Task) {
    save({ jobs, tasks: tasks.map((x) => (x.id === t.id ? { ...x, done: !x.done } : x)) })
    notify({ text: t.done ? 'Action remise à faire' : 'Action terminée', undo: t })
  }

  function undo(t: Task) {
    save({ jobs, tasks: tasks.map((x) => (x.id === t.id ? { ...x, done: t.done } : x)) })
    notify({ text: 'Modification annulée' })
  }

  const opportunities = route === '#offres' || route === '#smart-cv'
  const allOffers = account?.offers ?? [
    ...new Map(
      [...catalog, ...imported, ...jobs.map((j) => j.offer)].map((o) => [o.id, o]),
    ).values(),
  ]

  function remember(o: Offer) {
    if (account) return
    const next = [o, ...imported.filter((x) => x.id !== o.id)]
    addOffers(next)
    try {
      sessionStorage.setItem(offersStorage, JSON.stringify(next))
    } catch {
      warn(true)
    }
  }

  const tracked = (o: Offer) => jobs.some((j) => j.offer.id === o.id)

  function follow(o: Offer) {
    if (tracked(o) || !allOffers.some((x) => x.id === o.id)) return
    const job = fromOffer(o)
    notify({ text: 'Candidature ajoutée au suivi' })
    save({
      jobs: [job, ...jobs],
      tasks: [
        { id: uuid(), job: job.id, title: 'Finaliser ma candidature', due: today(), done: false },
        ...tasks,
      ],
    })
    filterBy('active')
    search('')
  }

  const home = route === '#espace'
  const list = route === '#candidatures'
  const actions = route === '#actions'
  const current = routes.find((r) => r.path === route) ?? routes[0]

  useEffect(() => {
    if (account) return
    try {
      sessionStorage.setItem(storage, JSON.stringify({ jobs, tasks }))
    } catch {
      warn(true)
    }
  }, [jobs, tasks])

  useEffect(() => {
    if (route === '#actions') completed(false)
    notify(null)
    document.title = current.name + ' · CandiTrack'
    edit(null)
    return () => {
      document.title = defaultTitle
    }
  }, [route, current.name])

  const active = jobs.filter((j) => j.stage !== 5)
  const meetings = active
    .filter((j) => j.stage === 3 && j.meeting)
    .sort((a, b) => a.meeting.localeCompare(b.meeting))
  const upcoming = meetings.filter((j) => new Date(j.meeting).getTime() >= Date.now())
  const ordered = tasks
    .filter((t) => active.some((j) => j.id === t.job))
    .sort((a, b) => a.due.localeCompare(b.due))
  const pending = ordered.filter((t) => !t.done)
  const dueCount = pending.filter((t) => t.due <= today()).length
  const shown = home
    ? active.slice(0, 5)
    : jobs.filter(
        (j) =>
          (filter === 'all' ||
            (filter === 'active' ? j.stage !== 5 : String(j.stage) === filter)) &&
          [j.company, j.position, j.city]
            .join(' ')
            .toLowerCase()
            .includes(query.trim().toLowerCase()),
      )

  const close = () => edit(null)
  const openJob = (job: Job) => edit({ type: 'job', job })
  const openTask = (job = active[0]?.id) =>
    edit({ type: 'task', task: { id: uuid(), title: '', job, due: today(), done: false } })

  function submit(e: FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if (!modal) return
    const values = new FormData(e.currentTarget)
    const field = (name: string) => String(values.get(name) ?? '').trim()
    if (modal.type === 'job') {
      const j = {
        ...modal.job,
        date: field('date'),
        notes: field('notes'),
        meeting: field('meeting'),
      }
      const nextTasks =
        field('next') && j.stage !== 5
          ? [
              {
                id: uuid(),
                job: j.id,
                title: field('next'),
                due: field('due') || today() || today(),
                done: false,
              },
              ...tasks,
            ]
          : tasks
      save({ jobs: jobs.map((x) => (x.id === j.id ? j : x)), tasks: nextTasks })
    } else if (modal.type === 'task') {
      const t = { ...modal.task, title: field('title'), job: field('job'), due: field('due') }
      if (!t.title || !t.job) return
      save({
        jobs,
        tasks: tasks.some((x) => x.id === t.id)
          ? tasks.map((x) => (x.id === t.id ? t : x))
          : [t, ...tasks],
      })
      completed(t.done)
    } else {
      save(examples())
      addOffers([])
      try {
        sessionStorage.removeItem(offersStorage)
      } catch {
        warn(true)
      }
      setTarget(null)
      location.hash = 'espace'
    }
    notify({
      text:
        modal.type === 'job'
          ? 'Candidature mise à jour'
          : modal.type === 'task'
            ? 'Action enregistrée'
            : 'Démo réinitialisée',
    })
    if (modal.type === 'job') {
      filterBy(modal.job.stage === 5 ? 'all' : 'active')
      search('')
    }
    close()
  }

  const taskRows = (items: Task[]) =>
    items.length ? (
      items.map((t) => {
        const job = jobs.find((j) => j.id === t.job)!
        return (
          <div key={t.id} className={'task-line ' + (t.done ? 'finished' : '')}>
            <input
              type="checkbox"
              checked={t.done}
              aria-label={t.title}
              onChange={() => toggle(t)}
            />
            <button type="button" onClick={() => edit({ type: 'task', task: t })}>
              <strong>{t.title}</strong>
              <small>
                {job.company} <span>·</span>{' '}
                <time dateTime={t.due} className={t.due <= today() && !t.done ? 'urgent' : ''}>
                  {pretty(t.due)}
                </time>
              </small>
            </button>
            <button
              type="button"
              aria-label={'Modifier ' + t.title}
              className="mini"
              onClick={() => edit({ type: 'task', task: t })}
            >
              <Pencil size={15} aria-hidden="true" />
            </button>
          </div>
        )
      })
    ) : (
      <p className="empty">{done && actions ? 'Aucune action terminée.' : 'Tout est à jour !'}</p>
    )

  const meetingRows = (items: Job[]) =>
    items.length ? (
      items.map((j) => (
        <button key={j.id} type="button" className="meeting-line" onClick={() => openJob(j)}>
          <span className="day">
            {j.meeting.slice(8, 10)}
            <small>{new Date(j.meeting).toLocaleDateString('fr-FR', { month: 'short' })}</small>
          </span>
          <span>
            <strong>{j.company}</strong>
            <small>{j.position}</small>
            <small>
              <Clock3 size={13} aria-hidden="true" />
              <time dateTime={j.meeting}>
                {pretty(j.meeting.slice(0, 10))} à {j.meeting.slice(11, 16)}
              </time>
            </small>
          </span>
          <ChevronRight size={17} aria-hidden="true" />
        </button>
      ))
    ) : (
      <p className="empty">Aucun entretien prévu.</p>
    )

  const selected = modal?.type === 'job' ? modal.job : null
  const task = modal?.type === 'task' ? modal.task : null

  return (
    <div className="workspace">
      <a
        className="skip-link"
        href="#contenu"
        onClick={(e) => {
          e.preventDefault()
          const mainEl = document.getElementById('contenu')
          mainEl?.focus()
          mainEl?.scrollIntoView({ block: 'start' })
        }}
      >
        Aller au contenu principal
      </a>
      <aside className="rail" aria-label="Menu de l’espace candidat">
        <a className="brand" href="#">
          <img alt="" src={mark} width="34" height="34" />
          <span>CandiTrack</span>
        </a>
        <nav aria-label="Espace candidat">
          {routes.map((r) => (
            <a
              key={r.path}
              href={r.path}
              onClick={() => {
                if (r === current) window.scrollTo(0, 0)
              }}
              aria-current={r === current ? 'page' : undefined}
            >
              <r.icon size={19} aria-hidden="true" />
              <span className="full-label">{r.name}</span>
              <span className="short-label">{r.short}</span>
              {r.path === '#actions' && pending.length > 0 && (
                <b>
                  {pending.length}
                  <span className="sr-only"> à faire</span>
                </b>
              )}
            </a>
          ))}
        </nav>
        <div className="rail-end">
          {account ? (
            <>
              <a href="#compte">Mon compte et avis</a>
              <button type="button" onClick={account.logout}>
                Déconnexion
              </button>
            </>
          ) : (
            <>
              <button type="button" onClick={() => edit({ type: 'reset' })}>
                <RotateCcw size={16} aria-hidden="true" />
                Réinitialiser la démo
              </button>
              <a href="#">
                <LogOut size={17} aria-hidden="true" />
                Retour au site
              </a>
            </>
          )}
        </div>
      </aside>
      <main className="desk" id="contenu" tabIndex={-1}>
        <div className="desk-top">
          <span className="profile">
            <b aria-hidden="true">{account?.name.slice(0, 2).toUpperCase() ?? 'CM'}</b>
            <span>
              {account?.name ?? 'Camille Martin'}
              <small>{account ? 'Étudiant' : 'Profil de démonstration'}</small>
            </span>
          </span>
          {account ? (
            <a className="account-link" href="#compte">
              Mon compte et avis
            </a>
          ) : (
            <span className="today">
              <CalendarDays size={16} aria-hidden="true" />
              {new Date().toLocaleDateString('fr-FR', {
                weekday: 'long',
                day: 'numeric',
                month: 'long',
              })}
            </span>
          )}
          <ThemeSwitch />
        </div>
        {opportunities && account && !allOffers.length ? (
          <section className="intro">
            <div>
              <h1>Offres d’alternance</h1>
              <p>
                Aucune entreprise n’a encore publié d’offre. Revenez bientôt pour adapter votre CV
                et commencer votre suivi.
              </p>
            </div>
          </section>
        ) : opportunities ? (
          <Opportunities
            route={route}
            initial={target}
            catalog={allOffers}
            connected={!!account}
            remember={remember}
            tracked={tracked}
            follow={follow}
            resetFilter={() => {
              filterBy('all')
              search('')
            }}
          />
        ) : (
          <>
            <div key={route} className={home ? 'intro welcome' : 'intro'}>
              {home && <Panorama />}
              <div>
                <h1>{home ? (account ? 'Mon suivi' : 'Bonjour, Camille !') : current.name}</h1>
                <p>
                  {home
                    ? dueCount
                      ? dueCount +
                        (dueCount === 1 ? ' action à traiter' : ' actions à traiter') +
                        ' aujourd’hui.'
                      : 'Vous êtes à jour pour aujourd’hui.'
                    : list
                      ? 'Suivez chaque candidature et préparez la prochaine étape.'
                      : actions
                        ? 'Vos tâches, par ordre d’échéance.'
                        : 'Pour programmer un rendez-vous, passez la candidature au statut « Entretien ».'}
                </p>
              </div>
              {actions && active.length > 0 && (
                <button type="button" className="primary" onClick={() => openTask()}>
                  <Plus size={19} aria-hidden="true" />
                  Nouvelle action
                </button>
              )}
              {(home || list) && (
                <a className="primary" href="#offres">
                  Voir les offres <ArrowRight size={17} aria-hidden="true" />
                </a>
              )}
              {route === '#entretiens' && (
                <a className="outline-btn" href="#candidatures">
                  Gérer depuis mes candidatures
                </a>
              )}
            </div>
            {home && (
              <div className="totals">
                {[
                  {
                    to: '#candidatures',
                    icon: Send,
                    n: active.length,
                    label: 'Candidatures en cours',
                  },
                  { to: '#actions', icon: ListChecks, n: pending.length, label: 'Actions à faire' },
                  {
                    to: '#entretiens',
                    icon: Video,
                    n: upcoming.length,
                    label: 'Entretiens à venir',
                  },
                ].map((t) => (
                  <a
                    href={t.to}
                    key={t.to}
                    onClick={() => {
                      filterBy('active')
                      search('')
                    }}
                  >
                    <span aria-hidden="true">
                      <t.icon size={22} />
                    </span>
                    <div>
                      <b key={t.n}>{t.n}</b>
                      <small>{t.label}</small>
                    </div>
                    <ChevronRight size={17} aria-hidden="true" />
                  </a>
                ))}
              </div>
            )}
            <div key={'board' + route} className={home ? 'board' : 'board solo'}>
              {(home || list) && (
                <section className="panel applications">
                  <div className="panel-title">
                    <h2>{home ? 'Candidatures en cours' : 'Mes candidatures'}</h2>
                    {home && (
                      <a
                        href="#candidatures"
                        onClick={() => {
                          filterBy('active')
                          search('')
                        }}
                      >
                        Tout voir <ArrowRight size={15} aria-hidden="true" />
                      </a>
                    )}
                  </div>
                  {list && (
                    <div className="filterbar">
                      <label>
                        <Search size={17} aria-hidden="true" />
                        <input
                          aria-label="Rechercher"
                          type="search"
                          value={query}
                          onChange={(e) => search(e.target.value)}
                          placeholder="Poste, entreprise, ville…"
                        />
                      </label>
                      <select
                        aria-label="Filtrer par statut"
                        value={filter}
                        onChange={(e) => filterBy(e.target.value)}
                      >
                        <option value="active">En cours</option>
                        <option value="all">Tous les statuts</option>
                        {stages.map((s, i) => (
                          <option key={s} value={i}>
                            {s}
                          </option>
                        ))}
                      </select>
                    </div>
                  )}
                  {shown.map((j) => (
                    <button
                      key={j.id}
                      type="button"
                      className="job-line"
                      onClick={() => openJob(j)}
                    >
                      <Company offer={j.offer} />
                      <span>
                        <strong>{j.position}</strong>
                        <small>
                          {j.company}
                          {j.city ? ' · ' + j.city : ''}
                        </small>
                      </span>
                      <Badge stage={j.stage} />
                      {list && <time dateTime={j.date}>{pretty(j.date)}</time>}
                      <ChevronRight size={17} aria-hidden="true" />
                    </button>
                  ))}
                  {!shown.length && (
                    <div className="empty">
                      Aucune candidature à afficher.{' '}
                      {list && (query || filter !== 'all') ? (
                        <button
                          type="button"
                          className="example"
                          onClick={() => {
                            filterBy('all')
                            search('')
                          }}
                        >
                          Tout afficher
                        </button>
                      ) : (
                        <a className="example" href="#offres">
                          Voir les offres
                        </a>
                      )}
                    </div>
                  )}
                </section>
              )}
              <div className="sidepanels">
                {(home || actions) && (
                  <section className="panel">
                    <div className="panel-title">
                      <h2>Mes actions</h2>
                      {home ? (
                        <a href="#actions">
                          Tout voir <ArrowRight size={15} aria-hidden="true" />
                        </a>
                      ) : null}
                    </div>
                    {home && ordered.length > 0 && (
                      <div className="day-progress">
                        <span>Actions terminées</span>
                        <span>
                          {ordered.length - pending.length} sur {ordered.length}
                        </span>
                        <div>
                          <i style={{ width: 100 * (1 - pending.length / ordered.length) + '%' }} />
                        </div>
                      </div>
                    )}
                    {actions && (
                      <div className="tabs">
                        <button type="button" aria-pressed={!done} onClick={() => completed(false)}>
                          À faire ({pending.length})
                        </button>
                        <button type="button" aria-pressed={done} onClick={() => completed(true)}>
                          Terminées ({ordered.length - pending.length})
                        </button>
                      </div>
                    )}
                    {taskRows(home ? pending.slice(0, 3) : ordered.filter((t) => t.done === done))}
                  </section>
                )}
                {(home || route === '#entretiens') && (
                  <section className="panel">
                    <div className="panel-title">
                      <h2>{home ? 'Prochain entretien' : 'À venir'}</h2>
                      {home && (
                        <a href="#entretiens" aria-label="Tous les entretiens">
                          <ArrowRight size={17} aria-hidden="true" />
                        </a>
                      )}
                    </div>
                    {meetingRows(home ? upcoming.slice(0, 1) : upcoming)}
                  </section>
                )}
                {route === '#entretiens' && meetings.length > upcoming.length && (
                  <section className="panel">
                    <div className="panel-title">
                      <h2>Passés</h2>
                    </div>
                    {meetingRows(meetings.filter((j) => !upcoming.includes(j)))}
                  </section>
                )}
              </div>
            </div>
          </>
        )}
        <p className="session-note">
          {account
            ? 'Votre suivi est privé. Le contenu de votre CV reste dans votre navigateur.'
            : temporary
              ? 'Les modifications seront perdues au rechargement.'
              : 'Démo locale · Vos candidatures restent dans cet onglet. Téléchargez votre CV avant de quitter Smart CV.'}
        </p>
        <div className="mobile-tools">
          {account ? (
            <button type="button" onClick={account.logout}>
              Déconnexion
            </button>
          ) : (
            <>
              <button type="button" onClick={() => edit({ type: 'reset' })}>
                Réinitialiser la démo
              </button>
              <a href="#">Retour au site</a>
            </>
          )}
        </div>
      </main>
      <div className="feedback" role="status" aria-live="polite">
        {notice && (
          <div key={notice.text}>
            <Check size={18} aria-hidden="true" />
            {notice.text}
            {notice.undo && (
              <button type="button" onClick={() => undo(notice.undo!)}>
                Annuler
              </button>
            )}
            <button type="button" onClick={() => notify(null)} aria-label="Fermer la notification">
              <X size={15} aria-hidden="true" />
            </button>
          </div>
        )}
      </div>
      {modal && (
        <Pop
          close={close}
          title={
            selected
              ? 'Ma candidature'
              : task
                ? tasks.some((t) => t.id === task.id)
                  ? 'Modifier l’action'
                  : 'Nouvelle action'
                : 'Réinitialiser la démo ?'
          }
        >
          <form onSubmit={submit}>
            {selected ? (
              <>
                <div className="job-origin">
                  <Company offer={selected.offer} />
                  <div>
                    <strong>{selected.offer.position}</strong>
                    <small>
                      {selected.offer.company} · {selected.offer.city}
                    </small>
                  </div>
                </div>
                <div className="origin-links">
                  {(['offres', 'smart-cv'] as const).map((path) => (
                    <button
                      type="button"
                      className="outline-btn"
                      key={path}
                      onClick={() => {
                        setTarget(selected.offer)
                        close()
                        location.hash = path
                      }}
                    >
                      {path === 'offres' ? (
                        'Voir l’offre'
                      ) : (
                        <>
                          <Sparkles size={16} aria-hidden="true" />
                          Adapter mon CV
                        </>
                      )}
                    </button>
                  ))}
                </div>
                <label>
                  Date de candidature
                  <input type="date" name="date" required defaultValue={selected.date} />
                </label>
                <label>
                  Statut
                  <select
                    name="stage"
                    value={selected.stage}
                    onChange={(e) =>
                      edit({ type: 'job', job: { ...selected, stage: Number(e.target.value) } })
                    }
                  >
                    {stages.map((s, i) => (
                      <option key={s} value={i}>
                        {s}
                      </option>
                    ))}
                  </select>
                </label>
                {selected.stage === 3 && (
                  <label>
                    Date et heure de l’entretien
                    <input
                      type="datetime-local"
                      name="meeting"
                      required
                      defaultValue={selected.meeting}
                    />
                  </label>
                )}
                <label>
                  Notes
                  <textarea name="notes" rows={2} maxLength={1000} defaultValue={selected.notes} />
                </label>
                {selected.stage !== 5 ? (
                  <>
                    <div className="fields">
                      <label>
                        Ajouter une action
                        <input name="next" placeholder="Ex. Relancer" maxLength={100} />
                      </label>
                      <label>
                        Échéance
                        <input name="due" type="date" defaultValue={today()} />
                      </label>
                    </div>
                    {pending
                      .filter((t) => t.job === selected.id)
                      .map((t) => (
                        <p key={t.id} className="linked">
                          <ListChecks size={15} aria-hidden="true" />
                          {t.title} · {pretty(t.due)}
                        </p>
                      ))}
                  </>
                ) : (
                  <p className="demo">
                    Les actions liées seront masquées tant que la candidature restera terminée.
                  </p>
                )}
              </>
            ) : task ? (
              <>
                <label>
                  Action
                  <input
                    name="title"
                    required
                    pattern=".*\S.*"
                    maxLength={100}
                    defaultValue={task.title}
                  />
                </label>
                <label>
                  Candidature
                  <select name="job" defaultValue={task.job}>
                    {active.map((j) => (
                      <option key={j.id} value={j.id}>
                        {j.company} · {j.position}
                      </option>
                    ))}
                  </select>
                </label>
                <label>
                  Échéance
                  <input name="due" type="date" required defaultValue={task.due} />
                </label>
              </>
            ) : (
              <p className="demo">
                Les candidatures et actions de cet onglet seront remplacées par les exemples de
                départ.
              </p>
            )}
            <button type="submit" className="primary">
              <Check size={18} aria-hidden="true" />
              {modal.type === 'reset' ? 'Réinitialiser' : 'Enregistrer'}
            </button>
          </form>
        </Pop>
      )}
    </div>
  )
}
