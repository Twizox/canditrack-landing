import { readFileSync, writeFileSync } from 'node:fs'
import { createServer } from 'vite'
import { createElement } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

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

const source = readFileSync('dist/index.html', 'utf8')
const vite = await createServer({
  mode: release ? 'production' : 'development',
  server: { middlewareMode: true, hmr: false },
  appType: 'custom',
  optimizeDeps: { noDiscovery: true },
})

let initial = ''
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

// CSP adaptée au build web découpé en chunks locaux ('self')
const csp = release
  ? `default-src 'none'; script-src 'self'; style-src 'self'; font-src 'self'; img-src 'self' data:; connect-src ${apiOrigin || "'none'"}; object-src 'none'; form-action 'none'; base-uri 'none'`
  : `default-src 'none'; script-src 'self' blob:; worker-src 'self' blob:; style-src 'self' 'unsafe-inline'; font-src 'self'; img-src 'self' data: blob:; connect-src 'none'; object-src 'none'; form-action 'none'; base-uri 'none'`

let html = source
  .replace(
    '<meta charset="UTF-8" />',
    `<meta charset="UTF-8" />\n    <meta http-equiv="Content-Security-Policy" content="${csp}" />`,
  )
  .replace(/<script id="local-open">[\s\S]*?<\/script>/, '')
  .replace(/<div id="root">[\s\S]*?<\/div>/, () => '<div id="root">' + initial + '</div>')

if (release && siteUrl) {
  html = html.replace('</head>', `    <link rel="canonical" href="${siteUrl}/" />\n  </head>`)
}

if (indexable && siteUrl) {
  html = html.replace(
    '<meta name="robots" content="noindex,nofollow" />',
    '<meta name="robots" content="index,follow" />',
  )
  writeFileSync('dist/robots.txt', `User-agent: *\nAllow: /\nSitemap: ${siteUrl}/sitemap.xml\n`)
  writeFileSync(
    'dist/sitemap.xml',
    `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n  <url>\n    <loc>${siteUrl}/</loc>\n  </url>\n</urlset>\n`,
  )
} else {
  // Ne jamais bloquer le crawl par robots.txt quand noindex est actif (permet aux moteurs de lire noindex)
  writeFileSync('dist/robots.txt', 'User-agent: *\nAllow: /\n')
}

writeFileSync('dist/index.html', html)
