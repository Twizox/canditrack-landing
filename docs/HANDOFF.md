# CandiTrack — État de passation (HANDOFF)

**Branche active** : `feature/premium-ux-ui` (basée sur `origin/main` à `1aa88c0`, intégrant PR #1).  
**Statut global** : **Phases 1 à 11 terminées et vérifiées · Phase 12 (commits, push, PR & contrôle CI) en cours.**

---

## 1. Résumé exécutif

- **Direction artistique retenue** : **Editorial Forest** (`#132623` Encre, `#145C4E` Vert forêt, `#F6F4EE` Ivoire, `#FCFBF8` Papier, `#E5EFE8` Sauge, `#B34B2A` Terracotta). Rupture complète avec le violet/lavande générique.
- **Identité & branding** : nouveau logo géométrique `src/mark.svg` (arc C + avion origami), favicons (`public/favicon-48.png`, `public/apple-touch-icon.png`), image Open Graph LinkedIn (`public/og-canditrack.png` 1200×630), illustrations `Flight` et `Panorama` entièrement redessinées sans filtre SVG animé coûteux.
- **Design system & motion** : `src/tokens.css`, `src/fonts.css` (subset latin local uniquement, -72 % poids polices), `src/motion.css` (animations GPU `transform`/`opacity`, respect intégral de `prefers-reduced-motion`). Suppression de `src/interface.css` (CSS unifié sans surcharges en cascade).
- **Contraintes pédagogiques préservées** : 7 éléments de la landing, slogan « Ne postulez pas plus. Postulez mieux. », 3 piliers (Personnaliser, Organiser, Progresser), 3 questions figées dans `src/protocol.json`, preuve masquée, collecte désactivée, espace candidat isolé via `WorkspaceOff.tsx` en `VITE_RELEASE=yes` et masqué sur `#equipe`.
- **Performance & SEO** : double cible `npm run build` (autonome `file://`) + `npm run build:web` (code splitting `React.lazy` sur `Workspace` et `CvStudio`, -90 % JS initial sur la landing), pré-rendu SSR actif dans les deux modes démo et campagne, `noindex,nofollow` conservé par défaut, JSON-LD `WebApplication`, Open Graph et Twitter Cards.
- **Accessibilité & Sécurité** : **0 violation axe-core WCAG 2.2 AA** sur 13 vues desktop/mobile, 0 débordement de 320 à 1920 px, skip-link préservant le routage hash, `isEvalSupported: false` dans `readPDF` et `renderPreview`, validation magic bytes PDF/DOCX, décompression DOCX par tranches de 8 Ko (anti-ZIP-bomb > 12 Mo), durcissement CSP dans `standalone.mjs` et `prerender-web.mjs`, API `server/api.mjs` (204 sans corps, `nosniff`, `Vary: Origin`, fenêtre fail-closed, `CT_RATE_MAX` validé, support opt-in `CT_TRUST_PROXY_HEADER`).

---

## 2. Vérifications exécutées sur l'état final

| Contrôle | Résultat | Preuve / Détails |
| --- | --- | --- |
| `npm run typecheck` | **PASS** | `tsc --noEmit`, 0 erreur |
| `npm test` | **PASS** | 30 / 30 tests Vitest (`offers`, `localModel`, `build`, `protocol` + ZIP-bomb DOCX) |
| `npm audit --omit=dev --audit-level=high` | **PASS** | 0 vulnérabilité |
| `npm run build:web` + Lighthouse Desktop | **PASS** | Perf **100** (LCP 0,6 s · CLS 0) · A11y **100** · BP **100** · SEO **66** (seul `noindex` volontaire) |
| `npm run build:web` + Lighthouse Mobile | **PASS** | Perf **96** (+36 pts vs 60 · FCP 0,8 s · TBT 0 ms · CLS 0) · A11y **100** · BP **100** |
| `npm run build` (autonome) + `file://` | **PASS** | 1,58 Mo (-45 %, `?deflate`), canvas PDF.js + `CV-Kanso.pdf` (`%PDF-`) valides, 0 erreur CSP/console |
| E2E multi-navigateurs (Playwright) | **PASS** | **Chromium**, **Firefox**, **WebKit** tous verts |
| axe-core WCAG 2.2 AA (13 vues) | **PASS** | **0 violation** (vs 7 violations `serious` avant) |
| Responsive (320 à 1920 px) | **PASS** | **0 débordement** (30/30 combinaisons) |
| Isolation campagne (`VITE_RELEASE=yes`) | **PASS** | SSR gate présent, 0 mention espace candidat/Smart CV, CSP présente |
| Revue indépendante (`engineering-reviewer`) | **PASS (après 5 correctifs)** | Tous les défauts (skip-link `#contenu`, DOCX chunks 8 Ko, `CT_RATE_MAX`/proxy, CSP `prerender-web.mjs`, clé `<Landing>`) corrigés et re-testés |

---

## 3. Avancement des 12 phases

- [x] **Phase 1** : Audit initial, baseline mesurée et inventaire complet des outils.
- [x] **Phase 2** : Orchestration et audits parallèles (Sécurité/Privacy + SEO/Performance).
- [x] **Phase 3** : Direction artistique Editorial Forest, logo SVG, favicons, image OG et illustrations.
- [x] **Phase 4** : Design system (`src/tokens.css`, `src/fonts.css`, `docs/DESIGN_SYSTEM.md`).
- [x] **Phase 5** : Refonte landing page, qualification préalable et liste d'attente.
- [x] **Phase 6** : Refonte complète de l'espace candidat (6 vues + modales + Smart CV).
- [x] **Phase 7** : Grammaire motion design GPU & alternative statique `prefers-reduced-motion`.
- [x] **Phase 8** : SEO technique avancé, pré-rendu SSR double mode et code splitting (`build:web`).
- [x] **Phase 9** : Accessibilité WCAG 2.2 AA & durcissement Sécurité/API/CI.
- [x] **Phase 10** : Tests unitaires, E2E 3 navigateurs, `file://`, Lighthouse, axe-core et revue indépendante.
- [x] **Phase 11** : Documentation (`README.md`, `AGENTS.md`, `docs/*`) et captures Editorial Forest.
- [ ] **Phase 12** : Commits Conventional Commits, push, création de la Pull Request et contrôle CI.
