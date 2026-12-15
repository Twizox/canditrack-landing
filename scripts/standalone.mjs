import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const file = name => readFileSync('dist/' + name)
const data = (name, type) =>
  'data:' + type + ';base64,' + file(name).toString('base64')

const release = process.env.VITE_RELEASE === 'yes'
const indexable = release && process.env.VITE_INDEXABLE === 'yes'
const siteUrl = (process.env.VITE_SITE_URL || '').replace(/\/+$/, '')

const validation = JSON.parse(readFileSync('src/validation.json', 'utf8'))
const apiOrigin = (() => {
  if (!release || !validation.api) return ''
  try {
    return new URL(validation.api).origin
  } catch {
    return ''
  }
})()

const source = file('index.html').toString()
const script = source.match(/<script [^>]+src="\/canditrack-landing\/([^"]+)"[^>]*><\/script>/)
const style = source.match(/<link [^>]+href="\/canditrack-landing\/([^"]+\.css)"[^>]*>/)
if (!script || !style) throw Error('Ressources Vite introuvables')

const css = file(style[1])
  .toString()
  .replace(/\/canditrack-landing\/(assets\/[\w.-]+\.woff2)/g, (_, path) =>
    data(path, 'font/woff2'),
  )
const js = file(script[1]).toString().replaceAll('</script', '<\\/script')

// Pré-rendu SSR actif dans les deux modes (démo ET campagne validée)
let initial = ''
const vite = await createServer({
  mode: release ? 'production' : 'development',
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})
try {
  const { App } = await vite.ssrLoadModule('/src/main.tsx')
  initial = renderToStaticMarkup(createElement(App))
    .replace(/<link [^>]*>/g, '')
    .replace(
      /src="[^"]*mark\.svg"/g,
      () => 'src="data:image/svg+xml;base64,' + readFileSync('src/mark.svg').toString('base64') + '"',
    )
} finally {
  await vite.close()
}

// Politique CSP durcie (toujours injectée APRÈS <meta charset="UTF-8" />)
const csp = release
  ? `default-src 'none'; script-src 'unsafe-inline'; style-src 'unsafe-inline'; font-src data:; img-src data: 'self'; connect-src ${apiOrigin || "'none'"}; object-src 'none'; form-action 'none'; base-uri 'none'`
  : `default-src 'none'; script-src 'unsafe-inline' blob:; worker-src blob:; style-src 'unsafe-inline'; font-src data:; img-src data: blob:; connect-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'`

let html = source
  .replace(
    '<meta charset="UTF-8" />',
    `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`,
  )
  .replace(/<script id="local-open">[\s\S]*?<\/script>/, '')
  .replace(/<div id="root">[\s\S]*?<\/div>/, () => '<div id="root">' + initial + '</div>')
  .replace(style[0], () => '<style>' + css + '</style>')
  // Retirer la balise script du <head> et la placer en fin de <body> pour un FCP/LCP quasi instantané
  .replace(script[0], '')
  .replace('</body>', () => `<script type="module">${js}</script>\n  </body>`)
  .replace(/\/canditrack-landing\/(assets\/[\w.-]+\.svg)/g, (_, path) =>
    data(path, 'image/svg+xml'),
  )
  .replace(
    /href="\.\/favicon-48\.png"/,
    () => `href="data:image/png;base64,${readFileSync('public/favicon-48.png').toString('base64')}"`,
  )
  .replace(
    /href="\.\/apple-touch-icon\.png"/,
    () => `href="data:image/png;base64,${readFileSync('public/apple-touch-icon.png').toString('base64')}"`,
  )

if (release && !indexable) {
  // En campagne non indexable, garder un aperçu neutre pour ne pas dévoiler la promesse avant la qualification
  html = html
    .replace(
      /<meta\s+name="description"[\s\S]*?\/>/,
      '<meta name="description" content="CandiTrack, projet étudiant sur la recherche d’alternance." />',
    )
    .replace(
      /<meta\s+property="og:description"[\s\S]*?\/>/,
      '<meta property="og:description" content="Une question rapide sur votre recherche d’alternance." />',
    )
}

if (indexable) {
  html = html.replace(
    '<meta name="robots" content="noindex,nofollow" />',
    '<meta name="robots" content="index,follow" />',
  )
}

if (release && siteUrl) {
  html = html.replace(
    '</head>',
    `    <link rel="canonical" href="${siteUrl}/" />\n  </head>`,
  )
}

writeFileSync('dist/index.html', html)
