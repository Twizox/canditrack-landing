import { describe, expect, it } from 'vitest'
import { generate } from './localModel'
import { examples, sample, type Offer } from './offers'
import { makePDF } from './resumePDF'

const offer = (id: string) => examples.find(o => o.id === id)!

describe('generate', () => {
  it.each([
    ['web', 'Développement', 'tech'],
    ['design', 'Design', 'studio'],
    ['data', 'Données', 'tech'],
    ['marketing', 'Communication', 'studio'],
    ['project', 'Gestion de projet', 'classic'],
    ['admin', 'Infrastructure', 'tech'],
    ['cloud', 'Infrastructure', 'tech'],
    ['rh', 'Ressources humaines', 'classic'],
    ['sales', 'Commerce', 'classic'],
  ])('classe l’offre %s dans le domaine %s', (id, domain, layout) => {
    const result = generate(sample, offer(id))
    expect(result.domain).toBe(domain)
    expect(result.layout).toBe(layout)
  })

  it('adapte le CV d’exemple à l’offre de développeur front-end', () => {
    const { cv, direct, missing } = generate(sample, offer('web'))
    expect(cv.name).toBe('Camille Martin')
    expect(cv.title).toBe('Développeur front-end · Alternance')
    expect(direct).toEqual(expect.arrayContaining(['React', 'TypeScript', 'CSS', 'Git']))
    expect(missing).toEqual(expect.arrayContaining(['Accessibilité', 'Tests unitaires']))
    expect(cv.experience.split('\n')[0]).toBe('Projet de groupe · 2025')
    expect(cv.skills.split('\n').slice(0, 2)).toEqual(['React', 'TypeScript'])
  })

  it('n’ajoute aucune compétence absente du CV', () => {
    const { cv, direct } = generate(sample, offer('sales'))
    expect(direct).toEqual([])
    expect(cv.skills).not.toMatch(/Prospection|CRM|Vente/)
  })

  it('range les rubriques reconnues', () => {
    const source = 'Alex Dupont\nalex@example.invalid\n\nFormation\nBTS SIO, 2024\n\nCompétences\nLinux, Docker\n\nLangues\nAnglais'
    const { cv } = generate(source, offer('cloud'))
    expect(cv.contact).toBe('alex@example.invalid')
    expect(cv.education).toBe('BTS SIO, 2024')
    expect(cv.languages).toBe('Anglais')
    expect(cv.skills.split('\n')).toEqual(['Linux', 'Docker'])
  })

  it('reste neutre pour une offre importée hors des exemples', () => {
    const custom: Offer = { id: 'x', company: 'Acme', position: 'Assistant', city: '', mode: '', duration: '', description: 'Missions variées.', skills: [] }
    expect(generate(sample, custom).cv.profile).toContain('rejoindre Acme en alternance au poste de Assistant')
  })
})

describe('makePDF', () => {
  it.each(['tech', 'studio', 'classic'] as const)('compose un PDF A4 avec la présentation %s', layout => {
    const { cv } = generate(sample, offer('web'))
    const pdf = makePDF(cv, layout, 'Kanso')
    expect(pdf.getNumberOfPages()).toBeGreaterThanOrEqual(1)
    expect(new TextDecoder().decode(pdf.output('arraybuffer')).startsWith('%PDF-')).toBe(true)
  })
})
