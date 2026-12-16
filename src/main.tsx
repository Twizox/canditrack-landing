import { ThemeSwitch } from './ThemeSwitch'
import { Suspense, lazy, useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import {
  ArrowRight,
  ArrowUpRight,
  BellRing,
  Check,
  CircleCheck,
  FolderOpen,
  LockKeyhole,
  Quote,
  Sparkles,
  UserRound,
  X,
} from 'lucide-react'
import './styles.css'
import mark from './mark.svg'
import Flight from './Flight'
import { SearchFigures } from './SearchFigures'
import { isWorkspaceRoute } from './routes'
import protocol from './protocol.json'
import config from './validation.json'

const portal = import.meta.env.VITE_PORTAL === 'yes' && import.meta.env.VITE_RELEASE !== 'yes'
const Portal = portal ? lazy(() => import('./Portal')) : null
const Workspace = lazy(() => import('./Workspace').then((m) => ({ default: m.Workspace })))

const [first, ...others] = protocol.questions
// Met en valeur la fin de la question. Si la formulation change, le titre reste affiché en entier.
const highlight = first.title.lastIndexOf('30 derniers')
const address = import.meta.env.SSR ? new URL('http://localhost/') : location
const campaign = new URLSearchParams(address.search).get('utm_source') ?? 'direct'
const source = protocol.sources.includes(campaign) ? campaign : 'direct'
const localTest =
  !import.meta.env.SSR &&
  import.meta.env.DEV &&
  import.meta.env.VITE_LOCAL_TEST === 'yes' &&
  address.hostname === '127.0.0.1'

const key = 'ct:visit:' + config.start

function isLiveRoute(hash: string) {
  return import.meta.env.VITE_RELEASE === 'yes' && !['#equipe', '#apercu'].includes(hash)
}

function safeHttpsUrl(value: string) {
  try {
    const parsed = new URL(value)
    return parsed.protocol === 'https:' ? parsed.href : ''
  } catch {
    return ''
  }
}

function cleanupExpiredVisit() {
  if (import.meta.env.SSR || !config.end) return
  const endMs = Date.parse(config.end)
  if (Number.isFinite(endMs) && Date.now() >= endMs) {
    try {
      localStorage.removeItem(key)
      localStorage.removeItem(key + ':answer')
    } catch {
      /* Stockage local indisponible */
    }
  }
}

function previousVisit(collecting: boolean) {
  cleanupExpiredVisit()
  if (collecting) {
    try {
      const id = localStorage.getItem(key)
      const answer = localStorage.getItem(key + ':answer')
      if (id && answer && first.answers.includes(answer)) return { id, answer }
    } catch {
      /* La question reste affichée si le stockage est indisponible. */
    }
  }
  return { id: '', answer: '' }
}

const benefits = [
  {
    step: '01 · Personnaliser',
    icon: Sparkles,
    name: 'Un CV adapté à l’offre',
    text: 'Repérez les compétences demandées et mettez en avant les projets qui les illustrent.',
  },
  {
    step: '02 · Organiser',
    icon: FolderOpen,
    name: 'Vos candidatures en un coup d’œil',
    text: 'Retrouvez l’offre, vos notes et le statut de chaque candidature au même endroit.',
  },
  {
    step: '03 · Progresser',
    icon: BellRing,
    name: 'Des relances au bon moment',
    text: 'Fixez une date de relance et voyez chaque matin qui contacter et quel entretien préparer.',
  },
]

async function post(path: string, data: object) {
  const api = localTest ? 'http://127.0.0.1:8787' : config.api
  const response = await fetch(api + '/' + path, {
    method: 'POST',
    credentials: 'omit',
    cache: 'no-store',
    redirect: 'error',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok || (await response.json()).ok !== true) throw new Error()
}

function Privacy({ live }: { live: boolean }) {
  const contactHref = safeHttpsUrl(config.contactUrl)
  return (
    <details>
      <summary>
        <LockKeyhole size={15} aria-hidden="true" /> Données personnelles
      </summary>
      {live ? (
        <div className="notice">
          <p>
            Responsable du traitement — {config.controller}.{' '}
            {contactHref && (
              <a href={contactHref} rel="noopener noreferrer">
                Contacter le responsable <ArrowUpRight size={14} aria-hidden="true" />
              </a>
            )}
          </p>
          <p>
            {config.purpose} {config.basis}
          </p>
          <p>{config.countingNotice}</p>
          <p>
            {config.recipients} {config.retention}
          </p>
          <p>{config.rights}</p>
        </div>
      ) : (
        <p className="notice">
          {localTest
            ? 'Essai technique enregistré dans la base locale de simulation.'
            : 'Cette démonstration n’envoie et n’enregistre aucune réponse. La liste d’attente est encore fermée.'}
        </p>
      )}
    </details>
  )
}

function Signup({
  id,
  answer,
  live,
  collecting,
  close,
}: {
  id: string
  answer: string
  live: boolean
  collecting: boolean
  close: () => void
}) {
  const [status, set] = useState<'idle' | 'pending' | 'done' | 'error'>('idle')
  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'pending') return
    const values = new FormData(event.currentTarget)
    set('pending')
    try {
      if (collecting) {
        await post('signup', {
          id,
          answer,
          method: values.get('q2'),
          time: values.get('q3'),
          email: String(values.get('email')).trim(),
          recontact: values.has('recontact'),
        })
      }
      set('done')
    } catch {
      set('error')
    }
  }
  return (
    <>
      <button className="close" type="button" aria-label="Fermer" onClick={close}>
        <X size={20} aria-hidden="true" />
      </button>
      {status === 'done' ? (
        <div role="status" className="done">
          <CircleCheck size={42} aria-hidden="true" />
          <h2>{live ? 'Merci pour votre réponse !' : 'Aperçu terminé'}</h2>
          <p>
            {live
              ? 'Votre demande a bien été prise en compte.'
              : localTest
                ? 'Simulation enregistrée localement.'
                : 'Aucune donnée n’a été envoyée. La liste d’attente est encore fermée.'}
          </p>
        </div>
      ) : (
        <form onSubmit={submit}>
          <p className="step">Étape 2 sur 2</p>
          <h2>Liste d’attente</h2>
          {!live && <p className="demo">Simulation uniquement. Utilisez une adresse fictive.</p>}
          <p className="recap">
            <Check size={18} aria-hidden="true" />
            <span>
              {first.title} <strong>{answer}</strong>
            </span>
          </p>
          {others.map((q, i) => (
            <label key={q.title}>
              {q.title}
              <select name={'q' + (i + 2)} defaultValue="" required>
                <option value="" disabled>
                  Choisissez une réponse
                </option>
                {q.answers.map((item) => (
                  <option key={item}>{item}</option>
                ))}
              </select>
            </label>
          ))}
          <label>
            Adresse e-mail
            <input
              name="email"
              type="email"
              autoComplete={live ? 'email' : 'off'}
              required
              maxLength={254}
              pattern=".+@.+[.].+"
              placeholder="prenom.nom@ecole.fr"
            />
          </label>
          <label className="opt">
            <input type="checkbox" name="recontact" />
            J’accepte d’être recontacté(e) pour un entretien sur le projet (facultatif).
          </label>
          <Privacy live={live} />
          {status === 'error' && (
            <p role="alert">Envoi non confirmé. Vérifiez votre connexion et réessayez.</p>
          )}
          <button type="submit" className="primary" disabled={status === 'pending'}>
            {status === 'pending' ? 'Envoi en cours…' : 'Rejoindre la liste d’attente'}{' '}
            <ArrowRight size={19} aria-hidden="true" />
          </button>
        </form>
      )}
    </>
  )
}

export function App() {
  const [route, go] = useState(address.hash)
  useEffect(() => {
    const change = () => {
      if (location.hash === '#contenu') return
      go(location.hash)
      window.scrollTo(0, 0)
    }
    window.addEventListener('hashchange', change)
    return () => window.removeEventListener('hashchange', change)
  }, [])
  if (Portal)
    return (
      <Suspense fallback={<p role="status">Ouverture de votre espace…</p>}>
        <Portal route={route}>
          <Landing hash={route} />
        </Portal>
      </Suspense>
    )
  if (import.meta.env.VITE_RELEASE !== 'yes' && !localTest && isWorkspaceRoute(route)) {
    return (
      <Suspense
        fallback={<div className="workspace-loading">Chargement de l’espace candidat…</div>}
      >
        <Workspace route={route} />
      </Suspense>
    )
  }
  const landingKey = isLiveRoute(route) ? 'live' : route === '#equipe' ? 'gate' : 'preview'
  return <Landing key={landingKey} hash={route} />
}

function Landing({ hash }: { hash: string }) {
  const live = isLiveRoute(hash)
  const collecting = live || localTest
  const shortcut = portal || (!collecting && hash !== '#equipe')
  const [previous] = useState(() => previousVisit(collecting))
  const [seen, show] = useState(shortcut || !!previous.answer)
  const [answer, choose] = useState(previous.answer)
  const [busy, wait] = useState(false)
  const [error, fail] = useState(false)
  const [opened, open] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const visitor = useRef(previous.id)
  const title = useRef<HTMLHeadingElement>(null)

  async function qualify(value: string) {
    if (busy) return
    wait(true)
    fail(false)
    try {
      if (collecting) {
        const id = localStorage.getItem(key) || crypto.randomUUID()
        localStorage.setItem(key, id)
        visitor.current = id
        await post('visit', { id, answer: value, source })
        localStorage.setItem(key + ':answer', value)
      }
      choose(value)
      show(true)
      requestAnimationFrame(() => {
        window.scrollTo(0, 0)
        title.current?.focus({ preventScroll: true })
      })
    } catch {
      fail(true)
    } finally {
      wait(false)
    }
  }

  function join() {
    if (portal) {
      location.hash = 'inscription'
      return
    }
    open(true)
    dialog.current?.showModal()
  }

  return (
    <div className="shell">
      <a
        className="skip-link"
        href="#contenu"
        onClick={(e) => {
          e.preventDefault()
          const target = document.getElementById('contenu')
          target?.focus()
          target?.scrollIntoView({ block: 'start' })
        }}
      >
        Aller au contenu principal
      </a>
      <header>
        <div className="brand">
          <img src={mark} alt="" width="38" height="38" />
          <span>CandiTrack</span>
        </div>
        {import.meta.env.VITE_RELEASE !== 'yes' && !localTest && shortcut ? (
          <a href={portal ? '#connexion' : '#espace'} className="candidate-link">
            <UserRound size={17} aria-hidden="true" /> {portal ? 'Se connecter' : 'Espace candidat'}
          </a>
        ) : (
          <span className="state">
            <i aria-hidden="true" /> {live ? 'En conception' : 'Démonstration'}
          </span>
        )}
        <ThemeSwitch />
      </header>
      <main id="contenu" tabIndex={-1}>
        <section className={'hero ' + (seen ? '' : 'gate')}>
          <div className="copy">
            <div className="eyebrow">
              <span aria-hidden="true" />
              {seen ? 'Ne postulez pas plus. Postulez mieux.' : 'Projet étudiant · Alternance'}
            </div>
            {seen ? (
              <>
                <h1 ref={title} tabIndex={-1}>
                  Votre alternance, <em>sans perdre le fil.</em>
                </h1>
                <p className="lead">
                  Moins de temps à fouiller vos mails. Avec CandiTrack, adaptez votre CV à chaque
                  offre et sachez qui relancer aujourd’hui.
                </p>
                <button type="button" className="primary" onClick={join}>
                  {portal ? 'Créer mon compte étudiant' : 'Rejoindre la liste d’attente'}{' '}
                  <ArrowRight size={20} aria-hidden="true" />
                </button>
                {!portal && !collecting && <p className="demo-hint">Démo sans envoi de données</p>}
              </>
            ) : (
              <>
                <h1>
                  {highlight < 0 ? (
                    first.title
                  ) : (
                    <>
                      {first.title.slice(0, highlight)}
                      <em>{first.title.slice(highlight).replace(/ \?$/, '\u00a0?')}</em>
                    </>
                  )}
                </h1>
                <div className="choices" role="group" aria-label={first.title}>
                  {first.answers.map((value, i) => (
                    <button
                      type="button"
                      key={value}
                      disabled={busy}
                      onClick={() => qualify(value)}
                      className={i ? 'secondary' : 'primary'}
                    >
                      {value} <ArrowRight size={18} aria-hidden="true" />
                    </button>
                  ))}
                </div>
                {live && <p className="info">{config.countingNotice}</p>}
                {error && (
                  <p role="alert">
                    Impossible d’enregistrer votre réponse. Vérifiez la connexion et l’accès au
                    stockage de votre navigateur, puis réessayez.
                  </p>
                )}
              </>
            )}
          </div>
          <Flight />
        </section>
        {seen && (
          <section className="benefits-section" aria-labelledby="benefits-title">
            <h2 id="benefits-title">Trois bénéfices pour votre recherche</h2>
            <ul className="benefits">
              {benefits.map(({ step, icon: Icon, name, text }) => (
                <li key={name}>
                  <div className="benefit-head">
                    <div className="symbol" aria-hidden="true">
                      <Icon strokeWidth={1.85} />
                    </div>
                    <span className="pillar-tag">{step}</span>
                  </div>
                  <div>
                    <h3>{name}</h3>
                    <p>{text}</p>
                  </div>
                </li>
              ))}
            </ul>
            <SearchFigures />
            {live &&
              config.verbatimApproved &&
              config.quote.trim() &&
              config.attribution.trim() && (
                <aside className="evidence">
                  <Quote size={22} aria-hidden="true" />
                  <blockquote>
                    « {config.quote} » <cite>— {config.attribution}</cite>
                  </blockquote>
                </aside>
              )}
          </section>
        )}
      </main>
      <footer>
        <span>CandiTrack · Projet étudiant en cours de conception</span>
        {portal ? <a href="#confidentialite">Données personnelles</a> : <Privacy live={live} />}
      </footer>
      <dialog
        aria-label="Inscription à la liste d’attente"
        ref={dialog}
        onClose={() => open(false)}
      >
        {opened &&
          (answer ? (
            <Signup
              id={visitor.current}
              answer={answer}
              live={live}
              collecting={collecting}
              close={() => dialog.current?.close()}
            />
          ) : (
            <div>
              <button
                className="close"
                type="button"
                aria-label="Fermer"
                onClick={() => dialog.current?.close()}
              >
                <X size={20} aria-hidden="true" />
              </button>
              <p className="step">Étape 1 sur 2</p>
              <h2>{first.title}</h2>
              <div className="choices">
                {first.answers.map((value) => (
                  <button
                    type="button"
                    key={value}
                    className={value === 'Oui' ? 'primary' : 'secondary'}
                    onClick={() => choose(value)}
                  >
                    {value}
                  </button>
                ))}
              </div>
            </div>
          ))}
      </dialog>
    </div>
  )
}

if (!import.meta.env.SSR) createRoot(document.getElementById('root')!).render(<App />)
