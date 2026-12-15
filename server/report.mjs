import {db,test} from './db.mjs'
import p from '../src/protocol.json' with {type:'json'}
import c from '../src/validation.json' with {type:'json'}
const rows=db.prepare(`SELECT source, count(*) AS visitors, count(s.visitor) AS signups
 FROM visitors v LEFT JOIN signups s ON s.visitor=v.id
 WHERE v.answer=? GROUP BY source`).all(p.questions[0].answers[0])
const totals=rows.reduce((t,r)=>({source:'Total',visitors:t.visitors+r.visitors,signups:t.signups+r.signups}),
 {source:'Total',visitors:0,signups:0})
const ratio=r=>r.visitors ? 100*r.signups/r.visitors : null
console.table([...rows,totals].map(r=>({...r,conversion:r.visitors?ratio(r).toFixed(2)+' %':'—'})))
const rate=ratio(totals)
if(test) console.log('Simulation hors campagne')
else if(Date.now()<Date.parse(c.end)) console.log('Résultat provisoire')
else if(totals.visitors<p.minimum || process.env.CT_COUNT_VERIFIED!=='yes') console.log('Non concluant — volume ou fiabilité insuffisants')
else console.log(rate>=p.go?'GO':rate>=p.pivot?'PIVOT':'KILL')
