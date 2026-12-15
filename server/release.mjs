import config from '../src/validation.json' with {type:'json'}
import protocol from '../src/protocol.json' with {type:'json'}

const missing = Object.entries(config).filter(([,v])=>v !== true && (typeof v !== 'string' || !v.trim()))
if (missing.length) throw Error('Publication bloquée. Champs à confirmer : '+missing.map(([key])=>key).join(', '))
const dates = [config.signedOn,config.start,config.end].map(value=>Date.parse(value))
if (!dates.every(Number.isFinite) || dates[0]>dates[1] || dates[2]-dates[1]<protocol.days*86400000 || dates[2]<=Date.now())
  throw Error('Signature, période ou durée du test invalide')
for (const value of [config.api,config.contactUrl]) {
  const url = new URL(value)
  if (url.protocol!=='https:' || url.username || url.password || url.search || url.hash) throw Error('URL HTTPS publique attendue')
}
if (config.api.endsWith('/')) throw Error('Retirer la barre finale de l’URL de collecte')
