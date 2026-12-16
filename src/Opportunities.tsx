import { Suspense, lazy, useEffect, useState, useRef, type ChangeEvent } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BriefcaseBusiness,
  Check,
  ChevronRight,
  FileText,
  MapPin,
  Plus,
  Search,
  Sparkles,
  Upload,
  X,
} from 'lucide-react'
import { isExample, normalize, parseSkills, sample, type Offer } from './offers'
import { Company } from './Company'
import './opportunities.css'

const CvStudio = lazy(() => import('./CvStudio').then((m) => ({ default: m.CvStudio })))

type Props = {
  route: string
  tracked: (o: Offer) => boolean
  follow: (o: Offer) => void
  initial: Offer | null
  connected?: boolean
  catalog: Offer[]
  remember: (o: Offer) => void
  resetFilter: () => void
}

const blankOffer = (): Offer => ({
  id: 'custom',
  company: '',
  position: '',
  city: '',
  mode: '',
  duration: '',
  description: '',
  skills: [],
})

function UploadField({ label, receive }: { label: string; receive: (s: string) => void }) {
  const [msg, set] = useState('')
  const [busy, wait] = useState(false)
  const ref = useRef<HTMLInputElement>(null)

  async function handle(event: ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]
    if (!file) return
    event.target.value = ''
    wait(true)
    set('')
    try {
      const { readDocument } = await import('./cvFiles')
      receive(await readDocument(file))
      set('Texte importé. Vérifiez sa mise en page.')
    } catch (e) {
      set((e as Error).message)
    } finally {
      wait(false)
    }
  }

  return (
    <div className="upload-field">
      <input
        type="file"
        hidden
        ref={ref}
        aria-label={label}
        accept=".pdf,.docx,.txt"
        onChange={handle}
      />
      <button
        className="outline-btn"
        type="button"
        disabled={busy}
        onClick={() => ref.current?.click()}
      >
        <Upload size={16} aria-hidden="true" />
        {busy ? 'Lecture…' : label}
      </button>
      {msg && <small role="status">{msg}</small>}
    </div>
  )
}

export function Opportunities({
  route,
  tracked,
  follow,
  initial,
  catalog,
  connected,
  remember,
  resetFilter,
}: Props) {
  const [custom, setCustom] = useState(blankOffer)
  const [choice, choose] = useState(initial ?? catalog[0])
  const [available, onlyNew] = useState(false)
  const [search, query] = useState('')
  const [mode, setMode] = useState('')
  const [editing, change] = useState(false)
  const [cv, setCV] = useState('')
  const [generating, generate] = useState(false)

  const smart = route === '#smart-cv'
  // Prépare PDF.js pendant que la personne choisit son CV : l’aperçu s’affiche plus vite ensuite.
  useEffect(() => {
    if (!smart) return
    const timeout = setTimeout(() => {
      import('./cvFiles').then((m) => m.loadPDF()).catch(() => {})
    }, 400)
    return () => clearTimeout(timeout)
  }, [smart])
  const offers = catalog.filter(
    (o) =>
      (!available || !tracked(o)) &&
      (!mode || o.mode === mode) &&
      normalize([o.company, o.position, o.city, ...o.skills].join(' ')).includes(normalize(search)),
  )
  const selected = smart || editing ? choice : (offers.find((o) => o.id === choice.id) ?? offers[0])

  function adapt(o: Offer) {
    choose(o)
    change(false)
    generate(false)
    location.hash = 'smart-cv'
    window.scrollTo(0, 0)
  }

  function importOffer() {
    if (connected) return
    const candidate = {
      ...custom,
      id: crypto.randomUUID(),
      company: custom.company.trim(),
      position: custom.position.trim(),
      city: custom.city.trim(),
      skills: parseSkills(custom.description + ' ' + custom.position),
    }
    const existing = catalog.find(
      (o) =>
        o.company === candidate.company &&
        o.position === candidate.position &&
        o.description === candidate.description,
    )
    if (!existing) remember(candidate)
    query('')
    setMode('')
    onlyNew(false)
    setCustom(blankOffer())
    adapt(existing ?? candidate)
  }

  function own() {
    change(true)
    window.scrollTo(0, 0)
  }

  function track(o: Offer) {
    return tracked(o) ? (
      <a className="outline-btn" href="#candidatures" onClick={resetFilter}>
        <Check size={16} aria-hidden="true" />
        Suivie dans mes candidatures
      </a>
    ) : (
      <button type="button" className="outline-btn" onClick={() => follow(o)}>
        <Plus size={16} aria-hidden="true" />
        Ajouter à mes candidatures
      </button>
    )
  }

  const offerEditor = (
    <section className="panel offer-editor">
      <div className="op-row">
        <h2>Mon offre</h2>
        <button type="button" className="mini" aria-label="Fermer" onClick={() => change(false)}>
          <X size={20} aria-hidden="true" />
        </button>
      </div>
      <div className="op-fields">
        {(['position', 'company', 'city'] as const).map((field, i) => (
          <label key={field}>
            {['Intitulé du poste', 'Entreprise', 'Ville (facultatif)'][i]}
            <input
              maxLength={90}
              value={custom[field]}
              onChange={(e) => setCustom({ ...custom, [field]: e.target.value })}
            />
          </label>
        ))}
      </div>
      <label>
        Description du poste
        <textarea
          rows={7}
          maxLength={20000}
          placeholder="Collez les missions et les compétences demandées…"
          value={custom.description}
          onChange={(e) => setCustom({ ...custom, description: e.target.value })}
        />
      </label>
      <UploadField
        label="Importer une annonce"
        receive={(description) => setCustom((o) => ({ ...o, description }))}
      />
      <button
        type="button"
        className="primary"
        disabled={!custom.position.trim() || !custom.company.trim() || !custom.description.trim()}
        onClick={importOffer}
      >
        Ajouter aux offres et ouvrir Smart CV <ArrowRight size={17} aria-hidden="true" />
      </button>
    </section>
  )

  if (!smart) {
    return (
      <div className="opps" key="offers">
        <div className="intro">
          <div>
            <h1>Offres d’alternance</h1>
            <p>
              {connected
                ? 'Choisissez une offre publiée pour préparer votre candidature.'
                : 'Choisissez une annonce de démonstration ou importez la vôtre.'}
            </p>
          </div>
          {!connected && !editing && (
            <button type="button" className="primary" onClick={own}>
              <Plus size={18} aria-hidden="true" />
              Importer une offre
            </button>
          )}
        </div>
        {editing ? (
          offerEditor
        ) : (
          <>
            <div className="filterbar">
              <label>
                <Search size={18} aria-hidden="true" />
                <input
                  aria-label="Rechercher une offre"
                  type="search"
                  placeholder="Poste, mot-clé, ville…"
                  value={search}
                  onChange={(e) => query(e.target.value)}
                />
              </label>
              <select
                aria-label="Lieu de travail"
                value={mode}
                onChange={(e) => setMode(e.target.value)}
              >
                <option value="">Tous les modes de travail</option>
                {['Hybride', 'Sur site', 'Télétravail'].map((m) => (
                  <option key={m}>{m}</option>
                ))}
              </select>
            </div>
            <div className="offer-count">
              <strong role="status">
                {offers.length} offre{offers.length === 1 ? '' : 's'}
              </strong>
              <label>
                <input
                  type="checkbox"
                  checked={available}
                  onChange={(e) => onlyNew(e.target.checked)}
                />
                Masquer les offres suivies
              </label>
            </div>
            {selected ? (
              <div className="vacancies">
                <div className="offer-list">
                  {offers.map((o) => (
                    <button
                      type="button"
                      key={o.id}
                      aria-pressed={o === selected}
                      onClick={() => {
                        choose(o)
                        if (window.innerWidth < 900) {
                          requestAnimationFrame(() => {
                            const detail = document.getElementById('details')
                            detail?.focus({ preventScroll: true })
                            detail?.scrollIntoView({ block: 'start' })
                          })
                        }
                      }}
                    >
                      <Company offer={o} />
                      <span>
                        <strong>{o.position}</strong>
                        <small>
                          {o.company}
                          {o.city ? ' · ' + o.city : ''}
                        </small>
                        <small>
                          {connected || isExample(o)
                            ? o.mode + ' · ' + o.duration
                            : 'Offre importée'}
                        </small>
                      </span>
                      {tracked(o) ? (
                        <Check aria-label="Déjà suivie" className="tracked" size={18} />
                      ) : (
                        <ChevronRight size={16} aria-hidden="true" />
                      )}
                    </button>
                  ))}
                </div>
                <section
                  key={selected.id}
                  id="details"
                  tabIndex={-1}
                  className="panel offer-detail"
                >
                  <button
                    type="button"
                    className="back-results"
                    onClick={() => {
                      const result = document.querySelector<HTMLButtonElement>(
                        '.offer-list [aria-pressed=true]',
                      )
                      result?.focus({ preventScroll: true })
                      result?.scrollIntoView({ block: 'center' })
                    }}
                  >
                    <ArrowLeft size={15} aria-hidden="true" />
                    Retour aux offres
                  </button>
                  <div className="op-row">
                    <b>{selected.company}</b>
                    <span className="demo-tag">
                      {connected
                        ? 'Offre publiée'
                        : isExample(selected)
                          ? 'Offre fictive'
                          : 'Offre importée'}
                    </span>
                  </div>
                  <h2>{selected.position}</h2>
                  {connected || isExample(selected) ? (
                    <div className="op-meta">
                      <span>
                        <MapPin size={16} aria-hidden="true" />
                        {selected.city} · {selected.mode}
                      </span>
                      <span>
                        <BriefcaseBusiness size={16} aria-hidden="true" />
                        Alternance · {selected.duration}
                      </span>
                    </div>
                  ) : (
                    <p>{selected.city}</p>
                  )}
                  <h3>Vos missions</h3>
                  <p>{selected.description}</p>
                  {selected.skills.length > 0 && <h3>Compétences recherchées</h3>}
                  <div className="skill-tags">
                    {selected.skills.map((s) => (
                      <span key={s}>{s}</span>
                    ))}
                  </div>
                  <div className="op-buttons">
                    <button type="button" className="primary" onClick={() => adapt(selected)}>
                      <Sparkles size={17} aria-hidden="true" />
                      Adapter mon CV
                    </button>
                    {track(selected)}
                  </div>
                </section>
              </div>
            ) : (
              <div className="panel empty">
                Aucune offre ne correspond à ces filtres.{' '}
                <button
                  type="button"
                  onClick={() => {
                    query('')
                    setMode('')
                    onlyNew(false)
                  }}
                >
                  Tout afficher
                </button>
              </div>
            )}
          </>
        )}
      </div>
    )
  }

  if (generating && !editing) {
    return (
      <Suspense fallback={<div className="panel empty">Préparation de Smart CV…</div>}>
        <CvStudio
          key={choice.id}
          source={cv}
          offer={choice}
          back={() => generate(false)}
          track={track(choice)}
        />
      </Suspense>
    )
  }

  return (
    <div className="opps smart" key="cv">
      <div className="intro">
        <div>
          <h1>Smart CV</h1>
          <p>Vérifiez l’offre, puis importez votre CV ou essayez un exemple.</p>
        </div>
        <a href="#offres" className="outline-btn">
          <ArrowLeft size={16} aria-hidden="true" />
          Voir les offres
        </a>
      </div>
      {editing ? (
        offerEditor
      ) : (
        <div className="smart-layout">
          <section className="panel smart-body">
            <div className="op-row">
              <h2>Votre CV actuel</h2>
              <button type="button" className="example" onClick={() => setCV(sample)}>
                Utiliser un exemple
              </button>
            </div>
            <div className="cv-import">
              <FileText size={28} aria-hidden="true" />
              <UploadField label="Importer mon CV" receive={setCV} />
              <small>PDF texte, DOCX ou TXT · 8 Mo maximum · Traitement 100 % local</small>
            </div>
            <label>
              Texte du CV
              <textarea
                value={cv}
                rows={7}
                maxLength={40000}
                placeholder="Collez votre CV ici, avec votre nom sur la première ligne."
                onChange={(e) => setCV(e.target.value)}
              />
            </label>
            <button
              type="button"
              className="primary"
              disabled={!cv.trim()}
              onClick={() => {
                generate(true)
                window.scrollTo(0, 0)
              }}
            >
              <Sparkles size={17} aria-hidden="true" />
              Générer mon CV
            </button>
          </section>
          <aside className="panel offer-detail target-offer" aria-label="Offre ciblée">
            <span className="demo-tag">
              {connected ? 'Offre publiée' : isExample(choice) ? 'Offre fictive' : 'Offre importée'}
            </span>
            <h2>{choice.position}</h2>
            <p>
              {choice.company}
              {choice.city ? ' · ' + choice.city : ''}
            </p>
            <details className="missions">
              <summary>Relire les missions</summary>
              <p className="description">{choice.description}</p>
            </details>
            <label>
              Choisir une offre
              <select
                value={choice.id}
                onChange={(e) => choose(catalog.find((o) => o.id === e.target.value)!)}
              >
                {catalog.map((o) => (
                  <option value={o.id} key={o.id}>
                    {o.company} · {o.position}
                  </option>
                ))}
              </select>
            </label>
            {!connected && (
              <button type="button" className="example" onClick={own}>
                Importer une autre offre
              </button>
            )}
            <div className="op-buttons">{track(choice)}</div>
          </aside>
        </div>
      )}
    </div>
  )
}
