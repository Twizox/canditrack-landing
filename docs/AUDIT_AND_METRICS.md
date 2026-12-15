# Audit, Mesures Avant/Après, SEO & Sécurité — CandiTrack

Mesures réalisées localement sur la branche `feature/premium-ux-ui` (base `main` `1aa88c0`), avec Node.js 24, Chrome headless, Lighthouse, Playwright (`chromium`, `firefox`, `webkit`) et `@axe-core/playwright`.

> **Distinction labo / terrain** : toutes les métriques Lighthouse ci-dessous sont des **mesures de laboratoire** sur `vite preview` local (`127.0.0.1`). Aucune donnée terrain (CrUX / Search Console) n’existe tant que le site n’est pas publié.

---

## 1. Comparatif Performance & Poids des bundles (Avant / Après)

| Indicateur | Avant (`main` `1aa88c0`) | Après — Build Web (`build:web`) | Après — Autonome (`build`) |
| --- | --- | --- | --- |
| JS initial landing | 2 445,7 Ko (743,7 Ko gzip) | **242,8 Ko (76,9 Ko gzip, -90 %)** | 2 454,9 Ko (inliné fin `<body>`) |
| CSS initial landing | 52,4 Ko (14,9 Ko gzip) | **24,8 Ko (6,7 Ko gzip, -53 %)** | 54,1 Ko (12,3 Ko gzip) |
| Polices `.woff2` embarquées | 11 fichiers (269,8 Ko brut) | **2 fichiers latin (75,7 Ko, -72 %)** | **2 fichiers latin (75,7 Ko, -72 %)** |
| Chunks orphelins `jsPDF` (`html2canvas`/`canvg`/`dompurify`) | 392,0 Ko émis | **0 Ko (neutralisés)** | **0 Ko (neutralisés)** |
| Fichier autonome `dist/index.html` | 2,89 Mo (`<script>` dans `<head>`) | 17,5 Ko HTML pré-rendu SSR | **1,58 Mo (-45 %, PDF.js `?deflate`, `<script>` fin `<body>`)** |
| **Lighthouse Desktop — Performance** | 96 (LCP 1,1 s · CLS 0,01) | **100** (FCP 0,2 s · LCP **0,6 s** · TBT 0 ms · CLS **0**) | **98** (LCP **0,9 s** · TBT 0 ms · CLS 0,009) |
| **Lighthouse Mobile — Performance** | 60 (FCP 5,9 s · LCP 6,0 s · TBT 220 ms) | **96** (FCP **0,8 s** · LCP 2,7 s · TBT **0 ms** · CLS **0**) | 60–65 (contraint par le poids mono-fichier 2,64 Mo en 4G simulée) |
| **Lighthouse Accessibility** | 100 | **100** | **100** |
| **Lighthouse Best Practices** | 100 | **100** | **100** |
| **Lighthouse SEO** | 50 (3 échecs) | **66** (seul `noindex` volontaire actif) | **58** (`noindex` + absence `robots.txt` hors mode web) |

---

## 2. Audit SEO technique

- **Métadonnées ajoutées** : `<title>` métier, `<meta name="description">`, Open Graph complet (`og:title`, `og:description`, `og:image` `1200×630` dans `public/og-canditrack.png`), Twitter Card `summary_large_image`, favicons SVG/PNG/Apple Touch Icon, JSON-LD `WebApplication` véridique (sans faux avis ni prix).
- **Pré-rendu SSR corrigé** : `scripts/standalone.mjs` pré-rend désormais aussi le mode campagne (`VITE_RELEASE=yes`). Le HTML initial affiche la question de qualification réelle au lieu de l’ancien fallback contradictoire « Les inscriptions sont fermées ».
- **Indexation protégée** : `<meta name="robots" content="noindex,nofollow" />` reste actif sur toutes les démos et par défaut en campagne. L’activation future de l’indexation + `sitemap.xml` requiert explicitement `VITE_RELEASE=yes` et `VITE_INDEXABLE=yes`. En mode `noindex`, `robots.txt` autorise le crawl (`Allow: /`) pour permettre aux robots de lire la directive `noindex`.
- **Limite connue** : sur GitHub Pages en sous-chemin (`/canditrack-landing/`), `robots.txt` à la racine de l’hôte dépend de `vinc3e.github.io` ; la balise `<meta name="robots">` reste donc le contrôle prioritaire tant qu’un domaine propre n’est pas configuré.

---

## 3. Accessibilité (WCAG 2.2 AA)

- **axe-core (`@axe-core/playwright`, règles WCAG 2.0/2.1/2.2 A & AA)** :
  - **Avant** : 1 violation `serious` (`label-content-name-mismatch` sur le lien de navigation `Actions`) présente sur les 7 vues de l’espace candidat.
  - **Après** : **0 violation sur les 13 vues auditées** (9 vues desktop + 4 vues mobile : landing, gate `#equipe`, dashboard, offres, smart-cv, studio CV, candidatures, actions, entretiens).
- **Améliorations manuelles** : lien d’évitement clavier (`Aller au contenu principal`), landmark HTML5 `<main>` natif, `<time dateTime>`, `type="button"` explicite, focus visible `#145C4E`, contrastes vérifiés AA/AAA, alternative statique complète sous `prefers-reduced-motion: reduce`.
- **Responsive** : **0 débordement horizontal** vérifié aux largeurs `320, 390, 768, 1024, 1440, 1920 px`.
- **Limite** : un score automatisé (axe-core 0 violation + Lighthouse 100) ne remplace pas un audit complet au lecteur d’écran réel (NVDA / VoiceOver).

---

## 4. Sécurité & DevSecOps

- **Parsing documentaire (`src/cvFiles.ts`)** : ajout de `isEvalSupported: false` dans `renderPreview`, vérification des magic bytes (`%PDF-` et `PK\x03\x04`), contrôle de la taille réelle décompressée DOCX (plafond 12 Mo contre les ZIP bombs), bornes `maxLength` sur les zones de collage.
- **CSP durcie (`scripts/standalone.mjs`)** : injectée après `<meta charset="UTF-8" />` dans les deux modes (démo et campagne), incluant `object-src 'none'`, `form-action 'none'`, `base-uri 'none'`, `connect-src 'none'` en démo.
- **API de collecte (`server/api.mjs`, `server/db.mjs`)** : réponse `OPTIONS` `204` sans corps, en-têtes `X-Content-Type-Options: nosniff` et `Vary: Origin`, fenêtre temporelle fail-closed, limiteur de requêtes défensif en mémoire + `headersTimeout`/`keepAliveTimeout`, permissions SQLite `0o600` sur POSIX.
- **Client campagne (`src/main.tsx`)** : validation défensive `https://` sur `config.contactUrl`, purge automatique des clés `localStorage` expirées après fin de campagne, validation de structure de `sessionStorage` dans `Workspace.tsx`.
- **CI (`.github/workflows/*`)** : `npm audit --omit=dev --audit-level=high` (0 vulnérabilité), `npm run typecheck`, `npm test` ajouté à `demo.yml`, vérification du build web et assertions post-build d’isolation de `pages.yml`.

---

## 5. Synthèse des tests exécutés

- **Unitaires (`npm test` — Vitest)** : **30 / 30 PASS** (`offers.test.ts`, `localModel.test.ts`, `build.test.ts`, `protocol.test.ts` + protection ZIP-bomb DOCX).
- **E2E multi-navigateurs (Playwright)** : **Chromium PASS**, **Firefox PASS**, **WebKit PASS** (qualification `#equipe`, modale liste d’attente, dashboard + undo, offres, Smart CV, 3 modèles PDF, téléchargement `CV-Kanso.pdf`).
- **Fichier autonome `file://`** : **PASS** (rendu canvas PDF.js + téléchargement PDF `%PDF-` valide + 0 erreur console/CSP sous `connect-src 'none'`).
- **Isolation campagne (`VITE_RELEASE=yes`)** : **PASS** (pré-rendu SSR de la qualification, 0 occurrence de `Espace candidat`/`Camille Martin`/`Smart CV`, CSP présente).
