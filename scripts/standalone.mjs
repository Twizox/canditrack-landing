import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const file = name => readFileSync('dist/' + name)
const data = (name, type) => 'data:' + type + ';base64,' + file(name).toString('base64')
const source = file('index.html').toString()
const script = source.match(/<script [^>]+src="\/canditrack-landing\/([^"]+)"[^>]*><\/script>/)
const style = source.match(/<link [^>]+href="\/canditrack-landing\/([^"]+\.css)"[^>]*>/)
if (!script || !style) throw Error('Ressources Vite introuvables')
const css = file(style[1]).toString().replace(/\/canditrack-landing\/(assets\/[\w.-]+\.woff2)/g,
  (_,path)=>data(path,'font/woff2'))
  .replace(/\/canditrack-landing\/(assets\/[\w.-]+\.jpg)/g,(_,path)=>data(path,'image/jpeg'))
const js = file(script[1]).toString().replaceAll('</script','<\\/script')
const release = process.env.VITE_RELEASE === 'yes'
// Le premier écran est pré-rendu dans le HTML, pour la démo comme pour la campagne : il s’affiche avant
// l’exécution du JavaScript, sans page provisoire ni décalage. La campagne pré-rend la question de qualification.
const vite = await createServer({ server: { middlewareMode:true, hmr:false }, appType:'custom', optimizeDeps:{noDiscovery:true} })
let initial
try {
  const { App } = await vite.ssrLoadModule('/src/main.tsx')
  initial = renderToStaticMarkup(createElement(App)).replace(/<link [^>]*>/g,'')
    .replace(/src="[^"]*mark\.svg"/g,()=> 'src="data:image/svg+xml;base64,'+readFileSync('src/mark.svg').toString('base64')+'"')
} finally { await vite.close() }
if (!initial) throw Error('Pré-rendu vide')
const html = source
  // La démo n’envoie rien ; la campagne doit pouvoir joindre l’API de collecte.
  .replace('<head>', release ? '<head>' : `<head><meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'; base-uri 'none'">`)
  .replace(/<script id="local-open">[\s\S]*?<\/script>/,'')
  .replace(/<div id="root">[\s\S]*?<\/div>/,()=>'<div id="root">'+initial+'</div>')
  .replace(style[0],()=>'<style>'+css+'</style>')
  // Le module s’exécute de toute façon après la lecture du HTML : placé en fin de page,
  // il ne retarde plus le premier affichage pendant son téléchargement.
  .replace(script[0],'')
  .replace('</body>',()=>'<script type="module">'+js+'</script>\n  </body>')
  .replace(/\/canditrack-landing\/(assets\/[\w.-]+\.svg)/g,(_,path)=>data(path,'image/svg+xml'))
writeFileSync('dist/index.html',html)
