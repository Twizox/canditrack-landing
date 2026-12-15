import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react'
import { ArrowRight, BriefcaseBusiness, CalendarDays, Check, ChevronRight, LayoutDashboard, LogOut, Pencil, Plus, Search, X, Clock3, ListChecks, RotateCcw, Send, Video } from 'lucide-react'
import mark from './mark.svg'
import './workspace.css'
import { SearchCheck, Sparkles } from 'lucide-react'
import { Opportunities } from './Opportunities'
import { examples as catalog, type Offer } from './offers'

export const routes = [
  { path:'#espace', name:'Vue d’ensemble', icon:LayoutDashboard },
  { path:'#offres', name:'Offres', icon:SearchCheck },
  { path:'#smart-cv', name:'Smart CV', icon:Sparkles },
  { path:'#candidatures', name:'Candidatures', icon:BriefcaseBusiness },
  { path:'#actions', name:'Actions', icon:ListChecks },
  { path:'#entretiens', name:'Entretiens', icon:CalendarDays },
]
const stages = ['À préparer','Envoyée','Relancée','Entretien','Offre reçue','Terminée'] as const
type Job = {id:string, company:string, position:string, city:string, stage:number, date:string, meeting:string, notes:string, offer?:Offer}
type Task = {id:string, job:string, title:string, due:string, done:boolean}
type Data = {jobs:Job[],tasks:Task[]}
type Modal = {type:'job',job:Job}|{type:'task',task:Task}|{type:'reset'}
const storage = 'ct:demo:v1'
const today = (n=0) => {
  const d = new Date()
  d.setDate(d.getDate()+n)
  return [d.getFullYear(),String(d.getMonth()+1).padStart(2,'0'),String(d.getDate()).padStart(2,'0')].join('-')
}
const pretty = (date:string) => date===today()?'Aujourd’hui':date===today(1)?'Demain':
  new Date(date+'T12:00').toLocaleDateString('fr-FR',{day:'numeric',month:'short',year:date.slice(0,4)!==today().slice(0,4)?'numeric':undefined})
const uuid = () => crypto.randomUUID()
const blank = ():Job => ({id:uuid(),company:'',position:'',city:'',stage:0,date:today(),meeting:'',notes:''})
function examples():Data {
  const jobs = [
    {company:'Luma Studio',position:'Designer UX/UI',city:'Paris',stage:3,meeting:today(1)+'T10:30',notes:'Visio avec l’équipe design. Préparer deux projets du portfolio.'},
    {company:'Orbite',position:'Développeur front-end',city:'Lyon',stage:1},
    {company:'Mistral & Co',position:'Chef de projet digital',city:'Nantes',stage:0},
    {company:'Pollen',position:'Product designer',city:'Paris',stage:2},
    {company:'Néon Labs',position:'Développeur web',city:'Bordeaux',stage:3,meeting:today(5)+'T14:00',notes:'Entretien technique en visioconférence.'},
    {company:'Sillage',position:'Assistant marketing',city:'Lille',stage:1},
    {company:'Alto',position:'Webdesigner',city:'Rennes',stage:5},
  ].map((item,i)=>({...blank(),id:String(i),date:today(-[6,8,1,13,5,3,21][i]),...item}))
  const tasks = ['Relancer le recruteur','Préparer mon portfolio','Adapter mon CV à l’offre','Confirmer le créneau','Envoyer un mail de suivi'].map((title,i)=>({
    id:String(i),job:String([1,0,2,4,3][i]),title,due:today([0,0,1,3,-1][i]),done:i===4
  }))
  return {jobs,tasks}
}
function restore():Data {
  try {
    const saved = JSON.parse(sessionStorage.getItem(storage) || 'null')
    if(Array.isArray(saved?.jobs) && Array.isArray(saved?.tasks)) return saved
  } catch { /* Stockage indisponible, la démo reste utilisable. */ }
  return examples()
}
function Pop({children,close,title}:{children:ReactNode,close:()=>void,title:string}){
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(()=>{ref.current?.showModal()},[])
  return <dialog className="editor" ref={ref} onClose={close} aria-label={title}>
    <button className="close" type="button" aria-label="Fermer" onClick={close}><X size={20}/></button>
    <h2>{title}</h2>{children}
  </dialog>
}
function Logo({job}:{job:Job}){
  return <span aria-hidden="true" className={'monogram tint'+job.company.charCodeAt(0)%6}>{job.company[0]?.toUpperCase()}</span>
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
  const [temporary,warn] = useState(false)
  const [target,setTarget] = useState<Offer|null>(null)
  const opportunities=route==='#offres'||route==='#smart-cv'
  const tracked=(o:Offer)=>jobs.some(j=>j.position===o.position&&j.company===o.company)
  function follow(o:Offer){
    if(tracked(o)) return
    const job={...blank(),company:o.company,position:o.position,city:o.city,offer:o}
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
  const openJob=(job=blank())=>edit({type:'job',job})
  const openTask=(job=active[0]?.id)=>edit({type:'task',task:{id:uuid(),title:'',job,due:today(),done:false}})
  function submit(e:FormEvent<HTMLFormElement>) {
    e.preventDefault()
    if(!modal) return
    const values=new FormData(e.currentTarget)
    const field=(name:string)=>String(values.get(name)??'').trim()
    if(modal.type==='job'){
      const j={...modal.job,company:field('company'),position:field('position'),city:field('city'),date:field('date'),notes:field('notes'),meeting:field('meeting')}
      if(!j.company || !j.position) return
      const nextTasks=field('next') && j.stage!==5 ? [{id:uuid(),job:j.id,title:field('next'),due:field('due')||today(),done:false},...tasks] : tasks
      save({jobs:jobs.some(x=>x.id===j.id)?jobs.map(x=>x.id===j.id?j:x):[j,...jobs],tasks:nextTasks})
    }else if(modal.type==='task'){
      const t={...modal.task,title:field('title'),job:field('job'),due:field('due')}
      if(!t.title || !t.job) return
      save({jobs,tasks:tasks.some(x=>x.id===t.id)?tasks.map(x=>x.id===t.id?t:x):[t,...tasks]})
      completed(t.done)
    }else {save(examples());setTarget(null);location.hash='espace'}
    filterBy('active')
    search('')
    close()
  }
  const taskRows = (items:Task[])=>items.length?items.map(t=>{
    const job=jobs.find(j=>j.id===t.job)!
    return <div key={t.id} className={'task-line '+(t.done?'finished':'')}>
      <input type="checkbox" checked={t.done} aria-label={t.title} onChange={()=>save({jobs,tasks:tasks.map(x=>x.id===t.id?{...x,done:!x.done}:x)})}/>
      <button onClick={()=>edit({type:'task',task:t})}>
        <strong>{t.title}</strong><small>{job.company} <span>·</span> <time className={t.due<=today()&&!t.done?'urgent':''}>{pretty(t.due)}</time></small>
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
  const newAction=actions?()=>openTask():()=>openJob({...blank(),stage:route==='#entretiens'?3:0})
  const selected = modal?.type==='job'?modal.job:null
  const task=modal?.type==='task'?modal.task:null
  const existing=selected && jobs.some(j=>j.id===selected.id)
  return <div className="workspace">
    <aside className="rail">
      <a className="brand flex items-center" href="#"><img alt="" src={mark}/>CandiTrack</a>
      <nav aria-label="Espace candidat">{routes.map(r=><a key={r.path} href={r.path} aria-current={r===current?'page':undefined}>
        <r.icon size={19}/><span>{r.name}</span>{r.path==='#actions'&&pending.length>0&&<b>{pending.length}</b>}
      </a>)}</nav>
      <div className="rail-end">
        <button onClick={()=>edit({type:'reset'})}><RotateCcw size={16}/>Réinitialiser la démo</button>
        <a href="#"><LogOut size={17}/>Retour au site</a>
      </div>
    </aside>
    <div className="desk">
      <div className="desk-top">
        <span className="profile"><b>CM</b><span>Camille Martin<small>Profil de démonstration</small></span></span>
        <span className="today"><CalendarDays size={16}/>{new Date().toLocaleDateString('fr-FR',{weekday:'long',day:'numeric',month:'long'})}</span>
      </div>
      {opportunities ? <Opportunities route={route} initial={target} tracked={tracked} follow={follow}/> : <>
      <div className="intro">
        <div><h1>{home?'Bonjour, Camille !':current.name}</h1>
          <p>{home?(dueCount?'Vous avez '+dueCount+(dueCount===1?' action':' actions')+' à traiter aujourd’hui.':'Vous êtes à jour pour aujourd’hui.') :
            list?'Suivez chaque candidature et préparez la prochaine étape.':actions?'Vos tâches, par ordre d’échéance.':'Retrouvez les rendez-vous de vos candidatures.'}</p>
        </div>
        {(!actions||active.length>0)&&<button className="primary" onClick={newAction}><Plus size={19}/>{actions?'Nouvelle action':route==='#entretiens'?'Nouvel entretien':'Nouvelle candidature'}</button>}
      </div>
      {home && <div className="totals">
        {[
          {to:'#candidatures',icon:Send,n:active.length,label:'Candidatures en cours'},
          {to:'#actions',icon:ListChecks,n:pending.length,label:'Actions à faire'},
          {to:'#entretiens',icon:Video,n:upcoming.length,label:'Entretiens à venir'},
        ].map(t=><a href={t.to} key={t.to}><span><t.icon size={23}/></span><div><b>{t.n}</b><small>{t.label}</small></div><ChevronRight size={17}/></a>)}
      </div>}
      <div className={home?'board':'board solo'}>
        {(home||list)&&<section className="panel applications">
          <div className="panel-title"><h2>{home?'Candidatures en cours':'Mes candidatures'}</h2>{home&&<a href="#candidatures">Tout voir <ArrowRight size={15}/></a>}</div>
          {list&&<div className="filterbar">
            <label><Search size={17}/><input aria-label="Rechercher" type="search" value={query} onChange={e=>search(e.target.value)} placeholder="Poste, entreprise, ville…"/></label>
            <select aria-label="Filtrer par statut" value={filter} onChange={e=>filterBy(e.target.value)}><option value="active">En cours</option><option value="all">Tous les statuts</option>{stages.map((s,i)=><option key={s} value={i}>{s}</option>)}</select>
          </div>}
          {shown.map(j=><button key={j.id} className="job-line" onClick={()=>openJob(j)}>
            <Logo job={j}/><span><strong>{j.position}</strong><small>{j.company}{j.city?' · '+j.city:''}</small></span>
            <Badge stage={j.stage}/>{list&&<time>{pretty(j.date)}</time>}<ChevronRight size={17}/>
          </button>)}
          {!shown.length&&<p className="empty">Aucune candidature à afficher.</p>}
        </section>}
        <div className="sidepanels">
          {(home||actions)&&<section className="panel">
            <div className="panel-title"><h2>Mes actions</h2>{home?<a href="#actions">Tout voir <ArrowRight size={15}/></a>:null}</div>
            {actions&&<div className="tabs"><button aria-pressed={!done} onClick={()=>completed(false)}>À faire ({pending.length})</button><button aria-pressed={done} onClick={()=>completed(true)}>Terminées ({ordered.length-pending.length})</button></div>}
            {taskRows(home?pending.slice(0,3):ordered.filter(t=>t.done===done))}
          </section>}
          {(home||route==='#entretiens')&&<section className="panel">
            <div className="panel-title"><h2>{home?'Prochain entretien':'À venir'}</h2>{home&&<a href="#entretiens" aria-label="Tous les entretiens"><ArrowRight size={17}/></a>}</div>
            {meetingRows(home?upcoming.slice(0,1):upcoming)}
          </section>}
          {route==='#entretiens'&&meetings.length>upcoming.length&&<section className="panel"><div className="panel-title"><h2>Passés</h2></div>{meetingRows(meetings.filter(j=>!upcoming.includes(j)))}</section>}
        </div>
      </div>
      </>}
      <p className="session-note">{temporary?'Les modifications seront perdues au rechargement.':'Les candidatures restent dans cet onglet. Le CV est effacé en quittant l’outil ou en rechargeant la page.'}</p>
      <div className="mobile-tools"><button onClick={()=>edit({type:'reset'})}>Réinitialiser la démo</button><a href="#">Retour au site</a></div>
    </div>
    {modal&&<Pop close={close} title={selected?(existing?'Modifier la candidature':'Nouvelle candidature'):task?(tasks.some(t=>t.id===task.id)?'Modifier l’action':'Nouvelle action'):'Réinitialiser la démo ?'}>
      <form onSubmit={submit}>
        {selected ? <>
          {existing&&<button type="button" className="outline-btn" onClick={()=>{
            setTarget(selected.offer?{...selected.offer,position:selected.position,company:selected.company,city:selected.city}:catalog.find(o=>o.company===selected.company&&o.position===selected.position)??{
              id:'custom',company:selected.company,position:selected.position,city:selected.city,description:'',mode:'',duration:'',skills:[]
            })
            close();location.hash='smart-cv'
          }}><Sparkles size={16}/>Adapter mon CV à ce poste</button>}
          <div className="fields"><label>Entreprise<input name="company" required pattern=".*\S.*" maxLength={70} defaultValue={selected.company}/></label>
          <label>Poste<input name="position" required pattern=".*\S.*" maxLength={90} defaultValue={selected.position}/></label></div>
          <div className="fields"><label>Ville<input name="city" maxLength={60} defaultValue={selected.city}/></label>
          <label>Date de candidature<input type="date" name="date" required defaultValue={selected.date}/></label></div>
          <label>Statut<select name="stage" value={selected.stage} onChange={e=>edit({type:'job',job:{...selected,stage:Number(e.target.value)}})}>{stages.map((s,i)=><option key={s} value={i}>{s}</option>)}</select></label>
          {selected.stage===3&&<label>Date et heure de l’entretien<input type="datetime-local" name="meeting" required defaultValue={selected.meeting}/></label>}
          <label>Notes<textarea name="notes" rows={2} maxLength={1000} defaultValue={selected.notes}/></label>
          {selected.stage!==5?<><div className="fields"><label>Ajouter une action<input name="next" placeholder="Ex. Relancer" maxLength={100}/></label><label>Échéance<input name="due" type="date" defaultValue={today()}/></label></div>
            {pending.filter(t=>t.job===selected.id).map(t=><p key={t.id} className="linked"><ListChecks size={15}/>{t.title} · {pretty(t.due)}</p>)}</>:
            <p className="demo">Les actions liées seront masquées tant que la candidature restera terminée.</p>}
        </> : task ? <>
          <label>Action<input name="title" required pattern=".*\S.*" maxLength={100} defaultValue={task.title}/></label>
          <label>Candidature<select name="job" defaultValue={task.job}>{active.map(j=><option key={j.id} value={j.id}>{j.company} · {j.position}</option>)}</select></label>
          <label>Échéance<input name="due" type="date" required defaultValue={task.due}/></label>
        </> : <p className="demo">Les candidatures et actions de cet onglet seront remplacées par les exemples de départ.</p>}
        <button className="primary"><Check size={18}/>{modal.type==='reset'?'Réinitialiser':'Enregistrer'}</button>
      </form>
    </Pop>}
  </div>
}
