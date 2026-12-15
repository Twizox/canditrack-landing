export type Offer = {
  id:string
  company:string
  position:string
  city:string
  mode:string
  duration:string
  description:string
  skills:string[]
}
export const examples:Offer[] = [
  {id:'web',company:'Kanso',position:'Développeur front-end',city:'Paris',mode:'Hybride',duration:'12 mois',
    description:'Au sein de l’équipe produit, développez un tableau de suivi en React. Transformez les maquettes Figma en composants accessibles, écrivez les tests et participez aux revues de code.',
    skills:['React','TypeScript','CSS','Git','Accessibilité','Tests unitaires']},
  {id:'design',company:'Atelier Plume',position:'Designer UX/UI',city:'Lyon',mode:'Hybride',duration:'24 mois',
    description:'Concevez le parcours de réservation d’une application mobile. Préparez des prototypes, observez les utilisateurs pendant les tests et documentez les composants du design system.',
    skills:['Figma','Prototypage','Tests utilisateurs','Design system','Accessibilité']},
  {id:'data',company:'Noria',position:'Data analyst',city:'Bordeaux',mode:'Sur site',duration:'12 mois',
    description:'Analysez les parcours clients et les abandons de panier. Nettoyez les données, écrivez des requêtes SQL et présentez chaque semaine un tableau de bord à l’équipe commerciale.',
    skills:['SQL','Python','Excel','Power BI','Statistiques']},
  {id:'marketing',company:'Sève',position:'Assistant marketing digital',city:'Lille',mode:'Télétravail',duration:'12 mois',
    description:'Préparez le calendrier éditorial, créez les visuels des campagnes et suivez le trafic du site. Proposez des améliorations à partir des performances de chaque publication.',
    skills:['SEO','Canva','Réseaux sociaux','Google Analytics','Rédaction']},
  {id:'project',company:'Mistral & Co',position:'Chef de projet digital',city:'Nantes',mode:'Hybride',duration:'24 mois',
    description:'Accompagnez la refonte du site vitrine. Recueillez les besoins, coordonnez les livraisons des designers et développeurs et préparez les démonstrations de fin de sprint.',
    skills:['Gestion de projet','Figma','Agile','Jira','Tests utilisateurs']},
  {id:'admin',company:'Opale Réseaux',position:'Administrateur systèmes et réseaux',city:'Rennes',mode:'Sur site',duration:'24 mois',
    description:'Accompagnez les équipes dans le déploiement des postes de travail. Suivez les incidents, documentez les procédures de sauvegarde et assurez le support des utilisateurs.',
    skills:['Linux','Windows Server','Active Directory','Support','Réseaux','PowerShell']},
]
export const sample = `Camille Martin
Lyon · Disponible en septembre
Master en développement web et design numérique, 2026–2028

Expériences et projets
Site associatif · 2026
Création de maquettes Figma et animation de tests utilisateurs pour simplifier le parcours d’inscription.

Projet de groupe · 2025
Développement d’un tableau de bord en React et TypeScript. Mise en page responsive en CSS et suivi des modifications avec Git.

Association étudiante · 2025
Gestion de projet en équipe, création de visuels sur Canva et rédaction pour les réseaux sociaux.

Compétences
Figma, React, TypeScript, CSS, Git, SQL, Excel et Canva

Langues
Français et anglais`
const keywords = [...new Set([...examples.flatMap(o=>o.skills),'JavaScript','Java','C#','C++','PHP','Node.js','Vue.js','Angular','WordPress','Docker','Kubernetes','AWS','Azure','HTML','Sass','Django','Laravel','Spring','PostgreSQL','MySQL','MongoDB','API REST','GraphQL','Flutter','Swift','Kotlin','Next.js','Tailwind CSS','React Native','Illustrator','Photoshop','InDesign','Adobe XD','Notion','Scrum','Communication','Vente','Prospection','CRM','Comptabilité','Logistique','Recrutement','Relation client','Anglais','Espagnol','Allemand','PowerPoint','Tableau','Analyse de données','Machine learning','Cybersécurité','Maintenance','Autonomie','Travail en équipe'])]
export const normalize=(text:string)=>text.normalize('NFD').replace(/[\u0300-\u036f]/g,'').toLowerCase().replace(/[^a-z0-9+#]+/g,' ').trim()
export const contains=(text:string,skill:string)=>(' '+normalize(text)+' ').includes(' '+normalize(skill)+' ')
export function parseSkills(text:string){
  return keywords.filter(k=>contains(text,k)).sort((a,b)=>normalize(text).indexOf(normalize(a))-normalize(text).indexOf(normalize(b)))
}
export function findEvidence(cv:string,skills:string[]){
  const lines=cv.split(/\n+/).map(l=>l.trim()).filter(Boolean)
  return skills.map(skill=>{
    const candidates=lines.filter(line=>contains(line,skill) && !/@|https?:|\b(?:sans|aucune?|non|pas de|jamais|ne maîtrise pas|à apprendre|débuter en)\b/i.test(line))
    return {skill,line:candidates.find(l=>l.length>45)??candidates[0]??''}
  })
}
export function prepare(cv:string,position:string,skills:string[],highlights:string[]){
  const [name,...rest]=cv.trim().replace(/\r/g,'').split('\n')
  const heading=/^(expériences?( professionnelles?| et projets)?|projets?( personnels?| académiques?)?|formations?|compétences.*|langues|profil|parcours.*|certifications?|loisirs|centres d’intérêt)\s*:?$/i
  const firstHeading=rest.findIndex(l=>heading.test(l.trim()))
  const headerEnd=firstHeading>=0 && firstHeading<6 ? firstHeading : Math.max(0,rest.findIndex(l=>!/@|\d{2}[ .-]\d{2}|https?:|linkedin|github|disponible/i.test(l)))
  const contact=rest.slice(0,headerEnd)
  const sections:string[][]=[]
  for(const line of rest.slice(headerEnd)){
    if(!sections.length||heading.test(line.trim()))sections.push([])
    sections[sections.length-1].push(line)
  }
  const body=sections.map(section=>{
    if(!/^(expériences?|projets?)/i.test(section[0]))return section.join('\n')
    const blocks=section.slice(1).join('\n').trim().split(/\n\s*\n/)
    const score=(block:string)=>skills.filter(s=>contains(block,s)).length+
      (highlights.some(s=>block.includes(s))?100:0)
    return section[0]+'\n'+blocks.sort((a,b)=>score(b)-score(a)).join('\n\n')
  })
  return [name,'Objectif · '+position,...contact,...(skills.length?['','Compétences ciblées',skills.join(' • ')]:[]),'',...body].join('\n').replace(/\n{3,}/g,'\n\n')
}
