import { useState,useRef,useMemo,useEffect,type ReactNode } from 'react'
import { ArrowLeft,Check,ChevronLeft,ChevronRight,Download,Sparkles,ShieldCheck } from 'lucide-react'
import { generate, nativeState, draftSection,type Resume,type Layout } from './localModel'
import { makePDF,designs } from './resumePDF'
import { renderPreview } from './cvFiles'
import type {Offer} from './offers'
import './studio.css'

const fields:[keyof Resume,string,number][]=[
  ['name','Nom complet',1],['title','Intitulé',2],['contact','Coordonnées et disponibilité',3],
  ['profile','Accroche',5],['skills','Compétences',5],['experience','Expériences et projets',10],
  ['education','Formation',4],['languages','Langues',2],['other','Autres rubriques',3]
]
type Props={source:string,offer:Offer,back:()=>void,track:ReactNode}
export function CvStudio({source,offer,back,track}:Props){
  const [editing,edit]=useState(false)
  const [analysis]=useState(()=>generate(source,offer))
  const [cv,set]=useState(analysis.cv)
  const [layout,design]=useState<Layout>(analysis.layout)
  const [page,show]=useState(1)
  const [state,status]=useState('unavailable')
  const [error,warn]=useState(false)
  const [draft,suggest]=useState('')
  const [field,chooseField]=useState<'profile'|'experience'>('profile')
  const [confirmed,confirm]=useState(false)
  const [loading,wait]=useState(true)
  const [busy,work]=useState(false)
  const [failed,report]=useState(false)
  const container=useRef<HTMLDivElement>(null)
  const request=useRef<AbortController|null>(null)
  // Le PDF n’est recomposé qu’après une courte pause dans la saisie.
  const [printed,print]=useState(cv)
  useEffect(()=>{
    const timeout=setTimeout(()=>print(cv),250)
    return ()=>clearTimeout(timeout)
  },[cv])
  const pdf=useMemo(()=>makePDF(printed,layout,offer.company),[printed,layout,offer.company])
  const pages=pdf.getNumberOfPages()
  const current=Math.min(pages,page)
  useEffect(()=>{
    nativeState().then(status)
    return ()=>request.current?.abort()
  },[])
  useEffect(()=>{
    let live=true
    wait(true)
    const timeout=setTimeout(async()=>{
      const next=document.createElement('canvas')
      next.setAttribute('aria-label','Aperçu du CV, page '+current)
      try{
        await renderPreview(pdf,next,current)
        if(live){container.current?.replaceChildren(next);warn(false)}
      }catch{if(live)warn(true)}
      finally{if(live)wait(false)}
    },30)
    return ()=>{live=false;clearTimeout(timeout)}
  },[pdf,current])
  function update(key:keyof Resume,value:string){
    set(prev=>({...prev,[key]:value}));confirm(false)
    if(key===field)suggest('')
  }
  async function rewrite(section:'profile'|'experience'){
    chooseField(section);suggest('')
    const controller=new AbortController()
    request.current=controller
    work(true);report(false)
    try{
      const answer=await draftSection(cv,offer,controller.signal,section)
      if(!controller.signal.aborted)suggest(answer)
    }catch{if(!controller.signal.aborted)report(true)}
    finally{work(false)}
  }
  function save(){
    makePDF(cv,layout,offer.company).save('CV-'+offer.company.replace(/[^\p{L}0-9-]+/gu,'-').slice(0,60)+'.pdf')
  }
  return <div className="studio">
    <div className="studio-header">
      <div><button className="studio-back" onClick={back}><ArrowLeft size={16}/> CV de départ</button>
        <h1 tabIndex={-1}>Smart CV</h1><p>{offer.position} · {offer.company}</p></div>
      <span className="engine"><ShieldCheck size={17}/> Analyse locale</span>
    </div>
    <div className="mobile-preview" role="group" aria-label="Affichage du CV">
      <button aria-pressed={!editing} onClick={()=>edit(false)}>Aperçu et PDF</button>
      <button aria-pressed={editing} onClick={()=>edit(true)}>Modifier le CV</button>
    </div>
    <div className="studio-grid" data-editing={editing}>
      <section className="controls">
        <div className="panel results">
          <h2><Sparkles size={18}/>{analysis.domain}</h2>
          <p>Les expériences sont classées selon les missions de l’offre et les compétences repérées.</p>
          {analysis.direct.length>0&&<div className="matched">{analysis.direct.map(s=><span key={s}><Check size={13}/>{s}</span>)}</div>}
          {analysis.missing.length>0&&<small>Non ajoutées, faute de mention dans le CV · {analysis.missing.join(', ')}</small>}
          {!analysis.direct.length&&<small>Vérifiez les compétences du CV. Aucune correspondance explicite avec les termes de l’offre.</small>}
        </div>
        <div className="panel sections">
          <h2>Modifier le contenu</h2>
          {fields.map(([id,label,rows])=><details key={id} open={id==='profile'||id==='name'}>
            <summary>{label}<ChevronRight size={16}/></summary>
            <textarea rows={rows} value={cv[id]} aria-label={label} onChange={e=>update(id,e.target.value)}/>
            {id==='experience'&&<small>Séparez les expériences par une ligne vide.</small>}
            {(id==='profile'||id==='experience')&&state!=='unavailable'&&<>
              <button className="rewrite" disabled={busy} onClick={()=>rewrite(id)}><Sparkles size={15}/>{busy&&id===field?'Rédaction en cours…':state==='downloadable'?'Télécharger le modèle local et reformuler':'Reformuler avec l’IA du navigateur'}</button>
              {busy&&id===field&&<button className="stop" onClick={()=>request.current?.abort()}>Annuler</button>}
              {failed&&id===field&&<small role="alert">La rédaction locale est indisponible. Vous pouvez modifier le texte directement.</small>}
              {draft&&id===field&&<div className="draft"><p style={{whiteSpace:'pre-line'}}>{draft}</p><button onClick={()=>update(id,draft)}>Utiliser cette version</button><button onClick={()=>suggest('')}>Ignorer</button></div>}
            </>}
          </details>)}
        </div>
        <button className="outline-btn show-preview" onClick={()=>{edit(false);window.scrollTo(0,0);requestAnimationFrame(()=>document.querySelector<HTMLButtonElement>('.mobile-preview button')?.focus())}}>Voir le résultat <ChevronRight size={16}/></button>
        {track}
      </section>
      <section className="paper-view">
        <div className="designs" role="group" aria-label="Mise en page">
          {(Object.keys(designs) as Layout[]).map(d=><button key={d} aria-pressed={layout===d} onClick={()=>{design(d);show(1)}}><span style={{background:designs[d].accent}}/>{designs[d].name}</button>)}
        </div>
        <div className="sheet-wrap">
          <div className="sheet" ref={container} hidden={error} aria-hidden="true"/>
          {error?<p role="alert">Impossible d’afficher l’aperçu sur ce navigateur. Le téléchargement PDF reste disponible.</p>:(loading||printed!==cv)&&<span role="status" className="rendering">Mise à jour…</span>}
          {pages>1&&<div className="pager">
            <button disabled={current===1} onClick={()=>show(current-1)} aria-label="Précédente"><ChevronLeft size={18}/></button>
            {current} / {pages}
            <button disabled={current===pages} onClick={()=>show(current+1)} aria-label="Suivante"><ChevronRight size={18}/></button>
          </div>}
        </div>
        <details className="cv-text">
          <summary>Lire le CV en texte</summary>
          {fields.map(([id,label])=>cv[id].trim()&&<div key={id}><strong>{label}</strong><p>{cv[id]}</p></div>)}
        </details>
        <div className="export-bar">
          <label><input type="checkbox" checked={confirmed} onChange={e=>confirm(e.target.checked)}/>J’ai vérifié le contenu et mes compétences.</label>
          <button className="primary" onClick={save} disabled={!confirmed||!cv.name.trim()||!cv.title.trim()}><Download size={17}/>Télécharger le PDF</button>
          {(!cv.name.trim()||!cv.title.trim())&&<small>Renseignez le nom et l’intitulé.</small>}
        </div>
      </section>
    </div>
    {!editing&&<div className="preview-track">{track}</div>}
  </div>
}
