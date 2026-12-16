import { ThemeSwitch } from './ThemeSwitch'
import { lazy, useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import {
  ArrowRight,
  BriefcaseBusiness,
  Check,
  LogOut,
  MessageSquare,
  RefreshCw,
  Users,
  ChartNoAxesColumn,
  ShieldCheck,
} from 'lucide-react'
import mark from './mark.svg'
import { isWorkspaceRoute } from './routes'
import type { Data } from './Workspace'
import type { Offer } from './offers'
import './portal.css'

const Workspace = lazy(() => import('./Workspace').then((m) => ({ default: m.Workspace })))
const roles = { student: 'Étudiant', company: 'Entreprise', admin: 'Administrateur' }
type Member = {
  id: string
  name: string
  role: keyof typeof roles
  created: number
  request: null | {
    id: string
    company: string
    reference: string
    status: 'pending' | 'approved' | 'rejected'
    submitted: number
  }
}
type Review = { rating: number; comment: string; date: number }
type State = {
  user: Member | null
  users: Member[]
  offers: Offer[]
  reviews: Review[]
  review: Review | null
  traffic: { day: string; views: number }[]
  offerCount: number
  workspace: Data
  revision: number
  notice: string
  local: boolean
}
type Body = Record<string, unknown>
type Send = (action: string, data: Body, message: string) => Promise<void>
const format = (ms: number) => new Date(ms).toLocaleDateString('fr-FR')
const values = (e: FormEvent<HTMLFormElement>) => {
  e.preventDefault()
  return Object.fromEntries(new FormData(e.currentTarget))
}

async function api(action: string, body: Body = {}): Promise<State> {
  const response = await fetch('/api/' + action, {
    method: 'POST',
    credentials: 'same-origin',
    cache: 'no-store',
    headers: { 'Content-Type': 'application/json', 'X-CT-Request': '1' },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(16000),
  })
  if (response.status === 401 && action !== 'login') {
    location.replace('#connexion')
    location.reload()
    throw Error('Session expirée.')
  }
  const result = await response.json()
  if (!response.ok) throw Error(result.error || 'Opération impossible. Réessayez.')
  return result
}
function Policy({ notice }: { notice: string }) {
  return (
    <details className="portal-policy">
      <summary>Données personnelles</summary>
      <p>{notice}</p>
      <p>
        Chaque ouverture du site incrémente un total quotidien, sans identifiant de visiteur. Les
        totaux et avis sont conservés au maximum 90 jours. Un cookie de session permet de rester
        connecté.
      </p>
      <p>
        Choisissez un pseudonyme. Le compte admin voit les identifiants, rôles, demandes et avis.
        Évitez les données personnelles dans les avis. Votre CV reste sur votre appareil.
      </p>
    </details>
  )
}
function Auth({ register, send, notice }: { register: boolean; send: Send; notice: string }) {
  return (
    <section className="portal-card auth">
      <span className="portal-kicker">Espace CandiTrack</span>
      <h1>{register ? 'Créer un compte' : 'Se connecter'}</h1>
      <p>
        {register
          ? 'Vous commencez comme étudiant. Vous pourrez demander un accès entreprise depuis votre compte.'
          : 'Retrouvez votre espace avec votre identifiant.'}
      </p>
      <form
        onSubmit={(e) => {
          const data = values(e)
          void send(register ? 'register' : 'login', data, '')
        }}
      >
        <label>
          Identifiant
          <input
            name="name"
            autoComplete="username"
            required
            minLength={3}
            maxLength={32}
            pattern="[a-zA-Z0-9][a-zA-Z0-9_.\-]{2,31}"
            aria-describedby="name-help"
          />
          <small id="name-help">
            3 à 32 caractères. Lettres sans accent, chiffres, point, tiret ou tiret bas.
          </small>
        </label>
        <label>
          Mot de passe
          <input
            type="password"
            name="password"
            autoComplete={register ? 'new-password' : 'current-password'}
            required
            minLength={15}
            maxLength={128}
            aria-describedby="password-help"
          />
          <small id="password-help">15 à 128 caractères. Utilisez un mot de passe unique.</small>
        </label>
        <button className="primary">
          {register ? 'Créer mon compte' : 'Se connecter'}{' '}
          <ArrowRight size={18} aria-hidden="true" />
        </button>
      </form>
      <a href={register ? '#connexion' : '#inscription'}>
        {register ? 'J’ai déjà un compte' : 'Créer un compte étudiant'}
      </a>
      <Policy notice={notice} />
    </section>
  )
}

function Account({ user, review, send }: { user: Member; review: Review | null; send: Send }) {
  const request = user.request
  return (
    <div className="portal-grid">
      {user.role === 'student' && (
        <section className="portal-card">
          <span className="portal-kicker">Accès entreprise</span>
          <h2>Publier des offres</h2>
          {request?.status === 'pending' ? (
            <p role="status">
              La demande pour {request.company} est en attente de validation. Votre rôle reste
              étudiant.
            </p>
          ) : (
            <>
              <p>
                {request?.status === 'rejected'
                  ? 'Votre demande a été refusée. Vérifiez vos informations avant de la renvoyer.'
                  : 'L’équipe vérifie votre entreprise avant d’autoriser la publication.'}
              </p>
              <form onSubmit={(e) => void send('request', values(e), 'Demande envoyée.')}>
                <label>
                  Nom de l’entreprise
                  <input name="company" minLength={2} maxLength={100} required />
                </label>
                <label>
                  Référence professionnelle vérifiable
                  <input
                    name="reference"
                    minLength={4}
                    maxLength={220}
                    placeholder="SIRET ou site officiel"
                    required
                  />
                </label>
                <button className="primary">Demander le statut entreprise</button>
              </form>
            </>
          )}
        </section>
      )}
      <section className="portal-card" key={review ? 'existing' : 'new'}>
        <span className="portal-kicker">Avis privé</span>
        <h2>Comment se passe votre recherche ?</h2>
        <p>Seule l’administration reçoit votre avis. Vous pouvez le modifier ou le retirer.</p>
        <form
          onSubmit={(e) => {
            const data = values(e)
            void send('review', { ...data, rating: Number(data.rating) }, 'Avis enregistré.')
          }}
        >
          <label>
            Note sur 5
            <select name="rating" defaultValue={review?.rating ?? ''} required>
              <option value="">Choisir une note</option>
              {[5, 4, 3, 2, 1].map((n) => (
                <option key={n} value={n}>
                  {n} / 5
                </option>
              ))}
            </select>
          </label>
          <label>
            Commentaire facultatif
            <textarea name="comment" rows={4} maxLength={1000} defaultValue={review?.comment} />
          </label>
          <button className="primary">
            {review ? 'Mettre à jour mon avis' : 'Envoyer mon avis'}
          </button>
        </form>
        {review && (
          <button
            className="secondary"
            onClick={() => void send('withdraw-review', {}, 'Avis retiré.')}
          >
            Retirer mon avis
          </button>
        )}
      </section>
    </div>
  )
}

function Company({ data, send }: { data: State; send: Send }) {
  return (
    <div className="portal-grid">
      <section className="portal-card">
        <span className="portal-kicker">{data.user?.request?.company}</span>
        <h2>Publier une offre d’alternance</h2>
        <form
          key={data.offers.length}
          onSubmit={(e) => void send('publish', values(e), 'Offre publiée auprès des étudiants.')}
        >
          <label>
            Intitulé du poste
            <input name="position" minLength={3} maxLength={100} required />
          </label>
          <div className="portal-pair">
            <label>
              Ville
              <input name="city" maxLength={90} required />
            </label>
            <label>
              Durée
              <input name="duration" placeholder="12 mois" maxLength={40} required />
            </label>
          </div>
          <label>
            Lieu de travail
            <select name="mode">
              {['Hybride', 'Sur site', 'Télétravail'].map((s) => (
                <option key={s}>{s}</option>
              ))}
            </select>
          </label>
          <label>
            Missions et modalités de candidature
            <textarea name="description" rows={5} minLength={20} maxLength={4000} required />
          </label>
          <label>
            Compétences séparées par une virgule
            <input name="skills" maxLength={450} required />
          </label>
          <button className="primary">Publier l’offre</button>
        </form>
      </section>
      <section className="portal-card">
        <h2>Mes offres ({data.offers.length})</h2>
        {!data.offers.length && <p>Votre première offre apparaîtra ici.</p>}
        {data.offers.map((o) => (
          <article key={o.id}>
            <h3>{o.position}</h3>
            <p>
              {o.city} · {o.mode} · {o.duration}
            </p>
            <p>{o.description}</p>
          </article>
        ))}
      </section>
    </div>
  )
}

function Admin({ data, send }: { data: State; send: Send }) {
  const [filter, set] = useState('')
  const [role, select] = useState('')
  const pending = data.users.filter((u) => u.request?.status === 'pending')
  const rows = data.users.filter(
    (u) =>
      (!role || u.role === role) &&
      (u.name + ' ' + (u.request?.company || ''))
        .toLowerCase()
        .includes(filter.trim().toLowerCase()),
  )
  const visits = data.traffic.reduce((s, t) => s + t.views, 0)
  const max = Math.max(1, ...data.traffic.map((t) => t.views))
  const mean = data.reviews.length
    ? (data.reviews.reduce((s, r) => s + r.rating, 0) / data.reviews.length).toLocaleString(
        'fr-FR',
        { maximumFractionDigits: 1 },
      ) + ' / 5'
    : '—'
  return (
    <>
      <div className="portal-metrics">
        {[
          { icon: ChartNoAxesColumn, label: 'Visites sur 30 jours', value: visits },
          { icon: Users, label: 'Comptes', value: data.users.length },
          { icon: BriefcaseBusiness, label: 'Offres publiées', value: data.offerCount },
          {
            icon: MessageSquare,
            label: 'Note moyenne · ' + data.reviews.length + ' avis',
            value: mean,
          },
        ].map(({ icon: Icon, label, value }) => (
          <div key={label}>
            <Icon size={20} aria-hidden="true" />
            <strong>{value}</strong>
            {label}
          </div>
        ))}
      </div>
      <div className="portal-grid">
        <section className="portal-card">
          <h2>Fréquentation</h2>
          <p>
            Ouvertures par jour, rechargements inclus. Les visiteurs uniques ne sont pas identifiés.
          </p>
          <div className="portal-bars" aria-hidden="true">
            {data.traffic.map((t) => (
              <i
                key={t.day}
                style={{ height: Math.max(2, (t.views / max) * 100) + '%' }}
                title={t.day + ' · ' + t.views}
              />
            ))}
          </div>
          <details>
            <summary>Détail des 30 derniers jours en UTC</summary>
            {data.traffic
              .slice()
              .reverse()
              .map((t) => (
                <p key={t.day}>
                  {t.day} · {t.views} visite(s)
                </p>
              ))}
          </details>
        </section>
        <section className="portal-card">
          <h2>Demandes entreprise ({pending.length})</h2>
          {!pending.length ? (
            <p>Aucune demande en attente.</p>
          ) : (
            <p>Vérifiez l’entreprise et le lien du demandeur avec celle-ci avant de valider.</p>
          )}
          {pending.map((m) => (
            <article key={m.id}>
              <h3>{m.request!.company}</h3>
              <p>
                {m.name} · {format(m.request!.submitted)}
              </p>
              <p>{m.request!.reference}</p>
              <div className="portal-actions">
                {[true, false].map((approve) => (
                  <button
                    key={String(approve)}
                    className={approve ? 'primary' : 'secondary'}
                    onClick={() =>
                      void send(
                        'decision',
                        { member: m.id, request: m.request!.id, approve },
                        approve ? 'Accès entreprise accordé.' : 'Demande refusée.',
                      )
                    }
                  >
                    {approve ? 'Accepter' : 'Refuser'}
                  </button>
                ))}
              </div>
            </article>
          ))}
        </section>
      </div>
      <section className="portal-card">
        <h2>Utilisateurs ({rows.length})</h2>
        <div className="portal-pair">
          <label>
            Rechercher
            <input
              type="search"
              placeholder="Identifiant ou entreprise"
              value={filter}
              onChange={(e) => set(e.target.value)}
            />
          </label>
          <label>
            Rôle
            <select value={role} onChange={(e) => select(e.target.value)}>
              <option value="">Tous les rôles</option>
              {Object.entries(roles).map(([v, label]) => (
                <option key={v} value={v}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {rows.map((m) => (
          <article className="portal-user" key={m.id}>
            <strong>{m.name}</strong>
            <span>{roles[m.role]}</span>
            <span>
              {m.request?.company || '—'}{' '}
              {m.request?.status === 'pending'
                ? '· En attente'
                : m.request?.status === 'rejected'
                  ? '· Refusée'
                  : ''}
            </span>
            <small>Inscrit le {format(m.created)}</small>
          </article>
        ))}
        {!rows.length && <p>Aucun compte correspondant.</p>}
      </section>
      <section className="portal-card">
        <h2>Avis des utilisateurs</h2>
        {!data.reviews.length && <p>Aucun avis reçu.</p>}
        {data.reviews.map((r, i) => (
          <article key={i}>
            <strong>{r.rating} / 5</strong> · {format(r.date)}
            <p>{r.comment || 'Sans commentaire'}</p>
          </article>
        ))}
      </section>
    </>
  )
}

export default function Portal({ route, children }: { route: string; children: ReactNode }) {
  const [state, set] = useState<State>()
  const [error, fail] = useState('')
  const [message, notify] = useState('')
  const [busy, wait] = useState(false)
  const queue = useRef(Promise.resolve())
  const revision = useRef(0)
  const starting = useRef(false)
  const user = state?.user
  const onAccount = route === '#compte' && user?.role !== 'admin'
  useEffect(() => {
    if (starting.current) return
    starting.current = true
    api('open')
      .then((s) => {
        set(s)
        revision.current = s.revision
      })
      .catch(() => fail('Connexion au serveur impossible.'))
    const restore = (event: PageTransitionEvent) => {
      if (event.persisted) location.reload()
    }
    window.addEventListener('pageshow', restore)
    return () => window.removeEventListener('pageshow', restore)
  }, [])
  useEffect(() => {
    if (!user) return
    const channel = new BroadcastChannel('ct-auth')
    channel.onmessage = () => location.reload()
    const timer = setInterval(() => {
      void api('session')
        .then((s) => {
          if (s.user?.id !== user.id || s.user?.role !== user.role) location.reload()
        })
        .catch(() => {})
    }, 60000)
    return () => {
      clearInterval(timer)
      channel.close()
    }
  }, [user?.id, user?.role])
  useEffect(() => {
    if (user?.role !== 'student' || route !== '#offres') return
    let active = true
    void api('catalog')
      .then((s) => {
        if (active) set((current) => (current ? { ...current, offers: s.offers } : current))
      })
      .catch(() => {
        if (active) fail('Actualisation des offres impossible. Rechargez la page.')
      })
    return () => {
      active = false
    }
  }, [route, user?.id, user?.role])
  useEffect(() => {
    fail('')
    notify('')
  }, [route])
  async function send(action: string, body: Body, message: string) {
    if (busy) return
    wait(true)
    fail('')
    notify('')
    try {
      await queue.current
      const result = await api(action, body)
      if (['logout', 'login', 'register'].includes(action)) {
        const channel = new BroadcastChannel('ct-auth')
        channel.postMessage('changed')
        channel.close()
      }
      if (action === 'logout') {
        location.replace('#connexion')
        location.reload()
        return
      }
      revision.current = result.revision
      set({ ...result, notice: state!.notice, local: state!.local })
      if (action === 'register' || action === 'login')
        location.hash = result.user?.role === 'student' ? 'espace' : 'gestion'
      notify(message)
    } catch (e) {
      fail(e instanceof Error ? e.message : 'Échec de la demande.')
    } finally {
      wait(false)
    }
  }
  function persist(data: Data) {
    notify('Sauvegarde en cours…')
    queue.current = queue.current
      .then(async () => {
        const result = await api('workspace', {
          ...data,
          jobs: data.jobs.map((j) => ({ ...j, offer: { id: j.offer.id } })),
          revision: revision.current,
        })
        revision.current = result.revision
        set((s) => (s ? { ...s, workspace: data, revision: result.revision } : s))
        notify('')
      })
      .catch((e) => {
        notify('')
        fail('Suivi non enregistré. ' + e.message)
      })
  }
  const logout = () => void send('logout', {}, '')
  if (!state)
    return (
      <div className="portal">
        <p role="status">{error || 'Chargement…'}</p>
        {error && (
          <button className="primary" onClick={() => location.reload()}>
            Réessayer
          </button>
        )}
      </div>
    )
  if (!user && !route) return <>{children}</>
  if (user?.role === 'student' && isWorkspaceRoute(route))
    return (
      <>
        {(error || message) && (
          <div className="save-notice" role="status">
            {error || message}
          </div>
        )}
        <Workspace
          key={user.id}
          route={route}
          account={{
            name: user.name,
            offers: state.offers,
            data: state.workspace,
            persist,
            logout,
          }}
        />
      </>
    )
  return (
    <div className="portal">
      <a
        href="#contenu"
        className="skip-link"
        onClick={(e) => {
          e.preventDefault()
          document.getElementById('contenu')?.focus()
        }}
      >
        Aller au contenu
      </a>
      <header>
        <a className="brand" href={user ? '#gestion' : '#'}>
          <img alt="" src={mark} />
          CandiTrack
        </a>
        {user ? (
          <div className="portal-actions">
            {user.role !== 'admin' && (
              <a href={onAccount ? (user.role === 'student' ? '#espace' : '#gestion') : '#compte'}>
                {onAccount ? 'Mon espace' : 'Mon compte et avis'}
              </a>
            )}
            <button onClick={logout}>
              <LogOut size={17} aria-hidden="true" />
              Déconnexion
            </button>
          </div>
        ) : (
          <a href="#">Accueil</a>
        )}
        <ThemeSwitch />
      </header>
      <main id="contenu" tabIndex={-1}>
        {state.local && <p className="portal-local">Test local · Données fictives uniquement</p>}
        {error && <p role="alert">{error}</p>}
        {message && (
          <p className="portal-success" role="status">
            <Check size={18} aria-hidden="true" />
            {message}
          </p>
        )}
        <fieldset disabled={busy}>
          {route === '#confidentialite' ? (
            <section className="portal-card">
              <h1>Confidentialité</h1>
              <Policy notice={state.notice} />
            </section>
          ) : !user ? (
            <Auth
              key={route}
              register={route === '#inscription'}
              send={send}
              notice={state.notice}
            />
          ) : (
            <>
              <div className="portal-title">
                <div>
                  <span className="portal-kicker">
                    <ShieldCheck size={16} aria-hidden="true" />
                    {roles[user.role]} · {user.name}
                  </span>
                  <h1>
                    {user.role === 'admin'
                      ? 'Administration'
                      : onAccount
                        ? 'Mon compte'
                        : user.role === 'company'
                          ? 'Espace entreprise'
                          : 'Mon espace étudiant'}
                  </h1>
                </div>
                <button
                  className="secondary"
                  onClick={() => void send('state', {}, 'Données actualisées.')}
                >
                  <RefreshCw size={16} aria-hidden="true" />
                  Actualiser
                </button>
              </div>
              {user.role === 'admin' ? (
                <Admin data={state} send={send} />
              ) : onAccount ? (
                <Account user={user} review={state.review} send={send} />
              ) : user.role === 'company' ? (
                <Company data={state} send={send} />
              ) : (
                <a href="#espace" className="primary">
                  Accéder à mon suivi
                </a>
              )}
              <Policy notice={state.notice} />
            </>
          )}
        </fieldset>
      </main>
    </div>
  )
}
