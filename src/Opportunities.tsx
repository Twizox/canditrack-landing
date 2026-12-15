import { useState, useRef, type ChangeEvent } from 'react'
import { ArrowLeft, ArrowRight, BriefcaseBusiness, Check, ChevronRight, Download, FileText, MapPin, Plus, Search, Sparkles, Upload, X } from 'lucide-react'
import { examples, findEvidence, normalize, parseSkills, prepare, sample, type Offer } from './offers'
import { exportPDF, readDocument } from './cvFiles'
import './opportunities.css'

type Props={route:string, tracked:(o:Offer)=>boolean, follow:(o:Offer)=>void, initial:Offer|null}
const blankOffer=():Offer=>({id:'custom',company:'',position:'',city:'',mode:'',duration:'',description:'',skills:[]})
function UploadField({label,receive}:{label:string,receive:(s:string)=>void}){
  const [msg,set]=useState('')
  const [busy,wait]=useState(false)
  const ref=useRef<HTMLInputElement>(null)
  async function handle(event:ChangeEvent<HTMLInputElement>){
    const file=event.target.files?.[0]
    if(!file)return
    event.target.value=''
    wait(true);set('')
    try{receive(await readDocument(file));set('Texte importé. Vérifiez sa mise en page.')}
    catch(e){set((e as Error).message)}finally{wait(false)}
  }
  return <div className="upload-field">
    <input type="file" hidden ref={ref} aria-label={label} accept=".pdf,.docx,.txt" onChange={handle}/>
    <button className="outline-btn" type="button" disabled={busy} onClick={()=>ref.current?.click()}><Upload size={16}/>{busy?'Lecture…':label}</button>
    {msg&&<small role="status">{msg}</small>}
  </div>
}
export function Opportunities({route,tracked,follow,initial}:Props){
  const [custom,setCustom]=useState(()=>initial?.id==='custom'?initial:blankOffer())
  const [choice,choose]=useState(initial??examples[0])
  const [search,query]=useState('')
  const [mode,setMode]=useState('')
  const [editing,change]=useState(route==='#smart-cv'&&initial?.id==='custom'&&!initial.description)
  const [cv,setCV]=useState('')
  const [step,go]=useState(0)
  const [accepted,pick]=useState<string[]>([])
  const [focus,setFocus]=useState<string[]>([])
  const [output,setOutput]=useState('')
  const [tags,setTags]=useState(()=>(initial??examples[0]).skills.join(', '))
  const [exported,mark]=useState(false)
  const smart=route==='#smart-cv'
  const offers=examples.filter(o=>(!mode||o.mode===mode)&&normalize([o.company,o.position,o.city,...o.skills].join(' ')).includes(normalize(search)))
  const selected=smart||editing?choice:offers.find(o=>o.id===choice.id)??offers[0]
  const terms=[...new Set(tags.split(/[,;\n]/).map(s=>s.trim()).filter(Boolean))]
  const matches=findEvidence(cv,terms)
  const found=matches.filter(m=>m.line)
  const missing=matches.filter(m=>!m.line)
  const lines=[...new Set(found.filter(m=>accepted.includes(m.skill)&&m.line.length>40).map(m=>m.line))].filter(line=>
    /^(expériences?( professionnelles?| et projets)?|projets?( personnels?| académiques?)?)\s*:?$/im.test(cv.slice(0,cv.indexOf(line))))
  const move=(step:number)=>{go(step);window.scrollTo(0,0)}
  function reset(o:Offer){
    choose(o);setTags(o.skills.join(', '));pick([]);setFocus([]);setOutput('');mark(false);move(0)
  }
  function adapt(o:Offer){
    reset(o);change(false);location.hash='smart-cv'
  }
  function own(){
    change(true);window.scrollTo(0,0)
  }
  function track(o:Offer){
    return tracked(o)?<a className="outline-btn" href="#candidatures"><Check size={16}/>Suivie dans mes candidatures</a>:
      <button className="outline-btn" onClick={()=>follow(o)}><Plus size={16}/>Ajouter à mes candidatures</button>
  }
  function preview(){
    setOutput(prepare(cv,choice.position+' en alternance chez '+choice.company,accepted,focus.filter(l=>lines.includes(l))))
    mark(false);move(2)
  }
  const offerEditor=<section className="panel offer-editor">
    <div className="op-row"><h2>Mon offre</h2><button aria-label="Fermer" onClick={()=>change(false)}><X size={20}/></button></div>
    <div className="op-fields">{(['position','company','city'] as const).map((field,i)=><label key={field}>{['Intitulé du poste','Entreprise','Ville (facultatif)'][i]}
      <input maxLength={90} value={custom[field]} onChange={e=>setCustom({...custom,[field]:e.target.value})}/></label>)}</div>
    <label>Description du poste<textarea rows={7} placeholder="Collez les missions et les compétences demandées…" value={custom.description} onChange={e=>setCustom({...custom,description:e.target.value})}/></label>
    <UploadField label="Importer une annonce" receive={description=>setCustom(o=>({...o,description}))}/>
    <button className="primary" disabled={!custom.position.trim()||!custom.company.trim()||!custom.description.trim()} onClick={()=>adapt({...custom,position:custom.position.trim(),company:custom.company.trim(),skills:parseSkills(custom.description+' '+custom.position)})}>Utiliser cette offre <ArrowRight size={17}/></button>
  </section>
  if(!smart)return <div className="opps">
    <div className="intro"><div><h1>Offres d’alternance</h1><p>Explorez les annonces fictives ou importez une offre qui vous intéresse.</p></div><button className="primary" onClick={own}><Plus size={18}/>Importer une offre</button></div>
    {editing?offerEditor:<>
      <div className="filterbar">
        <label><Search size={18}/><input aria-label="Rechercher une offre" type="search" placeholder="Poste, mot-clé, ville…" value={search} onChange={e=>query(e.target.value)}/></label>
        <select aria-label="Lieu de travail" value={mode} onChange={e=>setMode(e.target.value)}><option value="">Tous les modes de travail</option>{['Hybride','Sur site','Télétravail'].map(m=><option key={m}>{m}</option>)}</select>
      </div>
      {selected?<div className="vacancies">
        <div className="offer-list">
          {offers.map(o=><button key={o.id} aria-pressed={o===selected} onClick={()=>{choose(o);if(window.innerWidth<900)document.getElementById('details')?.scrollIntoView({block:'start'})}}>
            <span className={'monogram tint'+o.company.charCodeAt(0)%6}>{o.company[0]}</span>
            <span><strong>{o.position}</strong><small>{o.company} · {o.city}</small><small>{o.mode} · {o.duration}</small></span><ChevronRight size={16}/>
          </button>)}
        </div>
        <section id="details" className="panel offer-detail">
          <div className="op-row"><b>{selected.company}</b><span className="demo-tag">Offre fictive</span></div>
          <h2>{selected.position}</h2>
          <div className="op-meta"><span><MapPin size={16}/>{selected.city} · {selected.mode}</span><span><BriefcaseBusiness size={16}/>Alternance · {selected.duration}</span></div>
          <h3>Vos missions</h3><p>{selected.description}</p>
          <h3>Compétences recherchées</h3><div className="skill-tags">{selected.skills.map(s=><span key={s}>{s}</span>)}</div>
          <div className="op-buttons"><button className="primary" onClick={()=>adapt(selected)}><Sparkles size={17}/>Adapter mon CV</button>{track(selected)}</div>
        </section>
      </div>:<div className="panel empty">Aucune offre ne correspond à ces filtres. <button onClick={()=>{query('');setMode('')}}>Tout afficher</button></div>}
    </>}
  </div>
  return <div className="opps smart">
    <div className="intro"><div><h1>Smart CV</h1><p>Votre CV reste dans cette page. Aucun fichier n’est envoyé.</p></div><a href="#offres" className="outline-btn"><ArrowLeft size={16}/>Voir les offres</a></div>
    {editing?offerEditor:<>
      <ol className="progress-cv">{['CV et offre','Suggestions','CV adapté'].map((name,i)=><li className={i<=step?'reached':''} key={name}><span>{i<step?<Check size={15}/>:i+1}</span>{name}</li>)}</ol>
      <div className="smart-layout">
        <section className="panel smart-body">
          {step===0?<><div className="op-row"><h2>Votre CV de départ</h2><button className="example" onClick={()=>setCV(sample)}>Utiliser un exemple</button></div>
            <div className="cv-import"><FileText size={28}/><UploadField label="Importer mon CV" receive={setCV}/><small>PDF texte, DOCX ou TXT · 8 Mo maximum</small></div>
            <label>Texte du CV<textarea value={cv} rows={10} placeholder="Collez votre CV ici, avec votre nom sur la première ligne." onChange={e=>setCV(e.target.value)}/></label>
            <button className="primary" disabled={!cv.trim()} onClick={()=>{if(!tags.trim() && choice.skills.length)setTags(choice.skills.join(', '));pick([]);setFocus([]);move(1)}}><Sparkles size={17}/>Analyser mon CV</button>
          </>:step===1?<><h2>Quels éléments souhaitez-vous mettre en avant ?</h2>
            <p>Les suggestions viennent des mots retrouvés dans votre CV. Cochez uniquement les compétences que vous maîtrisez.</p>
            <label>Compétences de l’offre, séparées par une virgule<textarea rows={2} value={tags} onChange={e=>{setTags(e.target.value);pick([]);setFocus([])}} placeholder="Ex. Excel, analyse de données"/></label>
            {found.map(m=><label key={m.skill} className="evidence-row"><input type="checkbox" checked={accepted.includes(m.skill)} onChange={e=>pick(e.target.checked?[...accepted,m.skill]:accepted.filter(s=>s!==m.skill))}/><span><b>{m.skill}</b><small>{m.line}</small></span></label>)}
            {!found.length&&<p className="cv-tip">Aucune correspondance directe. Vérifiez les termes de l’offre et les formulations du CV.</p>}
            {missing.length>0&&<div className="cv-tip"><strong>Non repérées dans votre CV</strong><p>{missing.map(m=>m.skill).join(' · ')}</p><small>Ces compétences ne seront pas ajoutées.</small></div>}
            {lines.length>0&&<><h3>Projets à placer en premier</h3><p>Les projets séparés par une ligne vide sont classés selon les compétences cochées. Vous pouvez donner la priorité à un projet.</p>{lines.map(line=><label className="evidence-row" key={line}><input type="checkbox" checked={focus.includes(line)} onChange={e=>setFocus(e.target.checked?[...focus,line]:focus.filter(l=>l!==line))}/><span>{line}</span></label>)}</>}
            <div className="op-buttons"><button className="outline-btn" onClick={()=>move(0)}>Retour</button><button className="primary" onClick={preview}>Créer mon CV <ArrowRight size={16}/></button></div>
          </>:<>
            <h2>Relisez votre CV</h2><p>Modifiez le texte avant de télécharger la version pour {choice.company}.</p>
            <textarea className="cv-final" aria-label="CV adapté" rows={17} value={output} onChange={e=>{setOutput(e.target.value);mark(false)}}/>
            <div className="op-buttons"><button className="outline-btn" onClick={()=>move(1)}>Suggestions</button><button className="primary" disabled={!output.trim()} onClick={()=>{exportPDF(output,choice.company);mark(true)}}><Download size={17}/>Télécharger le PDF</button></div>
            {exported&&<p role="status">PDF généré. Vous pouvez maintenant suivre cette candidature.</p>}
          </>}
        </section>
        <aside className="panel offer-detail">
          <span className="demo-tag">{choice.id==='custom'?'Mon offre':'Offre fictive'}</span><h2>{choice.position}</h2>
          <p>{choice.company}{choice.city?' · '+choice.city:''}</p>
          <p className="description">{choice.description}</p>
          {step===0&&<><label>Choisir une offre<select value={choice.id} onChange={e=>reset(examples.find(o=>o.id===e.target.value)??custom)}>{choice.id==='custom'&&<option value="custom">{choice.company}</option>}{examples.map(o=><option value={o.id} key={o.id}>{o.company} · {o.position}</option>)}</select></label><button className="example" onClick={own}>Importer une autre offre</button></>}
          <div className="op-buttons">{track(choice)}</div>
        </aside>
      </div>
    </>}
  </div>
}
