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
let initial = ''
if (process.env.VITE_RELEASE !== 'yes') {
  const vite = await createServer({ server: { middlewareMode:true, hmr:false }, appType:'custom', optimizeDeps:{noDiscovery:true} })
  try {
    const { App } = await vite.ssrLoadModule('/src/main.tsx')
    initial = renderToStaticMarkup(createElement(App)).replace(/<link [^>]*>/g,'')
      .replace(/src="[^"]*mark\.svg"/g,()=> 'src="data:image/svg+xml;base64,'+readFileSync('src/mark.svg').toString('base64')+'"')
  } finally { await vite.close() }
}
const html = source
  .replace('<head>', initial ? `<head><meta http-equiv="Content-Security-Policy" content="connect-src 'none'; form-action 'none'; base-uri 'none'">` : '<head>')
  .replace(/<script id="local-open">[\s\S]*?<\/script>/,'')
  .replace(/<div id="root">[\s\S]*?<\/div>/,match=>initial?'<div id="root">'+initial+'</div>':match)
  .replace(style[0],()=>'<style>'+css+'</style>')
  .replace(script[0],()=>'<script type="module">'+js+'</script>')
  .replace(/\/canditrack-landing\/(assets\/[\w.-]+\.svg)/g,(_,path)=>data(path,'image/svg+xml'))
writeFileSync('dist/index.html',html)
