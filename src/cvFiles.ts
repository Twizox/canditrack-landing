import { unzipSync, strFromU8 } from 'fflate'
import { jsPDF } from 'jspdf'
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

export function exportPDF(text:string,company:string){
  const pdf=new jsPDF({unit:'mm',format:'a4',compress:true})
  const lines=text.trim().normalize('NFC').replace(/\u202f|\u00a0/g,' ').split('\n')
  const heading=/^(expériences?.*|formation(s)?|profil|compétences.*|projets.*|parcours.*|langues.*|centres d’intérêt|certifications?|loisirs|coordonnées|diplômes?)\s*:?$/i
  let y=24
  function page(){
    pdf.setFillColor('#6940d3').rect(0,0,210,3,'F')
    pdf.setDrawColor('#e5deef').line(18,280,192,280)
    pdf.setFont('helvetica','normal').setFontSize(9).setTextColor('#665979').text(String(pdf.getNumberOfPages()),192,287,{align:'right'})
  }
  page()
  lines.forEach((value,i)=>{
    const line=value.trim()
    if(!line){y+=3;return}
    const title=i===0, goal=line.startsWith('Objectif ·'), section=!title&&line.length<60&&heading.test(line)
    const size=title?24:goal?14:section?12:10.7
    if(section)y+=4
    const style=()=>{
      pdf.setFont('helvetica',title||section||goal?'bold':'normal').setFontSize(size).setTextColor(section||goal?'#6236bb':'#282238')
    }
    style()
    const rows=pdf.splitTextToSize(line,173) as string[]
    const step=size*.49
    if(y+Math.min(rows.length,3)*step+(section?8:0)>277){pdf.addPage();page();style();y=21}
    for(const row of rows){
      if(y>274){pdf.addPage();page();style();y=21}
      pdf.text(row,18,y)
      y+=step
    }
    y+=section?1.5:1
  })
  pdf.save('CV-'+company.replace(/[^\p{L}0-9-]+/gu,'-').slice(0,60)+'.pdf')
}
