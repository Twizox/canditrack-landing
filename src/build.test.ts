import { describe, expect, it } from 'vitest'
import { inflateSync, strFromU8 } from 'fflate'
import packed from '../package.json?deflate'
import raw from '../package.json?raw'

describe('import ?deflate (vite.config.ts)', () => {
  it('restitue exactement le fichier après décompression', () => {
    const bytes = Uint8Array.from(atob(packed), c => c.charCodeAt(0))
    expect(strFromU8(inflateSync(bytes))).toBe(raw)
    expect(packed.length).toBeLessThan(raw.length)
  })
})
