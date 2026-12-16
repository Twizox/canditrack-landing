import {
  createCipheriv,
  createDecipheriv,
  createHmac,
  randomBytes,
  scrypt,
  timingSafeEqual,
} from 'node:crypto'
import { promisify } from 'node:util'

const derive = promisify(scrypt)
export function vault(secret) {
  if (!/^[a-f0-9]{64}$/i.test(secret ?? '') || new Set(secret).size < 8)
    throw Error('Clé serveur CT_MASTER_KEY manquante ou invalide')
  const root = Buffer.from(secret, 'hex')
  const key = (label) => createHmac('sha256', root).update(label).digest()
  const encryption = key('ct-data-v1')
  const index = (value) => createHmac('sha256', key('ct-index-v1')).update(value).digest('hex')
  function seal(label, value) {
    const iv = randomBytes(12)
    const cipher = createCipheriv('aes-256-gcm', encryption, iv)
    cipher.setAAD(Buffer.from(label))
    const data = Buffer.concat([cipher.update(JSON.stringify(value), 'utf8'), cipher.final()])
    return Buffer.concat([iv, cipher.getAuthTag(), data]).toString('base64url')
  }
  function open(label, encoded) {
    const bytes = Buffer.from(encoded, 'base64url')
    const cipher = createDecipheriv('aes-256-gcm', encryption, bytes.subarray(0, 12))
    cipher.setAAD(Buffer.from(label))
    cipher.setAuthTag(bytes.subarray(12, 28))
    return JSON.parse(Buffer.concat([cipher.update(bytes.subarray(28)), cipher.final()]).toString())
  }
  return { seal, open, index }
}

const options = { N: 131072, r: 8, p: 1, maxmem: 192 * 1024 * 1024 }
export function validPassword(value) {
  return typeof value === 'string' && value.trim().length >= 15 && value.length <= 128
}
export async function makeHash(password, salt = randomBytes(16).toString('hex')) {
  const digest = await derive(password, salt, 64, options)
  return salt + '.' + digest.toString('hex')
}
export async function matches(password, stored) {
  const candidate = await makeHash(password, stored?.split('.')[0])
  return !!stored && timingSafeEqual(Buffer.from(candidate), Buffer.from(stored))
}
