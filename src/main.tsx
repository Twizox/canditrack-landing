import { useEffect, useRef, useState, type FormEvent } from 'react'
import { createRoot } from 'react-dom/client'
import { ArrowRight, ArrowUpRight, BellRing, Check, CircleCheck, FolderOpen, LockKeyhole, Quote, Sparkles, UserRound, X } from 'lucide-react'
import './fonts.css'
import './styles.css'
import mark from './mark.svg'
import { SkipLink, ThemeSwitch } from './Appearance'
import { Workspace, routes } from './Workspace'
import './interface.css'
import './theme.css'
import protocol from './protocol.json'
import config from './validation.json'

const [first, ...others] = protocol.questions
// Met en valeur la fin de la question. Si la formulation change, le titre reste affiché en entier.
const highlight = first.title.lastIndexOf('30 derniers')
const address = import.meta.env.SSR ? new URL('http://localhost/') : location
const campaign = new URLSearchParams(address.search).get('utm_source') ?? 'direct'
const source = protocol.sources.includes(campaign) ? campaign : 'direct'
const localTest = !import.meta.env.SSR && import.meta.env.DEV && import.meta.env.VITE_LOCAL_TEST === 'yes' && address.hostname === '127.0.0.1'
const live = import.meta.env.VITE_RELEASE === 'yes' && !['#equipe','#apercu'].includes(address.hash)
const collecting = live || localTest
const shortcut = !collecting && address.hash !== '#equipe'
const key = 'ct:visit:'+config.start
function previousVisit(){
  if(collecting) try {
    const id = localStorage.getItem(key)
    const answer = localStorage.getItem(key+':answer')
    if(id && answer && first.answers.includes(answer)) return {id,answer}
  } catch { /* La question reste affichée si le stockage est indisponible. */ }
  return {id:'',answer:''}
}
const benefits = [
  { icon: Sparkles, name: 'Adapter mon CV', text: 'Mettez en avant les compétences de votre CV qui correspondent au poste.' },
  { icon: FolderOpen, name: 'Suivre mes candidatures', text: 'Retrouvez l’offre, vos notes et le statut de chaque candidature.' },
  { icon: BellRing, name: 'Prévoir mes relances', text: 'Fixez une date pour chaque action et repérez vos prochains entretiens.' },
]

async function post(path: string, data: object) {
  const api = localTest ? 'http://127.0.0.1:8787' : config.api
  const response = await fetch(api + '/' + path, {
    method: 'POST', credentials: 'omit', cache: 'no-store', redirect: 'error',
    headers: {'Content-Type':'application/json'}, body: JSON.stringify(data),
    signal: AbortSignal.timeout(12000),
  })
  if (!response.ok || (await response.json()).ok !== true) throw new Error()
}

function Privacy() {
  return <details>
    <summary><LockKeyhole size={15}/> Données personnelles</summary>
    {live ? <div className="notice">
      <p>Responsable du traitement — {config.controller}. <a href={config.contactUrl}>Contacter le responsable <ArrowUpRight size={14}/></a></p>
      <p>{config.purpose} {config.basis}</p><p>{config.countingNotice}</p>
      <p>{config.recipients} {config.retention}</p><p>{config.rights}</p>
    </div> : <p className="notice">{localTest ? 'Essai technique enregistré dans la base locale de simulation.' : 'Cette démonstration n’envoie et n’enregistre aucune réponse. La liste d’attente est encore fermée.'}</p>}
  </details>
}

function Signup({id, answer, close}: {id:string,answer:string,close:()=>void}) {
  const [status,set] = useState<'idle'|'pending'|'done'|'error'>('idle')
  const [errors,report]=useState<Record<string,string>>({})
  const invalid=(name:string)=>errors[name]?{'aria-invalid':true,'aria-describedby':'error-'+name}:{}
  function clear(name:string){
    report(previous=>{const next={...previous};delete next[name];return next})
  }
  async function submit(event:FormEvent<HTMLFormElement>) {
    event.preventDefault()
    if (status === 'pending') return
    const form=event.currentTarget
    const values = new FormData(form)
    const problems:Record<string,string>={}
    for(const name of ['q2','q3','email']){
      const field=form.elements.namedItem(name) as HTMLSelectElement|HTMLInputElement
      if(!field.validity.valid)problems[name]=name==='email'?'Indiquez une adresse complète au format nom@domaine.fr.':'Choisissez une réponse dans cette liste.'
    }
    report(problems)
    if(Object.keys(problems).length){
      const field=form.elements.namedItem(Object.keys(problems)[0]) as HTMLElement
      requestAnimationFrame(()=>field.focus())
      return
    }
    set('pending')
    try {
      if (collecting) await post('signup', {id, answer, method:values.get('q2'),time:values.get('q3'),
        email: String(values.get('email')).trim(), recontact:values.has('recontact')})
      set('done')
      requestAnimationFrame(()=>document.querySelector<HTMLElement>('.done')?.focus())
    } catch { set('error') }
  }
  return <>
    <button className="close" type="button" aria-label="Fermer" onClick={close}><X size={21}/></button>
    {status==='done' ? <div role="status" tabIndex={-1} className="done">
      <CircleCheck size={42}/><h2>{live ? 'Merci pour votre réponse !' : 'Aperçu terminé'}</h2>
      <p>{live ? 'Votre demande a bien été prise en compte.' : localTest ? 'Simulation enregistrée localement.' : 'Aucune donnée n’a été envoyée. La liste d’attente est encore fermée.'}</p>
    </div> :
    <form noValidate onSubmit={submit}>
      <p className="step">Étape 2 sur 2</p><h2 tabIndex={-1}>Liste d’attente</h2>
      {Object.keys(errors).length>0&&<p role="alert">Vérifiez les champs signalés ci-dessous.</p>}
      <p className="form-note">Tous les champs sont obligatoires sauf indication contraire.</p>
      {!live && <p className="demo">Simulation uniquement. Utilisez une adresse fictive.</p>}
      <p className="recap"><Check size={18}/><span>{first.title} <strong>{answer}</strong></span></p>
      {others.map((q,i)=><label key={q.title}>{q.title}
        <select name={'q'+(i+2)} defaultValue="" required {...invalid('q'+(i+2))} onChange={e=>clear(e.target.name)}>
          <option value="" disabled>Choisissez une réponse</option>
          {q.answers.map(item=><option key={item}>{item}</option>)}
        </select>
        {errors['q'+(i+2)]&&<span className="field-error" id={'error-q'+(i+2)}>{errors['q'+(i+2)]}</span>}
      </label>)}
      <label>Adresse e-mail <span className="form-note">(format nom@domaine.fr)</span><input name="email" type="email" autoComplete="email" required maxLength={254} pattern=".+@.+[.].+" placeholder="Votre adresse e-mail" {...invalid('email')} onChange={()=>clear('email')}/>
        {errors.email&&<span className="field-error" id="error-email">{errors.email}</span>}
      </label>
      <label className="opt"><input type="checkbox" name="recontact"/>J’accepte d’être recontacté(e) pour un entretien sur le projet (facultatif).</label>
      <Privacy/>
      {status==='error' && <p role="alert">Envoi non confirmé. Vérifiez votre connexion et réessayez.</p>}
      <button className="primary" disabled={status==='pending'}>{status==='pending'?'Envoi en cours…':'Rejoindre la liste d’attente'} <ArrowRight/></button>
    </form>}
  </>
}

export function App(){
  const [route,go] = useState(address.hash)
  useEffect(()=>{
    const change = () => {
      go(location.hash)
      window.scrollTo(0,0)
      requestAnimationFrame(()=>document.querySelector<HTMLElement>('#contenu h1')?.focus({preventScroll:true}))
    }
    window.addEventListener('hashchange',change)
    return () => window.removeEventListener('hashchange',change)
  },[])
  if(import.meta.env.VITE_RELEASE !== 'yes' && !localTest && routes.some(r=>r.path===route))
    return <Workspace route={route}/>
  return <Landing/>
}

function Landing(){
  const [previous] = useState(previousVisit)
  const [seen,show] = useState(shortcut || !!previous.answer)
  const [answer, choose] = useState(previous.answer)
  const [busy,wait] = useState(false)
  const [error,fail] = useState(false)
  const [opened,open] = useState(false)
  const dialog = useRef<HTMLDialogElement>(null)
  const visitor = useRef(previous.id)
  const title = useRef<HTMLHeadingElement>(null)
  async function qualify(value:string) {
    if (busy) return
    wait(true)
    fail(false)
    try {
      if (collecting) {
        const id = localStorage.getItem(key) || crypto.randomUUID()
        localStorage.setItem(key,id)
        visitor.current = id
        await post('visit',{id,answer:value,source})
        localStorage.setItem(key+':answer',value)
      }
      choose(value)
      show(true)
      requestAnimationFrame(()=>{window.scrollTo(0,0);title.current?.focus({preventScroll:true})})
    } catch {fail(true)} finally { wait(false) }
  }
  function join(){
    open(true)
    dialog.current?.showModal()
    requestAnimationFrame(()=>dialog.current?.querySelector('h2')?.focus())
  }
  return <div className="shell">
    <SkipLink/>
    <header className="flex items-center justify-between">
      <div className="brand flex items-center"><img src={mark} alt="" width={41} height={41}/>CandiTrack</div>
      <div className="header-tools">
        <ThemeSwitch/>
      {import.meta.env.VITE_RELEASE !== 'yes' && !localTest && shortcut ?
        <a href="#espace" className="candidate-link"><UserRound size={17}/> Espace candidat</a> :
        <span className="state flex items-center gap-2"><i/> {live?'En conception':'Démonstration'}</span>}
      </div>
    </header>
    <main id="contenu" tabIndex={-1}>
      <div className={'hero '+(seen?'':'gate')}>
        <div className="copy">
          <div className="eyebrow"><span/> {seen?'Recherche d’alternance':'Projet étudiant'}</div>
          {seen ? <>
            <h1 ref={title} tabIndex={-1}>Moins de temps à préparer vos candidatures, <em>plus de temps pour trouver votre alternance.</em></h1>
            <p className="lead">Adaptez votre CV à chaque offre, suivez vos candidatures et retrouvez les entreprises à relancer.</p>
            <button type="button" className="primary" onClick={join}>Rejoindre la liste d’attente <ArrowRight size={21}/></button>
          </> : <>
            <h1 tabIndex={-1}>{highlight<0 ? first.title : <>{first.title.slice(0,highlight)}<em>{first.title.slice(highlight).replace(/ \?$/,'\u00a0?')}</em></>}</h1>
            <div className="flex gap-3 choices" role="group" aria-label={first.title}>
              {first.answers.map((value,i)=><button type="button" key={value} disabled={busy} onClick={()=>qualify(value)} className={i?'secondary':'primary'}>{value} <ArrowRight size={19}/></button>)}
            </div>
            {live && <p className="info">{config.countingNotice}</p>}
            {error && <p role="alert">Impossible d’enregistrer votre réponse. Vérifiez la connexion et l’accès au stockage de votre navigateur, puis réessayez.</p>}
          </>}
        </div>
        <div className="desk-photo" aria-hidden="true"/>
      </div>
      {seen && <>
        <ul className="benefits grid md:grid-cols-3">
          {benefits.map(({icon:Icon,name,text})=><li key={name}>
            <div className="symbol"><Icon strokeWidth={1.85}/></div>
            <div><h2>{name}</h2><p>{text}</p></div>
          </li>)}
        </ul>
        {live && config.verbatimApproved && config.quote.trim() && config.attribution.trim() && (
          <aside className="evidence"><Quote size={22} aria-hidden="true"/>
            <blockquote>« {config.quote} » <cite>— {config.attribution}</cite></blockquote>
          </aside>
        )}
      </>}
    </main>
    <footer><span>CandiTrack · Projet étudiant en cours de conception</span><Privacy/></footer>
    <dialog aria-label="Inscription à la liste d’attente" ref={dialog} onClose={()=>open(false)}>
      {opened && (answer ? <Signup id={visitor.current} answer={answer} close={()=>dialog.current?.close()}/> :
        <div>
          <button className="close" type="button" aria-label="Fermer" onClick={()=>dialog.current?.close()}><X size={21}/></button>
          <p className="step">Étape 1 sur 2</p><h2 tabIndex={-1}>{first.title}</h2>
          <div className="flex gap-3 choices">{first.answers.map(value=>
            <button type="button" key={value} className={value==='Oui'?'primary':'secondary'} onClick={()=>{choose(value);requestAnimationFrame(()=>dialog.current?.querySelector('h2')?.focus())}}>{value}</button>
          )}</div>
        </div>)}
    </dialog>
  </div>
}
if (!import.meta.env.SSR) createRoot(document.getElementById('root')!).render(<App/>)
