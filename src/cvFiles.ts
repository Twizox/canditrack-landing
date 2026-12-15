import { Unzip, UnzipInflate, inflateSync, strFromU8 } from 'fflate'
import type { jsPDF } from 'jspdf'

const MAX_FILE_BYTES = 8 * 1024 * 1024
const MAX_XML_BYTES = 12 * 1024 * 1024
const MAX_TEXT_CHARS = 40000
const MAX_PDF_PAGES = 15

type Library = typeof import('pdfjs-dist')
type PDF = { lib: Library; worker: InstanceType<Library['PDFWorker']> }

// PDF.js est embarqué compressé (environ 1,7 Mo → 0,5 Mo). Il n’est décompressé qu’au premier usage,
// puis la bibliothèque et son worker sont partagés par la lecture des CV et par l’aperçu.
const unpack = (data: string) =>
  URL.createObjectURL(
    new Blob([inflateSync(Uint8Array.from(atob(data), c => c.charCodeAt(0)))], {
      type: 'text/javascript',
    }),
  )

let loaded: Promise<PDF> | undefined
export function loadPDF() {
  loaded ??= (async () => {
    const [{ default: reader }, { default: worker }] = await Promise.all([
      import('pdfjs-dist/build/pdf.min.mjs?deflate'),
      import('pdfjs-dist/build/pdf.worker.min.mjs?deflate'),
    ])
    const address = unpack(reader)
    try {
      const lib = (await import(/* @vite-ignore */ address)) as Library
      lib.GlobalWorkerOptions.workerSrc = unpack(worker)
      return { lib, worker: new lib.PDFWorker() }
    } finally {
      URL.revokeObjectURL(address)
    }
  })()
  loaded.catch(() => {
    loaded = undefined
  })
  return loaded
}

function hasMagicBytes(bytes: Uint8Array, expected: readonly number[]) {
  if (bytes.length < expected.length) return false
  for (let i = 0; i < expected.length; i++) {
    if (bytes[i] !== expected[i]) return false
  }
  return true
}

function extractDocxXml(bytes: Uint8Array): Uint8Array {
  // Magic bytes ZIP : PK\x03\x04
  if (!hasMagicBytes(bytes, [0x50, 0x4b, 0x03, 0x04])) {
    throw Error('Format DOCX invalide.')
  }
  let xmlChunks: Uint8Array[] = []
  let xmlBytes = 0
  let found = false
  let overflow = false
  let failed = false
  const target = 'word/document.xml'

  const unzipper = new Unzip(file => {
    if (file.name !== target) return
    found = true
    if (typeof file.originalSize === 'number' && file.originalSize > MAX_XML_BYTES) {
      overflow = true
      return
    }
    file.ondata = (err, chunk) => {
      if (err) {
        failed = true
        xmlChunks = []
        return
      }
      if (overflow || failed) return
      xmlBytes += chunk.byteLength
      if (xmlBytes > MAX_XML_BYTES) {
        overflow = true
        xmlChunks = []
        return
      }
      xmlChunks.push(chunk)
    }
    file.start()
  })
  unzipper.register(UnzipInflate)

  // Alimentation par tranches de 8 Ko pour borner la décompression RAM face aux ZIP bombs
  const CHUNK_SIZE = 8192
  for (let offset = 0; offset < bytes.byteLength && !overflow && !failed; offset += CHUNK_SIZE) {
    const end = Math.min(offset + CHUNK_SIZE, bytes.byteLength)
    unzipper.push(bytes.subarray(offset, end), end >= bytes.byteLength)
  }

  if (overflow) throw Error('Le document DOCX décompressé dépasse la limite autorisée.')
  if (failed || !found || xmlBytes === 0) throw Error('Contenu DOCX introuvable.')

  const merged = new Uint8Array(xmlBytes)
  let offset = 0
  for (const chunk of xmlChunks) {
    merged.set(chunk, offset)
    offset += chunk.byteLength
  }
  return merged
}

async function readPDF(bytes: Uint8Array) {
  // Magic bytes PDF : %PDF-
  if (!hasMagicBytes(bytes, [0x25, 0x50, 0x44, 0x46, 0x2d])) {
    throw Error('Format PDF invalide.')
  }
  const { lib, worker: pdfWorker } = await loadPDF()
  const loading = lib.getDocument({
    data: bytes,
    worker: pdfWorker,
    isEvalSupported: false,
    useSystemFonts: true,
    disableFontFace: true,
  } as Parameters<Library['getDocument']>[0])
  try {
    const doc = await loading.promise
    if (doc.numPages > MAX_PDF_PAGES) throw Error('Limitez le document à 15 pages.')
    const lines: string[] = []
    for (let i = 1; i <= doc.numPages; i++) {
      const page = await doc.getPage(i)
      const content = await page.getTextContent()
      let y: number | undefined
      let line = ''
      for (const item of content.items) {
        if (!('str' in item)) continue
        if (y !== undefined && Math.abs(y - item.transform[5]) > 4 && line) {
          lines.push(line.trim())
          line = ''
        }
        line += item.str + ' '
        y = item.transform[5]
        if (item.hasEOL) {
          lines.push(line.trim())
          line = ''
        }
      }
      if (line.trim()) lines.push(line.trim())
    }
    return lines.join('\n')
  } finally {
    await loading.destroy()
  }
}

export async function readDocument(file: File) {
  if (file.size > MAX_FILE_BYTES) throw Error('Choisissez un fichier de moins de 8 Mo.')
  const ext = file.name.split('.').pop()?.toLowerCase()
  let text = ''
  try {
    if (ext === 'txt') {
      text = await file.text()
    } else if (ext === 'docx') {
      const xml = extractDocxXml(new Uint8Array(await file.arrayBuffer()))
      const doc = new DOMParser().parseFromString(strFromU8(xml), 'application/xml')
      if (doc.getElementsByTagName('parsererror').length > 0) throw Error('XML invalide.')
      text = Array.from(doc.getElementsByTagNameNS('*', 'p'), p =>
        Array.from(p.getElementsByTagNameNS('*', 't'), t => t.textContent).join(''),
      ).join('\n')
    } else if (ext === 'pdf') {
      text = await readPDF(new Uint8Array(await file.arrayBuffer()))
    } else {
      throw Error('Extension non prise en charge.')
    }
  } catch (err) {
    if (
      err instanceof Error &&
      (err.message.includes('15 pages') || err.message.includes('décompressé'))
    ) {
      throw err
    }
    throw Error(
      'Lecture impossible. Utilisez un PDF texte non protégé, un DOCX ou un TXT, ou collez le texte.',
    )
  }
  if (!text.trim()) {
    throw Error('Aucun texte détecté. Pour un document scanné, collez le texte directement.')
  }
  if (text.length > MAX_TEXT_CHARS) {
    throw Error('Le document est trop long. Collez uniquement les passages utiles.')
  }
  return text.trim()
}

export async function renderPreview(doc: jsPDF, canvas: HTMLCanvasElement, num: number) {
  const { lib, worker: pdfWorker } = await loadPDF()
  const loading = lib.getDocument({
    data: new Uint8Array(doc.output('arraybuffer')),
    worker: pdfWorker,
    isEvalSupported: false,
    useSystemFonts: true,
    disableFontFace: false,
  } as Parameters<Library['getDocument']>[0])
  try {
    const file = await loading.promise
    const page = await file.getPage(num)
    const viewport = page.getViewport({ scale: 1.75 })
    canvas.width = Math.round(viewport.width)
    canvas.height = Math.round(viewport.height)
    await page.render({ canvas, viewport }).promise
  } finally {
    await loading.destroy()
  }
}
