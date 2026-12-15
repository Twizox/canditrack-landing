import {jsPDF} from 'jspdf'
import type {Resume,Layout} from './localModel'

const clean=(s:string)=>s.normalize('NFC').replace(/[\u202f\u00a0]/g,' ').replace(/[●▪◦]/g,'•').replace(/[\u200b\u00ad]/g,'')
export const designs={
  tech:{name:'Technique',paper:'#172d42',accent:'#006f72',soft:'#b2f3df'},
  studio:{name:'Créatif',paper:'#f4e9e3',accent:'#9a4438',soft:'#8b3c30'},
  classic:{name:'Classique',paper:'#fbfaf5',accent:'#285849',soft:'#285849'}
}
export function makePDF(data:Resume,layout:Layout,company:string){
  const pdf=new jsPDF({unit:'mm',format:'a4',compress:true,putOnlyUsedFonts:true})
  const cv={...data}
  for(const key of Object.keys(cv) as (keyof Resume)[])cv[key]=clean(cv[key].trim())
  const {accent,paper,soft}=designs[layout]
  const tech=layout==='tech',art=layout==='studio',classic=layout==='classic'
  const ink='#192532',muted='#465465',gray='#d9dfe1'
  const display=tech?'helvetica':'times'
  pdf.setProperties({title:'CV · '+cv.name+' · '+company,author:cv.name})
  function font(size:number,color=ink,bold=false,family='helvetica'){
    pdf.setFont(family,bold?'bold':'normal').setFontSize(size).setTextColor(color)
  }
  function line(x:number,y:number,end:number,color=gray,weight=.25){
    pdf.setDrawColor(color).setLineWidth(weight).line(x,y,end,y)
  }
  const shortName=cv.name||'Curriculum vitae'
  const initial=shortName.split(/\s+/).slice(0,2).map(s=>s[0]).join('').toUpperCase()
  function top(){
    if(tech){
      pdf.setFillColor(paper).rect(0,0,66,297,'F')
      pdf.setFillColor(soft).roundedRect(12,15,20,20,4,4,'F')
      font(17,paper,true);pdf.text(initial,22,27.5,{align:'center'})
      line(37,25,54,'#538083',.5)
    }
    if(art){
      pdf.setFillColor(paper).rect(0,0,210,61,'F')
      pdf.setFillColor('#d28c73').circle(182,29,14,'F')
      pdf.setFillColor('#f4e9e3').circle(178,25,10,'F')
      pdf.setDrawColor(accent).setLineWidth(.5).circle(171,34,11)
      pdf.setFillColor(accent).circle(176,40,4,'F')
    }
    if(classic){
      line(17,12,193,accent,.8)
      line(17,14,193,accent,.18)
    }
    const x=tech?77:17, w=tech?119:art?136:176
    let size=tech?26:art?33:30
    font(size,ink,true,display)
    while(size>18&&pdf.getTextWidth(shortName)>w){font(--size,ink,true,display)}
    const names=pdf.splitTextToSize(shortName,w) as string[]
    let y=tech?26:31
    for(const n of names){if(y>260){pdf.addPage();y=22}pdf.text(n,classic?105:x,y,{align:classic?'center':'left'});y+=size*.39}
    font(12,accent,true)
    for(const title of pdf.splitTextToSize(cv.title,w) as string[]){
      if(y>267){pdf.addPage();y=22;font(12,accent,true)}
      pdf.text(title,classic?105:x,y,{align:classic?'center':'left'});y+=5.8
    }
    if(tech)line(x,y+3,196,accent,.7)
    if(classic)line(17,y+2,193,accent,.4)
    return art?Math.max(y+8,75):y+15
  }
  const firstY=top()
  const startPage=pdf.getNumberOfPages()
  const left=tech?77:17
  const sideX=tech?12:art?148:17
  const sidebar=tech||art
  const sideW=tech?43:48
  const mainW=tech?118:art?119:176
  const sidebarStart=tech?50:firstY
  const first=sidebar?['profile','experience','education'] as const:['contact','profile','skills','experience','education','languages','other'] as const
  const labels={profile:'Profil',experience:art?'Projets et expériences':'Expériences et projets',education:'Formation',skills:tech?'Savoir-faire':'Compétences',contact:'Contact',languages:'Langues',other:'Compléments'}
  function column(keys:readonly (keyof typeof labels)[],rail:boolean){
    let y=rail?sidebarStart:firstY
    const x=rail?sideX:left,w=rail?sideW:mainW
    const dark=rail&&tech
    let page=startPage
    pdf.setPage(page)
    function need(h:number){
      if(y+h<280)return
      page++
      if(page>pdf.getNumberOfPages()){
        pdf.addPage()
        if(tech)pdf.setFillColor(paper).rect(0,0,66,297,'F')
      }
      pdf.setPage(page);y=22
    }
    function heading(title:string){
      need(25)
      font(rail?9:10,dark?soft:accent,true)
      pdf.setCharSpace(.38)
      const name=title.toUpperCase()
      pdf.text(name,x,y)
      pdf.setCharSpace(0)
      const after=x+pdf.getTextWidth(name)+name.length*.38+4
      if(after<x+w-3)line(after,y-1,x+w,dark?'#527984':art?'#e7c2b9':gray)
      y+=8
    }
    function paragraph(value:string,bold=false,bullet=false,small=false){
      const size=rail?10.3:small?10.5:bold?12:11
      const color=dark?'#f7faff':bold?ink:muted
      font(size,color,bold)
      const rows=pdf.splitTextToSize(value,w-(bullet?4.5:0)) as string[]
      const step=size*.54
      need(Math.min(rows.length,3)*step+(bold?6:0))
      rows.forEach((s,i)=>{
        need(step)
        if(bullet&&i===0)pdf.setFillColor(dark?soft:accent).circle(x+.8,y-1.1,.62,'F')
        font(size,color,bold);pdf.text(s,x+(bullet?4.5:0),y);y+=step
      })
      y+=rail?1.8:1.25
    }
    for(const key of keys){
      const text=cv[key]
      if(!text)continue
      if(classic&&key==='contact'){
        paragraph(text.split('\n').join('   ·   '),false,false,true);y+=4;continue
      }
      heading(labels[key])
      if(key==='skills'){
        const list=text.split(/[,;\n•]+/).map(s=>s.trim()).filter(Boolean)
        if(rail)list.forEach(s=>paragraph(s,false,true))
        else paragraph(list.join('   /   '))
      }else if(key==='experience'||key==='education'){
        for(const block of text.split(/\n\s*\n/)){
          const rows=block.split('\n').filter(Boolean)
          rows.forEach((r,i)=>{
            const bullet=/^[-•–]\s+/.test(r)
            paragraph(r.replace(/^[-•–]\s+/,''),!bullet&&i===0&&r.length<85,bullet)
          })
          y+=4
        }
      }else text.split('\n').filter(Boolean).forEach(s=>paragraph(s))
      y+=6
    }
  }
  column(first,false)
  if(sidebar)column(['contact','skills','languages','other'],true)
  const pages=pdf.getNumberOfPages()
  for(let page=1;page<=pages;page++){
    pdf.setPage(page)
    line(left,284,194,gray)
    font(8,muted)
    pdf.text(String(page).padStart(2,'0')+'   /   '+String(pages).padStart(2,'0'),194,290,{align:'right'})
    pdf.text('CANDIDATURE    /    '+clean(company).slice(0,36).toUpperCase(),left,290)
  }
  return pdf
}
