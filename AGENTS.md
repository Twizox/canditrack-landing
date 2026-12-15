# AGENTS.md — Règles et repères d'ingénierie CandiTrack

Ce fichier résume les règles non négociables pour tout humain ou agent IA intervenant sur le dépôt `Vinc3e/canditrack-landing`.

## 1. Stack et architecture à préserver

- **Frontend** : React 19, TypeScript, Vite 7, Tailwind CSS 4, Lucide React, `jsPDF`, `pdfjs-dist`, `fflate`.
- **Polices** : `@fontsource-variable/inter` et `@fontsource-variable/plus-jakarta-sans` (subset `latin` local uniquement via `src/fonts.css`, zéro CDN externe).
- **Backend campagne** : Node.js 24 (`server/api.mjs`, `server/db.mjs`, `server/release.mjs`, `server/report.mjs`) avec `node:sqlite`.
- **Ne pas migrer** vers Next.js ni ajouter de dépendance tierce distante ou de service IA distant.

## 2. Contraintes pédagogiques et protocole expérimental

- **7 éléments de la landing** : titre, sous-titre, trois bénéfices (Personnaliser, Organiser, Progresser), preuve authentique (masquée jusqu'à validation), CTA unique (« Rejoindre la liste d'attente »), formulaire, mentions RGPD.
- **Slogan** : « Ne postulez pas plus. Postulez mieux. »
- **Protocole figé** : ne pas modifier les 3 questions, leurs réponses, leur ordre ni les seuils (`minimum: 100`, `days: 21`, `go: 15`, `pivot: 5`) dans `src/protocol.json` sans accord explicite.
- **Isolation campagne (`VITE_RELEASE=yes`)** : `vite.config.ts` remplace `./Workspace` par `src/WorkspaceOff.tsx`. L'espace candidat ne doit jamais être exposé en mode campagne ni sur `#equipe`.
- **Honnêteté** : ne jamais inventer de preuve, témoignage, statistique, compétence CV ou capacité IA indisponible.

## 3. Direction artistique et design system

- **Direction retenue** : **Editorial Forest** (voir `docs/DESIGN_SYSTEM.md`).
- **Source de vérité CSS** : `src/tokens.css` (couleurs, espacements, rayons, ombres, motion tokens) et `src/motion.css`.
- **Interdit** : réintroduire le violet/lavande générique, les valeurs hexadécimales dispersées hors tokens, ou des animations bloquant le rendu sans respect de `prefers-reduced-motion`.

## 4. Double cible de build

- `npm run build` : build autonome hors ligne (`dist/index.html`, compatible `file://`, CSP `connect-src 'none'`, pré-rendu SSR actif dans les deux modes démo et campagne).
- `npm run build:web` : build web optimisé avec code splitting (`React.lazy` sur `Workspace` et `CvStudio`, chunks séparés `vendor-react`, `vendor-jspdf`, `vendor-pdfjs`) + pré-rendu SSR + `robots.txt`.
- **SEO & indexation** : `<meta name="robots" content="noindex,nofollow" />` reste actif par défaut. L'indexation ne peut être activée que par `VITE_RELEASE=yes` **et** `VITE_INDEXABLE=yes`.

## 5. Sécurité et confidentialité (dépôt public)

- Ne jamais committer de secret, donnée personnelle, entretien brut, CV réel, export ou base `.sqlite`.
- Traitement CV **100 % local** en mémoire vive uniquement (jamais persisté dans `sessionStorage`/`localStorage`).
- Maintenir `isEvalSupported: false`, validation des magic bytes PDF/DOCX, limites 8 Mo / 15 pages / 40 000 car. et case de confirmation avant export PDF.

## 6. Vérifications obligatoires avant PR

```sh
npm run typecheck
npm test
npm run build
npm run build:web
npm audit --omit=dev --audit-level=high
```
