import { unzipSync, strFromU8 } from 'fflate'
import type { jsPDF } from 'jspdf'
import reader from 'pdfjs-dist/build/pdf.min.mjs?raw'
import worker from 'pdfjs-dist/build/pdf.worker.min.mjs?raw'

const moduleURL = (content:string)=>URL.createObjectURL(new Blob([content],{type:'text/javascript'}))
async function readPDF(bytes:Uint8Array){
  const address=moduleURL(reader)
  const workerURL=moduleURL(worker)
  try {
    const pdf = await import(/* @vite-ignore */ address) as typeof import('pdfjs-dist')
    pdf.GlobalWorkerOptions.workerSrc=workerURL
    const loading=pdf.getDocument({data:bytes, isEvalSupported:false, useSystemFonts:true, disableFontFace:true} as Parameters<typeof pdf.getDocument>[0])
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
  } finally {URL.revokeObjectURL(address);URL.revokeObjectURL(workerURL)}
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

let renderer:Promise<typeof import('pdfjs-dist')>|undefined
export async function renderPreview(doc:jsPDF,canvas:HTMLCanvasElement,num:number){
  renderer??=(async()=>{
    const url=moduleURL(reader)
    try{
      const library=await import(/* @vite-ignore */ url) as typeof import('pdfjs-dist')
      library.GlobalWorkerOptions.workerSrc=moduleURL(worker)
      return library
    }finally{URL.revokeObjectURL(url)}
  })()
  const pdf=await renderer
  const loading=pdf.getDocument({data:new Uint8Array(doc.output('arraybuffer')),useSystemFonts:true,disableFontFace:false})
  try{
    const file=await loading.promise
    const page=await file.getPage(num)
    const viewport=page.getViewport({scale:1.75})
    canvas.width=Math.round(viewport.width)
    canvas.height=Math.round(viewport.height)
    await page.render({canvas,viewport}).promise
  }finally{await loading.destroy()}
}
