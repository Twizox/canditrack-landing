import { ArrowUpRight } from 'lucide-react'

const studyUrl = 'https://corporate.apec.fr/home/nos-etudes/toutes-nos-etudes/rechercher-son-alternance-dans-le-superieur-bac-3-et-plus.html'

/** Enquête externe sur le besoin, indépendante de la mesure de la campagne. */
export function SearchFigures() {
  return (
    <section className="search-figures" aria-labelledby="study-title">
      <div className="study-heading">
        <h2 id="study-title">La recherche d’alternance en chiffres</h2>
        <p>Enquête auprès de 832 alternants préparant un diplôme de niveau bac +3 ou plus.</p>
        <a href={studyUrl} referrerPolicy="no-referrer">
          Étude de l’Apec, mars 2025 <ArrowUpRight size={16} aria-hidden="true" />
        </a>
      </div>
      <p className="study-stat">
        <strong>47<span> %</span></strong>
        ont envoyé au moins <b>20 candidatures</b> pour trouver leur alternance.
      </p>
      <p className="study-stat">
        <strong>77<span> %</span></strong>
        ont passé des entretiens avec <b>plusieurs entreprises</b>.
      </p>
    </section>
  )
}
