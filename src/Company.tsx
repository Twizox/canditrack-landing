import { Boxes, ChartNoAxesColumn, Cloud, Feather, Layers, Leaf, Network, Sprout, Wind } from 'lucide-react'
import type { Offer } from './offers'

const marks = new Map([
  ['web', [Boxes,4] as const], ['design', [Feather,5] as const], ['data', [ChartNoAxesColumn,1] as const],
  ['cloud', [Cloud,1] as const], ['project', [Wind,4] as const], ['marketing', [Sprout,2] as const],
  ['admin', [Network,3] as const], ['rh', [Leaf,3] as const], ['sales', [Layers,0] as const],
])

export function Company({offer}:{offer:Offer}){
  const [Icon,tint] = marks.get(offer.id) ?? [null,offer.company.charCodeAt(0)%6]
  return <span aria-hidden="true" className={'monogram tint'+tint}>
    {Icon?<Icon size={22} strokeWidth={2}/>:offer.company[0]?.toUpperCase()}
  </span>
}
