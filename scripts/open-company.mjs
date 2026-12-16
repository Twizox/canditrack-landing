import { chromium, request } from 'playwright-core'
import { companies } from './companies-sample.mjs'
const company = companies[Number(process.argv[2]) - 1]
if (!company) throw Error('Choix invalide')
const check = process.argv.includes('--check')
const origin = 'http://127.0.0.1:8790'
const chunks = []
for await (const chunk of process.stdin) chunks.push(chunk)
const password = Buffer.concat(chunks).toString('utf8').trim()
if (password.length !== 44) throw Error('Accès local non disponible')
const api = await request.newContext({
  baseURL: origin,
  extraHTTPHeaders: { Origin: origin, 'X-CT-Request': '1', 'Content-Type': 'application/json' },
  timeout: 6500,
})
let signedIn = false
async function post(action, data = {}) {
  const response = await api.post('/api/' + action, { data, maxRedirects: 0 })
  if (!response.ok()) throw Error('Code HTTP ' + response.status())
  return response.json()
}
let browser
try {
  if (!(await post('state')).local) throw Error('Portail de test attendu.')
  const data = await post('login', { name: company.name, password })
  signedIn = true
  if (
    data.user?.role !== 'company' ||
    data.user.name !== company.name ||
    data.user.request.company !== company.company ||
    !company.jobs.every((j) =>
      data.offers.some((o) => o.company === company.company && o.position === j[0]),
    )
  )
    throw Error('Offres non disponibles.')
  console.log(company.company + ' : accès vérifié, ' + data.offers.length + ' offres.')
  if (!check) {
    browser = await chromium.launch({ channel: 'chrome', headless: false })
    const context = await browser.newContext({
      storageState: await api.storageState(),
      viewport: null,
    })
    const page = await context.newPage()
    await page.goto(origin + '/canditrack-landing/#gestion')
    await page.locator('.portal-grid').waitFor({ timeout: 10000 })
    console.log('Fermez la fenêtre pour terminer la session.')
    await new Promise((resolve) => {
      browser.once('disconnected', resolve)
      page.once('close', resolve)
    })
  }
} catch {
  console.error(
    'Connexion impossible. Vérifiez le serveur CandiTrack sur le port 8790, puis réessayez.',
  )
  process.exitCode = 1
} finally {
  if (signedIn) await post('logout').catch(() => {})
  if (browser) await browser.close().catch(() => {})
  await api.dispose()
}
