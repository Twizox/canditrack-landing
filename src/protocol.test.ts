import { describe, expect, it } from 'vitest'
import { strToU8, zipSync } from 'fflate'
import protocol from './protocol.json'
import validation from './validation.json'
import { isWorkspaceRoute, workspacePaths } from './routes'
import { readDocument } from './cvFiles'

describe('protocole expérimental figé', () => {
  it('préserve les 3 questions figées dans l’ordre et les seuils expérimentaux', () => {
    expect(protocol.questions).toHaveLength(3)
    expect(protocol.questions[0].answers).toEqual(['Oui', 'Non'])
    expect(protocol.questions[1].answers).toHaveLength(5)
    expect(protocol.questions[2].answers).toHaveLength(5)
    expect(protocol.minimum).toBe(100)
    expect(protocol.days).toBe(21)
    expect(protocol.go).toBe(15)
    expect(protocol.pivot).toBe(5)
  })

  it('maintient la collecte et la preuve fermées par défaut', () => {
    expect(validation.verbatimApproved).toBe(false)
    expect(validation.privacyApproved).toBe(false)
    expect(validation.quote).toBe('')
    expect(validation.api).toBe('')
  })
})

describe('routage espace candidat', () => {
  it('reconnaît exactement les 6 routes de l’espace candidat', () => {
    expect(workspacePaths).toHaveLength(6)
    for (const path of workspacePaths) {
      expect(isWorkspaceRoute(path)).toBe(true)
    }
    expect(isWorkspaceRoute('')).toBe(false)
    expect(isWorkspaceRoute('#equipe')).toBe(false)
    expect(isWorkspaceRoute('#inconnu')).toBe(false)
  })
})

describe('défenses d’import documentaire (cvFiles)', () => {
  it('rejette les fichiers dépassant 8 Mo', async () => {
    const big = new File([new Uint8Array(8 * 1024 * 1024 + 1)], 'trop-gros.txt', {
      type: 'text/plain',
    })
    await expect(readDocument(big)).rejects.toThrow(/8 Mo/)
  })

  it('rejette les faux PDF et faux DOCX sans magic bytes valides', async () => {
    const fakePdf = new File(['not a pdf'], 'fake.pdf', { type: 'application/pdf' })
    const fakeDocx = new File(['not a zip'], 'fake.docx')
    await expect(readDocument(fakePdf)).rejects.toThrow(/Lecture impossible/)
    await expect(readDocument(fakeDocx)).rejects.toThrow(/Lecture impossible/)
  })

  it('lit un fichier TXT valide et refuse un fichier vide ou trop long', async () => {
    const ok = new File(['Camille Martin\nReact TypeScript'], 'cv.txt', { type: 'text/plain' })
    await expect(readDocument(ok)).resolves.toBe('Camille Martin\nReact TypeScript')

    const empty = new File(['   \n  '], 'vide.txt', { type: 'text/plain' })
    await expect(readDocument(empty)).rejects.toThrow(/Aucun texte détecté/)

    const hugeText = new File(['a'.repeat(40001)], 'long.txt', { type: 'text/plain' })
    await expect(readDocument(hugeText)).rejects.toThrow(/trop long/)
  })

  it('bloque un DOCX surdimensionné (protection ZIP bomb > 12 Mo décompressés)', async () => {
    const bombXml = '<w:document><w:body><w:p><w:t>' + 'A'.repeat(12 * 1024 * 1024 + 1024) + '</w:t></w:p></w:body></w:document>'
    const zipped = zipSync({ 'word/document.xml': strToU8(bombXml) }, { level: 9 })
    expect(zipped.byteLength).toBeLessThan(200 * 1024)
    const bombDocx = new File([new Uint8Array(zipped)], 'bomb.docx')
    await expect(readDocument(bombDocx)).rejects.toThrow(/décompressé|Lecture impossible/)
  })
})
