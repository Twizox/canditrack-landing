import { inflateSync, strFromU8, unzipSync } from 'fflate'
import type { jsPDF } from 'jspdf'
import reader from 'pdfjs-dist/build/pdf.min.mjs?deflate'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?deflate'

type Library = typeof import('pdfjs-dist')
type PDF = {lib:Library, worker:InstanceType<Library['PDFWorker']>}
// PDF.js est embarqué compressé (environ 1,7 Mo → 0,5 Mo). Il n’est décompressé qu’au premier usage,
// puis la bibliothèque et son worker sont partagés par la lecture des CV et par l’aperçu.
const unpack = (data:string)=>URL.createObjectURL(new Blob([inflateSync(Uint8Array.from(atob(data),c=>c.charCodeAt(0)))],{type:'text/javascript'}))
let loaded:Promise<PDF>|undefined
export function loadPDF(){
  loaded??=(async()=>{
    const address=unpack(reader)
    try {
      const lib=await import(/* @vite-ignore */ address) as Library
      lib.GlobalWorkerOptions.workerSrc=unpack(worker)
      return {lib, worker:new lib.PDFWorker()}
    } finally {URL.revokeObjectURL(address)}
  })()
  loaded.catch(()=>{loaded=undefined})
  return loaded
}
async function readPDF(bytes:Uint8Array){
  const {lib,worker}=await loadPDF()
  const loading=lib.getDocument({data:bytes, worker, isEvalSupported:false, useSystemFonts:true, disableFontFace:true} as Parameters<Library['getDocument']>[0])
  try {
    const doc=await loading.promise
    if(doc.numPages>15) throw Error('Limitez le document à 15 pages.')
    const lines:string[]=[]
    for(let i=1;i<=doc.numPages;i++){
      const page=await doc.getPage(i)
      const content=await page.getTextContent()
      let y:number|undefined
      let line=''
      for(const item of content.items){
        if(!('str' in item)) continue
        if(y!==undefined && Math.abs(y-item.transform[5])>4 && line){lines.push(line.trim()); line=''}
        line+=item.str+' '
        y=item.transform[5]
        if(item.hasEOL){lines.push(line.trim());line=''}
      }
      if(line.trim()) lines.push(line.trim())
    }
    return lines.join('\n')
  } finally {await loading.destroy()}
}
export async function readDocument(file:File){
  if(file.size>8*1024*1024) throw Error('Choisissez un fichier de moins de 8 Mo.')
  const ext=file.name.split('.').pop()?.toLowerCase()
  let text=''
  try{
    if(ext==='txt') text=await file.text()
    else if(ext==='docx'){
      const name='word/document.xml'
      const xml=unzipSync(new Uint8Array(await file.arrayBuffer()),{filter:e=>e.name===name&&e.originalSize<12*1024*1024})[name]
      const doc=new DOMParser().parseFromString(strFromU8(xml),'application/xml')
      text=Array.from(doc.getElementsByTagNameNS('*','p'),p=>Array.from(p.getElementsByTagNameNS('*','t'),t=>t.textContent).join('')).join('\n')
    }else if(ext==='pdf') text=await readPDF(new Uint8Array(await file.arrayBuffer()))
  } catch {throw Error('Lecture impossible. Utilisez un PDF texte non protégé, un DOCX ou un TXT, ou collez le texte.')}
  if(!text.trim()) throw Error('Aucun texte détecté. Pour un document scanné, collez le texte directement.')
  if(text.length>40000) throw Error('Le document est trop long. Collez uniquement les passages utiles.')
  return text.trim()
}

export async function renderPreview(doc:jsPDF,canvas:HTMLCanvasElement,num:number){
  const {lib,worker}=await loadPDF()
  const loading=lib.getDocument({data:new Uint8Array(doc.output('arraybuffer')),worker,useSystemFonts:true,disableFontFace:false})
  try{
    const file=await loading.promise
    const page=await file.getPage(num)
    const viewport=page.getViewport({scale:1.75})
    canvas.width=Math.round(viewport.width)
    canvas.height=Math.round(viewport.height)
    await page.render({canvas,viewport}).promise
  }finally{await loading.destroy()}
}
