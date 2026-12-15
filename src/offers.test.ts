import { describe, expect, it } from 'vitest'
import { contains, findEvidence, normalize, parseSkills } from './offers'

describe('normalize', () => {
  it('retire accents, majuscules et ponctuation, garde + et #', () => {
    expect(normalize('  Réseaux, Sécurité & C++ / C#  ')).toBe('reseaux securite c++ c#')
  })
})

describe('contains', () => {
  it('cherche un mot entier, sans tenir compte des accents', () => {
    expect(contains('Développement en React et TypeScript', 'react')).toBe(true)
    expect(contains('Expérience Reactive', 'React')).toBe(false)
    expect(contains('Sécurité réseau', 'Securite')).toBe(true)
  })
  it('ne confond pas « tableau de bord » avec l’outil Tableau', () => {
    expect(contains('Création d’un tableau de bord', 'Tableau')).toBe(false)
    expect(contains('Visualisation avec Tableau', 'Tableau')).toBe(true)
  })
  it('ne confond pas « réseaux sociaux » avec la compétence Réseaux', () => {
    expect(contains('Animation des réseaux sociaux', 'Réseaux')).toBe(false)
    expect(contains('Administration des réseaux', 'Réseaux')).toBe(true)
  })
})

describe('parseSkills', () => {
  it('repère les compétences connues dans l’ordre du texte', () => {
    expect(parseSkills('Vous utiliserez Docker puis Python et SQL.')).toEqual(['Docker', 'Python', 'SQL'])
  })
})

describe('findEvidence', () => {
  it('ignore les lignes négatives et les coordonnées', () => {
    const cv = 'camille@example.invalid · React\nPas de Docker pour l’instant\nProjet en React et TypeScript'
    expect(findEvidence(cv, ['React', 'Docker', 'TypeScript'])).toEqual([
      { skill: 'React', line: 'Projet en React et TypeScript' },
      { skill: 'Docker', line: '' },
      { skill: 'TypeScript', line: 'Projet en React et TypeScript' },
    ])
  })
})
