import { Children, useEffect, useState, type ReactNode } from 'react'
import { Moon, Sun } from 'lucide-react'

export function ThemeSwitch(){
  const [dark,setDark]=useState(()=>!import.meta.env.SSR && document.documentElement.dataset.theme==='dark')
  function toggle(){
    const next=dark?'light':'dark'
    document.documentElement.dataset.theme=next
    try { localStorage.setItem('ct:theme',next) } catch { /* La préférence reste valable pour cette page. */ }
    setDark(!dark)
  }
  return <button type="button" className="theme-switch" aria-label="Mode sombre" aria-pressed={dark}
    title={dark?'Activer le mode clair':'Activer le mode sombre'} onClick={toggle}>
    {dark?<Sun size={20} aria-hidden="true"/>:<Moon size={20} aria-hidden="true"/>}
    <span>Mode sombre</span><i aria-hidden="true"/>
  </button>
}

export function SkipLink(){
  return <a className="skip" href="#contenu" onClick={event=>{
    event.preventDefault()
    document.getElementById('contenu')?.focus()
  }}>Aller au contenu</a>
}

// Conserver l’ordre de lecture et de tabulation lorsque les colonnes s’empilent.
export function ResponsivePanels({breakpoint,children}:{breakpoint:number,children:ReactNode}){
  const [media]=useState(()=>window.matchMedia('(max-width: '+breakpoint+'px)'))
  const [stacked,stack]=useState(media.matches)
  useEffect(()=>{
    const update=()=>stack(media.matches)
    media.addEventListener('change',update)
    return ()=>media.removeEventListener('change',update)
  },[media])
  const panels=Children.toArray(children)
  return stacked?panels.reverse():panels
}
