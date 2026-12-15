<div align="center">

<img src="src/mark.svg" width="72" alt="Logo CandiTrack">

# CandiTrack

**Ne postulez pas plus. Postulez mieux.**  
De l’offre d’alternance au CV personnalisé, puis au suivi des relances.

[Télécharger la démo hors ligne](https://github.com/Vinc3e/canditrack-landing/actions/workflows/build.yml) · [Guide rapide](#essayer-avec-un-cv-fictif) · [Modèles de CV](#trois-présentations-pdf) · [Design System](docs/DESIGN_SYSTEM.md) · [Audit & Métriques](docs/AUDIT_AND_METRICS.md)

</div>

> **Note de visibilité et confidentialité**  
> Le dépôt est actuellement public sur GitHub. Ne déposez aucune donnée personnelle, transcription d’entretien, CV réel, justificatif signé ou secret dans le dépôt. La collecte réelle et la publication publique restent désactivées par défaut.
>
> Pour tester la démo hors ligne depuis [Compilation privée](https://github.com/Vinc3e/canditrack-landing/actions/workflows/build.yml), téléchargez l’artefact **CandiTrack-demo**, décompressez l’archive et ouvrez **CandiTrack.html** dans votre navigateur.

## La recherche d’alternance en chiffres

L’accueil présente trois bénéfices pour les candidats, de la personnalisation du CV au suivi des relances. L’[étude de l’Apec publiée en mars 2025](https://corporate.apec.fr/home/nos-etudes/toutes-nos-etudes/rechercher-son-alternance-dans-le-superieur-bac-3-et-plus.html) porte sur 832 alternants préparant un diplôme de niveau bac +3 ou plus. Parmi eux, 47 % ont envoyé au moins 20 candidatures et 77 % ont passé des entretiens avec plusieurs entreprises. Ces chiffres décrivent leur recherche. L’efficacité de CandiTrack reste à mesurer.

La démo ne collecte aucune réponse. La citation d’entretien reste masquée tant que sa diffusion n’est pas validée.

[![Accueil de CandiTrack avec les trois bénéfices et les chiffres de l’Apec](docs/landing.png)](docs/landing.png)

[Voir l’accueil sur mobile](docs/landing-mobile.png)

![Accueil de Camille avec les actions du jour, les candidatures en cours et le prochain entretien](docs/espace.png)

## Se repérer dans l’espace candidat

Sur ordinateur, le menu reste à gauche. Sur mobile, six raccourcis restent accessibles en bas de l’écran. Les actions à faire et le prochain rendez-vous apparaissent avant la liste des candidatures.

| Sur mobile | Ce que vous pouvez faire |
| --- | --- |
| **Accueil** | Voir les priorités du jour et ouvrir une liste en touchant son compteur. |
| **Offres** | Rechercher un poste, filtrer le mode de travail et masquer les annonces déjà suivies. |
| **CV** | Choisir une offre, importer un CV et passer de **Modifier le CV** à **Aperçu et PDF**. |
| **Suivi** | Changer un statut, noter un échange ou retrouver l’annonce d’origine. |
| **Actions** | Cocher une tâche ou utiliser **Annuler** juste après. Pour la rouvrir plus tard, décochez-la dans **Terminées**. |
| **Agenda** | Consulter les entretiens à venir et retrouver les rendez-vous passés. |

Les animations de l’avion, des panneaux et des compteurs suivent une grammaire GPU (`transform`/`opacity`) et respectent `prefers-reduced-motion`.

<details>
<summary><strong>Voir la recherche d’offres et le suivi</strong></summary>

![Catalogue et annonce sélectionnée avec les missions et les compétences demandées](docs/offres.png)

![Suivi des candidatures avec filtres et badges de statut](docs/candidatures.png)

</details>

## Essayer avec un CV fictif

1. Ouvrez **Espace candidat**. Dans **Offres**, sélectionnez le poste de développeur front-end chez Kanso et cliquez sur **Adapter mon CV**.
2. Choisissez **Utiliser un exemple**, puis **Générer mon CV**. Le projet React passe en tête des expériences.
3. Relisez le profil et les compétences. Modifiez une rubrique pour voir le PDF se mettre à jour. Sélectionnez une présentation et confirmez votre relecture pour télécharger le fichier.
4. Cliquez sur **Ajouter à mes candidatures**. Une action de suivi apparaît dans le tableau de bord. Pour prévoir un entretien, ouvrez la candidature, sélectionnez le statut **Entretien** et renseignez le créneau.

Les neuf annonces de départ et le profil de Camille sont fictifs. Vous pouvez aussi importer une annonce. Elle rejoint le catalogue de l’onglet et devient la source de sa candidature. Le poste, l’entreprise et la ville restent ceux de l’offre. Une offre ne peut être suivie qu’une fois.

![Smart CV avec les compétences repérées, les rubriques modifiables et le PDF technique](docs/smart-cv.png)

## Trois présentations PDF

| Technique | Créatif | Classique |
| :---: | :---: | :---: |
| [![CV avec colonne bleu nuit](docs/web.png)](docs/web.png) | [![CV avec bandeau illustré](docs/design.png)](docs/design.png) | [![CV en une colonne](docs/sales.png)](docs/sales.png) |
| Développement, données, infrastructure | Design, communication | Commerce, gestion, RH |

La présentation proposée reste modifiable. L’aperçu affiche les pages du PDF qui sera téléchargé. Le texte est sélectionnable.

## Comment fonctionne Smart CV ?

| Étape | Traitement sur l’appareil |
| --- | --- |
| Lecture | Extraction locale du texte des PDF, DOCX et TXT jusqu’à 8 Mo (vérification magic bytes, 15 pages max PDF, 12 Mo max XML décompressé). Un scan sans couche de texte nécessite une transcription. |
| Analyse | Un classifieur par régression logistique apprend à distinguer douze domaines à partir de courts exemples en français fournis avec l’application. Il analyse le titre, les compétences et les missions. |
| Adaptation | Les expériences sont classées selon la proximité entre domaines, les formulations communes et les compétences citées. Un modèle de rédaction assemble l’accroche. Les termes absents sont signalés séparément et ne sont jamais inventés. |
| Reformulation facultative | Si le navigateur expose une [API Prompt compatible avec le français](https://developer.chrome.com/docs/ai/prompt-api?hl=fr), une commande propose de reformuler l’accroche ou les expériences avec son modèle local. Un téléchargement initial peut être proposé. La suggestion reste soumise à votre relecture. |
| Export | Les rubriques modifiées sont composées en A4 avec jsPDF et affichées avec PDF.js (`isEvalSupported: false`). |

<details>
<summary><strong>Confidentialité et stockage local</strong></summary>

L’**espace candidat** est une simulation sans compte. Les offres importées, les candidatures, les tâches et les notes restent dans le stockage de session de l’onglet. **Réinitialiser la démo** recharge les exemples.

Le CV est traité en mémoire et ne rejoint pas le stockage de session. Téléchargez le PDF avant de quitter l’outil ou de recharger la page. La démo ne transmet aucune candidature aux employeurs et ne collecte aucune inscription.

</details>

## Développement

Prérequis · Node.js 24 (`>= 22.13`) et npm

```sh
npm ci
npm run dev
```

Ouvrez le chemin `/canditrack-landing/` sur le serveur indiqué.

| Commande | Résultat |
| --- | --- |
| `npm run typecheck` | Vérification TypeScript stricte (`tsc --noEmit`). |
| `npm test` | Exécution de la suite de tests unitaires Vitest (`offers`, `localModel`, `protocol`, `cvFiles`). |
| `npm run build` | Build autonome hors ligne `dist/index.html` (compatible `file://`, pré-rendu SSR et CSP durcie). |
| `npm run build:web` | Build web optimisé avec code splitting (`React.lazy` sur `Workspace` et `CvStudio`), pré-rendu SSR et `robots.txt`. |
| `npm run preview` | Consultation du build sur un serveur local (`127.0.0.1`). |
| `npm run release` | Vérification des validations (`server/release.mjs`) avant compilation de la campagne. |

### Repères dans le code

- [tokens.css](src/tokens.css), [fonts.css](src/fonts.css) et [motion.css](src/motion.css) définissent le design system **Editorial Forest**, les polices locales latines et la grammaire de mouvement.
- [mark.svg](src/mark.svg) et [Flight.tsx](src/Flight.tsx) portent l’identité visuelle, le logo et les illustrations avion/horizon.
- [main.tsx](src/main.tsx) et [styles.css](src/styles.css) gèrent la landing page, la qualification préalable et la liste d’attente.
- [Workspace.tsx](src/Workspace.tsx) et [workspace.css](src/workspace.css) gèrent le tableau de bord, les candidatures, actions et entretiens.
- [Opportunities.tsx](src/Opportunities.tsx) relie les offres au parcours Smart CV.
- [localModel.ts](src/localModel.ts), [cvFiles.ts](src/cvFiles.ts), [CvStudio.tsx](src/CvStudio.tsx) et [resumePDF.ts](src/resumePDF.ts) pilotent l’analyse locale, l’import sécurisé et les trois modèles PDF A4.
- [scripts/standalone.mjs](scripts/standalone.mjs) et [scripts/build-web.mjs](scripts/build-web.mjs) produisent respectivement le fichier autonome `file://` et le build web optimisé.
- [AGENTS.md](AGENTS.md), [docs/DESIGN_SYSTEM.md](docs/DESIGN_SYSTEM.md), [docs/AUDIT_AND_METRICS.md](docs/AUDIT_AND_METRICS.md) et [docs/HANDOFF.md](docs/HANDOFF.md) documentent la démarche produit, l’architecture et les mesures vérifiées.

## Campagne de test de la promesse

> La collecte est fermée dans la démo et `noindex,nofollow` reste actif par défaut. Les étapes ci-dessous concernent une éventuelle campagne ultérieure après validation humaine complète.

La page de campagne conserve la qualification avant exposition à la promesse, un seul appel à l’action (« Rejoindre la liste d’attente ») et les trois questions de la fiche de gel. Le profil de démonstration n’y est pas accessible (exclu à la compilation via `WorkspaceOff.tsx`). Le suffixe `#equipe` permet un essai sans mesure.

<details>
<summary><strong>Protocole, hébergement de l’API et conditions de publication</strong></summary>

### Mesure proposée avant signature

Les trois formulations figées sont dans `src/protocol.json`. La première réponse précède l’exposition à la promesse, puis figure en lecture seule dans le formulaire. Le visiteur peut quitter la page sans s’inscrire. Le rapport retient seulement les « Oui ». La recherche active en France repose sur le ciblage de la diffusion, sans géolocalisation ni question ajoutée.

Un identifiant aléatoire et la réponse initiale sont conservés dans le stockage local du navigateur pour la campagne, puis purgés automatiquement une fois `config.end` dépassé. Ajouter `?utm_source=linkedin`, `discord`, `groupes`, `ecoles` ou `recommandations` au lien de diffusion. Une valeur inconnue est classée en accès direct.

### API et données privées

Si GitHub Pages est réactivé, il hébergera seulement les fichiers statiques publiés. Héberger séparément `server/` avec `src/protocol.json` et `src/validation.json` sur un serveur Node 24 disposant d’un volume persistant privé (`CT_DATA_DIR` absolu hors du dépôt). Placer un proxy HTTPS avec limitation de débit devant `POST`/`OPTIONS` `/visit` et `/signup`, adapter `CT_ORIGIN`, et désactiver les journaux contenant des données personnelles. Aucun accès HTTP de lecture aux réponses.

Seul l’opérateur autorisé exécute `npm run report` avec le même dossier privé. Décision après clôture (≥ 100 visiteurs qualifiés et `CT_COUNT_VERIFIED=yes`) : GO ≥ 15 %, PIVOT 5–15 %, KILL < 5 %.

Pour un essai technique isolé : `CT_MODE=test` + `CT_DATA_DIR` temporaire hors dépôt côté API, et `VITE_LOCAL_TEST=yes` sur `127.0.0.1:5175` côté client (accepte uniquement `@example.invalid`).

### Publication manuelle de la campagne

1. Confirmer la fiche signée, les dates réelles, la méthode de comptage, la transcription/autorisation de V03 et les mentions RGPD (durée ≥ 21 jours). Conserver les justificatifs hors du dépôt.
2. Compléter `src/validation.json` uniquement avec les informations publiques.
3. Lancer manuellement le workflow **Publication CandiTrack** sur `main` avec les trois confirmations.

</details>
