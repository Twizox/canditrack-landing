export const companies = [
  {
    name: 'demo.kanso',
    company: 'Kanso Studio',
    jobs: [
      [
        'Développeur front-end React F/H',
        'Paris',
        'Hybride',
        '12 mois',
        'React, TypeScript, CSS, Git, Accessibilité, Tests unitaires',
        'Dans une équipe de cinq personnes, développez un tableau de suivi des commandes. Transformez les maquettes Figma en composants React, améliorez la navigation au clavier et écrivez les tests des formulaires. Pour le CV, privilégiez un projet web dont vous pouvez expliquer les choix techniques.',
      ],
      [
        'Développeur back-end Node.js F/H',
        'Nantes',
        'Télétravail',
        '24 mois',
        'Node.js, TypeScript, PostgreSQL, API REST, Docker, Git',
        'Participez à la création d’une API de réservation de salles. Modélisez les créneaux dans PostgreSQL, gérez les conflits de réservation et documentez les routes. Un projet étudiant avec une base relationnelle suffit pour illustrer votre expérience.',
      ],
    ],
  },
  {
    name: 'demo.plume',
    company: 'Atelier Plume',
    jobs: [
      [
        'Designer UX/UI F/H',
        'Lyon',
        'Hybride',
        '24 mois',
        'Figma, Prototypage, Tests utilisateurs, Design system, Accessibilité',
        'Repensez le parcours de réservation d’un atelier sur mobile. Préparez deux prototypes, organisez des tests avec des utilisateurs et expliquez les améliorations retenues. Présentez dans votre portfolio une décision de conception guidée par un retour utilisateur.',
      ],
      [
        'Assistant marketing digital F/H',
        'Lille',
        'Télétravail',
        '12 mois',
        'SEO, Rédaction, Canva, Réseaux sociaux, Analyse de trafic',
        'Préparez le lancement d’une collection de papeterie. Créez le calendrier éditorial, rédigez les fiches produits et comparez les performances des publications. Un exemple d’article ou de campagne menée en cours est bienvenu.',
      ],
    ],
  },
  {
    name: 'demo.noria',
    company: 'Noria Décision',
    jobs: [
      [
        'Data analyst F/H',
        'Bordeaux',
        'Hybride',
        '12 mois',
        'SQL, Python, Power BI, Excel, Statistiques',
        'Aidez les responsables de magasins à anticiper les ruptures de stock. Rapprochez les historiques de ventes et les livraisons, contrôlez la qualité des données et construisez un tableau de bord Power BI. Valorisez une analyse dont vous avez présenté les conclusions.',
      ],
      [
        'Assistant contrôle de gestion F/H',
        'Toulouse',
        'Sur site',
        '24 mois',
        'Excel, Tableaux croisés dynamiques, Power Query, Comptabilité, Analyse budgétaire',
        'Accompagnez la clôture mensuelle de trois agences. Rapprochez les factures des budgets, analysez les écarts et automatisez un rapport avec Power Query. Décrivez un exercice de gestion ou une mission associative où vous avez suivi un budget.',
      ],
    ],
  },
  {
    name: 'demo.lierre',
    company: 'Maison Lierre',
    jobs: [
      [
        'Chargé de recrutement F/H',
        'Rennes',
        'Sur site',
        '12 mois',
        'Recrutement, Communication, Excel, Rédaction, Organisation',
        'Accompagnez les responsables de boutique dans le recrutement de leurs équipes. Rédigez les annonces, planifiez les entretiens et préparez le parcours d’intégration. Mettez en avant une expérience de coordination ou d’accueil.',
      ],
      [
        'Commercial B2B F/H',
        'Strasbourg',
        'Hybride',
        '24 mois',
        'Prospection, CRM, Vente, Négociation, Relation client',
        'Développez un portefeuille de boutiques indépendantes avec votre tuteur. Préparez les rendez-vous, construisez des propositions commerciales et suivez les relances dans le CRM. Une expérience de vente ou de partenariat associatif peut illustrer votre candidature.',
      ],
    ],
  },
]
export const fictive =
  'Offre fictive pour la démonstration de CandiTrack. Aucune candidature ne sera transmise.'
export function offer([position, city, mode, duration, skills, description]) {
  return { position, city, mode, duration, skills, description: description + '\n\n' + fictive }
}
