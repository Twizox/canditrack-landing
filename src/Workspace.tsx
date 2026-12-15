import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, BriefcaseBusiness, CalendarDays, Check, ChevronRight, LayoutDashboard, LogOut, Pencil, Plus, Search, X, Clock3, ListChecks, RotateCcw, Send, Video } from 'lucide-react'
import { Company } from './Company'
import { ResponsivePanels, SkipLink, ThemeSwitch } from './Appearance'
import mark from './mark.svg'
import './workspace.css'
import { SearchCheck, Sparkles } from 'lucide-react'
import { Opportunities } from './Opportunities'
import { examples as catalog, type Offer } from './offers'

export const routes = [
  { path:'#espace', name:'Vue d’ensemble', short:'Accueil', icon:LayoutDashboard },
  { path:'#offres', name:'Offres', short:'Offres', icon:SearchCheck },
  { path:'#smart-cv', name:'Smart CV', short:'CV', icon:Sparkles },
  { path:'#candidatures', name:'Candidatures', short:'Suivi', icon:BriefcaseBusiness },
  { path:'#actions', name:'Actions', short:'Actions', icon:ListChecks },
  { path:'#entretiens', name:'Entretiens', short:'Agenda', icon:CalendarDays },
]
const stages = ['À préparer','Envoyée','Relancée','Entretien','Offre reçue','Terminée'] as const
type Job = {id:string, company:string, position:string, city:string, stage:number, date:string, meeting:string, notes:string, offer:Offer}
type Task = {id:string, job:string, title:string, due:string, done:boolean}
type Data = {jobs:Job[],tasks:Task[]}
type Modal = {type:'job',job:Job}|{type:'task',task:Task}|{type:'reset'}
const storage = 'ct:demo:v2'
const today = (n=0) => {
  const d = new Date()
  d.setDate(d.getDate()+n)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
const pretty = (date:string) => date===today()?'Aujourd’hui':date===today(1)?'Demain':
  new Date(date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:date.slice(0,4)!==today().slice(0,4)?'numeric':undefined})
const uuid = () => crypto.randomUUID()
const fromOffer = (offer:Offer):Job=>({id:uuid(),company:offer.company,position:offer.position,city:offer.city,offer,stage:0,date:today(),meeting:'',notes:''})
function examples():Data {
  const jobs = ['design','cloud','project','marketing','rh'].map((offerId,i)=>({
    ...fromOffer(catalog.find(o=>o.id===offerId)!),id:String(i),stage:[3,1,0,2,3][i],
    date:today(-[6,8,1,13,5][i]),meeting:i===0?today(1)+'T10:30':i===4?today(5)+'T14:00':'',
    notes:i===0?'Visio avec l’équipe design. Préparer deux projets du portfolio.':''
  }))
  const tasks = ['Relancer le recruteur','Préparer mon portfolio','Adapter mon CV à l’offre','Confirmer le créneau','Envoyer un mail de suivi'].map((title,i)=>({
    id:String(i),job:String([1,0,2,4,3][i]),title,due:today([0,0,1,3,-1][i]),done:i===4
  }))
  return {jobs,tasks}
}
function restore():Data {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storage) || 'null')
    if(Array.isArray(saved?.jobs) && Array.isArray(saved?.tasks) && saved.jobs.every((j:Job)=>j.offer?.id)) return saved
  } catch { /* Stockage indisponible, la démo reste utilisable. */ }
  return examples()
}
function Pop({children,close,title}:{children:ReactNode,close:()=>void,title:string}){
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{
    const trigger=document.activeElement
    const dialog=ref.current
    dialog?.showModal()
    return ()=>{
      dialog?.close()
      if(trigger instanceof HTMLElement && trigger.isConnected) trigger.focus({preventScroll:true})
    }
  },[])
  return <dialog className="editor" ref={ref} onClose={close} aria-label={title}>
    <button className="close" type="button" aria-label="Fermer" onClick={close}><X size={20}/></button>
    <h2>{title}</h2>{children}
  </dialog>
}
function Badge({stage}:{stage:number}){
  return <span className={'badge s'+stage}><i/>{stages[stage]}</span>
}
export function Workspace({route}:{route:string}){
  const [{jobs,tasks},save] = useState(restore)
  const [modal,edit] = useState<Modal|null>(null)
  const [filter,filterBy] = useState('active')
  const [query,search] = useState('')
  const [done,completed] = useState(false)
  const [notice,notify]=useState<{text:string,undo?:Task}|null>(null)
  useEffect(()=>{
    if(!notice || notice.undo) return
    const timer=window.setTimeout(()=>notify(null),4500)
    return ()=>window.clearTimeout(timer)
  },[notice])
  function toggle(t:Task){
    requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.feedback-inline button')?.focus())
    save({jobs,tasks:tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x)})
    notify({text:t.done?'Action rouverte':'Action terminée',undo:t})
  }
  function undo(t:Task){
    save({jobs,tasks:tasks.map(x=>x.id===t.id?{...x,done:t.done}:x)})
    notify({text:'Modification annulée'})
    requestAnimationFrame(()=>document.getElementById('task-'+t.id)?.focus())
  }
  const [temporary,warn] = useState(false)
  const [target,setTarget] = useState<Offer|null>(null)
  const opportunities=route==='#offres'||route==='#smart-cv'
  const [imported,addOffers]=useState<Offer[]>(()=>{
    try {return JSON.parse(sessionStorage.getItem('ct:offers:v2')||'[]')} catch {return []}
  })
  const allOffers=[...new Map([...catalog,...imported,...jobs.map(j=>j.offer)].map(o=>[o.id,o])).values()]
  function remember(o:Offer){
    const next=[o,...imported.filter(x=>x.id!==o.id)]
    addOffers(next)
    try {sessionStorage.setItem('ct:offers:v2',JSON.stringify(next))} catch {warn(true)}
  }
  const tracked=(o:Offer)=>jobs.some(j=>j.offer.id===o.id)
  function follow(o:Offer){
    if(tracked(o)||!allOffers.some(x=>x.id===o.id))return
    const job=fromOffer(o)
    notify({text:'Candidature ajoutée au suivi'})
    save({jobs:[job,...jobs],tasks:[{id:uuid(),job:job.id,title:'Finaliser ma candidature',due:today(),done:false},...tasks]})
    filterBy('active')
    search('')
  }
  const home=route==='#espace', list=route==='#candidatures', actions=route==='#actions'
  const current = routes.find(r=>r.path===route)!
  useEffect(()=>{
    try {sessionStorage.setItem(storage,JSON.stringify({jobs,tasks}))} catch {warn(true)}
  },[jobs,tasks])
  useEffect(()=>{
    if(route==='#actions')completed(false)
    notify(null)
    document.title=current.name+' · CandiTrack'
    edit(null)
    return ()=>{document.title='CandiTrack · Projet étudiant'}
  },[route,current.name])
  const active = jobs.filter(j=>j.stage!==5)
  const meetings=active.filter(j=>j.stage===3 && j.meeting).sort((a,b)=>a.meeting.localeCompare(b.meeting))
  const upcoming=meetings.filter(j=>new Date(j.meeting).getTime()>=Date.now())
  const ordered=tasks.filter(t=>active.some(j=>j.id===t.job)).sort((a,b)=>a.due.localeCompare(b.due))
  const pending=ordered.filter(t=>!t.done)
  const dueCount=pending.filter(t=>t.due<=today()).length
  const shown=home?active.slice(0,5):jobs.filter(j=>
    (filter==='all'||(filter==='active'?j.stage!==5:String(j.stage)===filter)) &&
    [j.company,j.position,j.city].join(' ').toLowerCase().includes(query.trim().toLowerCase()))
  const close=()=>edit(null)
  const openJob=(job:Job)=>edit({type:'job',job})
  const openTask=(job=active[0]?.id)=>edit({type:'task',task:{id:uuid(),title:'',job,due:today(),done:false}})
  function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(!modal) return
    const values=new FormData(e.currentTarget)
    const field=(name:string)=>String(values.get(name)??'').trim()
    if(modal.type==='job'){
      const j={...modal.job,date:field('date'),notes:field('notes'),meeting:field('meeting')}
      const nextTasks=field('next') && j.stage!==5 ? [{id:uuid(),job:j.id,title:field('next'),due:field('due')||today(),done:false},...tasks] : tasks
      save({jobs:jobs.map(x=>x.id===j.id?j:x),tasks:nextTasks})
    }else if(modal.type==='task'){
      const t={...modal.task,title:field('title'),job:field('job'),due:field('due')}
      if(!t.title || !t.job) return
      save({jobs,tasks:tasks.some(x=>x.id===t.id)?tasks.map(x=>x.id===t.id?t:x):[t,...tasks]})
      completed(t.done)
    }else {save(examples());addOffers([]);try{sessionStorage.removeItem('ct:offers:v2')}catch{warn(true)}setTarget(null);location.hash='espace'}
    notify({text:modal.type==='job'?'Candidature mise à jour':modal.type==='task'?'Action enregistrée':'Démo réinitialisée'})
    if(modal.type==='job'){filterBy(modal.job.stage===5?'all':'active');search('')}
    close()
  }
  const taskRows = (items:Task[])=>items.length?items.map(t=>{
    const job=jobs.find(j=>j.id===t.job)!
    return <div key={t.id} className={'task-line '+(t.done?'finished':'')}>
      <input id={'task-'+t.id} type="checkbox" checked={t.done} aria-label={t.title} onChange={()=>toggle(t)}/>
      <button onClick={()=>edit({type:'task',task:t})}>
        <strong>{t.title}</strong><small>{job.company} <span>·</span> <time dateTime={t.due} className={t.due<=today()&&!t.done?'urgent':''}>{!t.done&&t.due<today()?'En retard · ':''}{pretty(t.due)}</time></small>
      </button>
      <button aria-label={'Modifier '+t.title} className="mini" onClick={()=>edit({type:'task',task:t})}><Pencil size={15}/></button>
    </div>
  }):<p className="empty">{done&&actions?'Aucune action terminée.':'Tout est à jour !'}</p>
  const meetingRows=(items:Job[])=>items.length?items.map(j=>
    <button key={j.id} className="meeting-line" onClick={()=>openJob(j)}>
      <span className="day">{j.meeting.slice(8,10)}<small>{new Date(j.meeting).toLocaleDateString('fr-FR',{month:'short'})}</small></span>
      <span><strong>{j.company}</strong><small>{j.position}</small><small><Clock3 size={13}/>{pretty(j.meeting.slice(0,10))} à {j.meeting.slice(11,16)}</small></span>
      <ChevronRight size={17}/>
    </button>):<p className="empty">Aucun entretien prévu.</p>
  const selected = modal?.type==='job'?modal.job:null
  const task=modal?.type==='task'?modal.task:null
  return <div className="workspace">
    <SkipLink/>
    <aside className="rail" aria-label="Menu du compte">
      <a className="brand flex items-center" href="#"><img alt="" src={mark}/>CandiTrack</a>
      <nav aria-label="Espace candidat">{routes.map(r=><a key={r.path} href={r.path} aria-label={r.name===r.short?undefined:r.short+' – '+r.name} onClick={()=>{if(r===current)window.scrollTo(0,0)}} aria-current={r===current?'page':undefined}>
        <r.icon size={19}/><span className="full-label">{r.name}</span><span className="short-label">{r.short}</span>{r.path==='#actions'&&pending.length>0&&<b>{pending.length}<span className="sr-only"> à faire</span></b>}
      </a>)}</nav>
      <div className="rail-end">
        <button onClick={()=>edit({type:'reset'})}><RotateCcw size={16}/>Réinitialiser la démo</button>
        <a href="#"><LogOut size={17}/>Retour au site</a>
      </div>
    </aside>
    <div className="desk" id="contenu" tabIndex={-1} role="main">
      <div className="desk-top">
        <div className="profile-tools"><ThemeSwitch/><span className="profile"><b>CM</b><span>Camille Martin<small>Profil de démonstration</small></span></span></div>
        <span className="today"><CalendarDays size={16}/>{new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</span>
      </div>
      {opportunities ? <Opportunities route={route} initial={target} catalog={allOffers} remember={remember} tracked={tracked} follow={follow} resetFilter={()=>{filterBy('all');search('')}}/> : <>
      <div key={route} className={home?'intro welcome':'intro'}>
        {home&&<div className="week">
          <p className="week-title">Actions des 7 prochains jours</p>
          <ol>{Array.from({length:7},(_,i)=>{
            const date=today(i)
            const count=pending.filter(t=>t.due===date).length
            const day=new Date(date+'T12:00')
            return <li key={date} aria-current={i===0?'date':undefined}>
              <time dateTime={date}><span>{day.toLocaleDateString('fr-FR',{weekday:'short'}).replace('.','')}</span><b>{day.getDate()}</b></time>
              <span className="week-count">{count||'–'}<span className="sr-only">{count===0?' aucune action':count===1?' action':' actions'}</span></span>
            </li>
          })}</ol>
        </div>}
        <div><h1 tabIndex={-1}>{home?'Bonjour, Camille !':current.name}</h1>
          <p>{home?(dueCount?dueCount+(dueCount===1?' action à traiter':' actions à traiter')+' aujourd’hui.':'Vous êtes à jour pour aujourd’hui.') :
            list?'Suivez chaque candidature et préparez la prochaine étape.':actions?'Vos tâches, par ordre d’échéance.':'Pour programmer un rendez-vous, passez la candidature au statut « Entretien ».'}</p>
        </div>
        {actions&&active.length>0&&<button className="primary" onClick={()=>openTask()}><Plus size={19}/>Nouvelle action</button>}
        {(home||list)&&<a className="primary" href="#offres">Voir les offres <ArrowRight size={17}/></a>}
        {route==='#entretiens'&&<a className="outline-btn" href="#candidatures">Gérer depuis mes candidatures</a>}
      </div>
      {home && <div className="totals">
        {[
          {to:'#candidatures',icon:Send,n:active.length,label:'Candidatures en cours'},
          {to:'#actions',icon:ListChecks,n:pending.length,label:'Actions à faire'},
          {to:'#entretiens',icon:Video,n:upcoming.length,label:'Entretiens à venir'},
        ].map(t=><a href={t.to} key={t.to} onClick={()=>{filterBy('active');search('')}}><span><t.icon size={23}/></span><div><b key={t.n}>{t.n}</b><small>{t.label}</small></div><ChevronRight size={17}/></a>)}
      </div>}
      <div key={'board'+route} className={home?'board':'board solo'}>
        <ResponsivePanels breakpoint={800}>
        {(home||list)&&<section className="panel applications">
          <div className="panel-title"><h2>{home?'Candidatures en cours':'Mes candidatures'}</h2>{home&&<a href="#candidatures" aria-label="Tout voir – candidatures en cours" onClick={()=>{filterBy('active');search('')}}>Tout voir <ArrowRight size={15}/></a>}</div>
          {list&&<div className="filterbar">
            <label><Search size={17}/><span>Recherche</span><input aria-label="Recherche par poste, entreprise ou ville" type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Poste, entreprise, ville…"/></label>
            <select aria-label="Filtrer par statut" value={filter} onChange={e=>filterBy(e.target.value)}><option value="active">En cours</option><option value="all">Tous les statuts</option>{stages.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>
          </div>}
          {shown.map(j=><button key={j.id} className="job-line" onClick={()=>openJob(j)}>
            <Company offer={j.offer}/><span><strong>{j.position}</strong><small>{j.company}{j.city?' · '+j.city:''}</small></span>
            <Badge stage={j.stage}/>{list&&<time>{pretty(j.date)}</time>}<ChevronRight size={17}/>
          </button>)}
          {!shown.length&&<div className="empty">Aucune candidature à afficher. {list&&(query||filter!=='all')?
            <button className="example" onClick={()=>{filterBy('all');search('')}}>Tout afficher</button>:<a className="example" href="#offres">Voir les offres</a>}</div>}
        </section>}
        <div className="sidepanels">
          {(home||actions)&&<section className="panel">
            <div className="panel-title"><h2>Mes actions</h2>{home?<a href="#actions" aria-label="Tout voir – mes actions">Tout voir <ArrowRight size={15}/></a>:null}</div>
            {home&&ordered.length>0&&<div className="day-progress">
              <span>Actions terminées</span><span>{ordered.length-pending.length} sur {ordered.length}</span>
              <div><i style={{width:100*(1-pending.length/ordered.length)+'%'}}/></div>
            </div>}
            {actions&&<div className="tabs"><button aria-pressed={!done} onClick={()=>completed(false)}>À faire ({pending.length})</button><button aria-pressed={done} onClick={()=>completed(true)}>Terminées ({ordered.length-pending.length})</button></div>}
            <div className="feedback feedback-inline" role="status">{notice?.undo&&<div>
              <Check size={18}/>{notice.text}
              <button onClick={()=>{if(notice.undo)undo(notice.undo)}}>Annuler</button>
              <button onClick={()=>{
                notify(null)
                const next=document.querySelector<HTMLElement>('.task-line input')??document.querySelector<HTMLElement>('.sidepanels .panel-title a, .tabs button')
                next?.focus()
              }} aria-label="Fermer la notification"><X size={15}/></button>
            </div>}</div>
            {taskRows(home?pending.slice(0,3):ordered.filter(t=>t.done===done))}
          </section>}
          {(home||route==='#entretiens')&&<section className="panel">
            <div className="panel-title"><h2>{home?'Prochain entretien':'À venir'}</h2>{home&&<a href="#entretiens" aria-label="Tous les entretiens"><ArrowRight size={17}/></a>}</div>
            {meetingRows(home?upcoming.slice(0,1):upcoming)}
          </section>}
          {route==='#entretiens'&&meetings.length>upcoming.length&&<section className="panel"><div className="panel-title"><h2>Passés</h2></div>{meetingRows(meetings.filter(j=>!upcoming.includes(j)))}</section>}
        </div>
        </ResponsivePanels>
      </div>
      </>}
      <p className="session-note">{temporary?'Les modifications seront perdues au rechargement.':'Démo locale · Vos candidatures restent dans cet onglet. Téléchargez votre CV avant de quitter Smart CV.'}</p>
      <div className="mobile-tools"><button onClick={()=>edit({type:'reset'})}>Réinitialiser la démo</button><a href="#">Retour au site</a></div>
    </div>
    <div className="feedback" role="status" aria-atomic="true">{notice&&!notice.undo&&<div key={notice.text}>
      <Check size={18}/>{notice.text}
      <button onClick={()=>notify(null)} aria-label="Fermer la notification"><X size={15}/></button>
    </div>}</div>
    {modal&&<Pop close={close} title={selected?'Ma candidature':task?(tasks.some(t=>t.id===task.id)?'Modifier l’action':'Nouvelle action'):'Réinitialiser la démo ?'}>
      <form onSubmit={submit}>
        {modal.type!=='reset'&&<p className="form-note">Les champs marqués d’un astérisque (*) sont obligatoires.</p>}
        {selected ? <>
          <div className="job-origin"><Company offer={selected.offer}/><div><strong>{selected.offer.position}</strong><small>{selected.offer.company} · {selected.offer.city}</small></div></div>
          <div className="origin-links">{['offres','smart-cv'].map(path=><button type="button" className="outline-btn" key={path} onClick={()=>{
            setTarget(selected.offer);close();location.hash=path
          }}>{path==='offres'?'Voir l’offre':<><Sparkles size={16}/>Adapter mon CV</>}</button>)}</div>
          <label>Date de candidature *<input type="date" name="date" required defaultValue={selected.date}/></label>
          <label>Statut *<select required name="stage" value={selected.stage} onChange={e=>edit({type:'job',job:{...selected,stage:Number(e.target.value)}})}>{stages.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
          {selected.stage===3&&<label>Date et heure de l’entretien *<input type="datetime-local" name="meeting" required defaultValue={selected.meeting}/></label>}
          <label>Notes<textarea name="notes" rows={2} maxLength={1000} defaultValue={selected.notes}/></label>
          {selected.stage!==5?<><div className="fields"><label>Ajouter une action<input name="next" placeholder="Ex. Relancer" maxLength={100}/></label><label>Échéance<input name="due" type="date" defaultValue={today()}/></label></div>
            {pending.filter(t=>t.job===selected.id).map(t=><p key={t.id} className="linked"><ListChecks size={15}/>{t.title} · {pretty(t.due)}</p>)}</>:
            <p className="demo">Les actions liées seront masquées tant que la candidature restera terminée.</p>}
        </> : task ? <>
          <label>Action *<input name="title" required pattern=".*\S.*" maxLength={100} defaultValue={task.title}/></label>
          <label>Candidature *<select required name="job" defaultValue={task.job}>{active.map(j=><option key={j.id} value={j.id}>{j.company} · {j.position}</option>)}</select></label>
          <label>Échéance *<input name="due" type="date" required defaultValue={task.due}/></label>
        </> : <p className="demo">Les candidatures et actions de cet onglet seront remplacées par les exemples de départ.</p>}
        <button className="primary"><Check size={18}/>{modal.type==='reset'?'Réinitialiser':'Enregistrer'}</button>
      </form>
    </Pop>}
  </div>
}
