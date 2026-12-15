import {createServer} from 'node:http'
import {db,test} from './db.mjs'
import c from '../src/validation.json' with {type:'json'}
import p from '../src/protocol.json' with {type:'json'}

if (!test) await import('./release.mjs')
const origin = test ? 'http://127.0.0.1:5175' : process.env.CT_ORIGIN || 'https://vinc3e.github.io'
if (!test && (new URL(origin).protocol!=='https:' || new URL(origin).origin!==origin))
  throw Error('CT_ORIGIN doit être une origine HTTPS sans chemin, par exemple https://exemple.fr')
const [qualification,method,time] = p.questions
const visit = db.prepare('INSERT OR IGNORE INTO visitors VALUES (?,?,?,?)')
const lookup = db.prepare('SELECT answer FROM visitors WHERE id=?')
const signup = db.prepare('INSERT OR IGNORE INTO signups VALUES (?,?,?,?,?,?)')
const validId = /^[a-f0-9]{8}-[a-f0-9]{4}-4[a-f0-9]{3}-[89ab][a-f0-9]{3}-[a-f0-9]{12}$/i

const server = createServer(async (req,res)=>{
  function reply(status) {
    res.writeHead(status,{'Content-Type':'application/json','Cache-Control':'no-store'})
    res.end(JSON.stringify({ok:status===200}))
  }
  if(req.headers.origin!==origin) return reply(403)
  res.setHeader('Access-Control-Allow-Origin',origin)
  res.setHeader('Access-Control-Allow-Methods','POST, OPTIONS')
  res.setHeader('Access-Control-Allow-Headers','Content-Type')
  if(req.method==='OPTIONS') return reply(204)
  if(req.method!=='POST' || !['/visit','/signup'].includes(req.url)) return reply(405)
  if(req.headers['content-type']!=='application/json') return reply(415)
  const now=Date.now()
  if(!test && (now<Date.parse(c.start) || now>=Date.parse(c.end))) return reply(410)
  try {
    let size=0
    const chunks=[]
    for await(const chunk of req) {
      size+=chunk.length
      if(size>4096) return reply(413)
      chunks.push(chunk)
    }
    const data=JSON.parse(Buffer.concat(chunks).toString())
    const {id,answer,source,email,recontact}=data
    if(typeof id!=='string' || !validId.test(id) || !qualification.answers.includes(answer)) return reply(400)
    if(req.url==='/visit') {
      if(!p.sources.includes(source)) return reply(400)
      visit.run(id,source,answer,now)
      // Première réponse et premier canal conservés pour toute la campagne.
      return reply(lookup.get(id)?.answer===answer?200:409)
    }
    if(lookup.get(id)?.answer!==answer || !method.answers.includes(data.method) ||
       !time.answers.includes(data.time) || typeof recontact!=='boolean' ||
       typeof email!=='string' || email.length>254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
       return reply(400)
    if(test && !email.endsWith('@example.invalid')) return reply(400)
    signup.run(id,email.toLowerCase(),data.method,data.time,Number(recontact),now)
    // Même réponse en cas de doublon pour préserver la confidentialité des adresses.
    reply(200)
  } catch(error) {
    reply(error instanceof SyntaxError || error instanceof TypeError ? 400 : 500)
  }
})
server.requestTimeout=15000
server.listen(Number(process.env.PORT ?? 8787),'127.0.0.1',()=>console.log('Collecte locale',server.address().port,test?'simulation':'campagne'))
export default server
