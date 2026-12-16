# Interface et animations de CandiTrack

## Thèmes actuels

Le bleu encre structure les titres. Le bleu cobalt identifie les actions, le turquoise souligne les repères et l’ambre signale les relances. Chaque état conserve son libellé. Les valeurs de référence sont dans [tokens.css](../src/tokens.css). Les anciens noms de variables restent compatibles avec les composants existants.

Le bouton circulaire de 38 px est accessible au clavier. Son état pressé indique le mode sombre. Le système détermine le thème initial et le choix manuel est mémorisé sur cet appareil. La préférence de réduction des mouvements s’applique aux transitions, aux cartes et à l’avion. Le PDF garde ses propres couleurs.

## Archives de la version verte

Les choix et mesures ci-dessous concernent la version antérieure. Les rapports de contraste doivent être réévalués pour chaque thème.

## 1. Exploration et choix de la direction artistique

Pour rompre avec l’esthétique violet/lavande générique associée aux interfaces IA, trois pistes éditoriales ont été évaluées :

| Critère | Piste A — Editorial Forest (Retenue) | Piste B — Swiss Editorial | Piste C — Modern Career Studio |
| --- | --- | --- | --- |
| Personnalité & mémorabilité | Chaleureuse, ancrée, éditoriale, immédiatement distinctive | Très propre, plus froide / institutionnelle | Dynamique, proche du conseil / fintech B2B |
| Lisibilité & contraste WCAG | AAA natif (`14,3:1` encre/ivoire, `7,7:1` blanc/forêt) | Très élevé (noir/blanc cassé) | Bon, mais contrastes plus lourds en vue dense |
| Différenciation emploi/alternance | Forte rupture face aux bleus (LinkedIn/Indeed) et violets IA | Proche des codes bleus classiques de l’emploi | Bonne différenciation, moins organique |
| Qualité des vues métier (Smart CV) | Le papier ivoire (`#EAE6DC`) met en valeur la feuille A4 blanche | Neutre et efficace | Plus contrasté sur les formulaires longs |
| Cohérence avec l’avion en papier | L’avion origami ivoire/forêt/terracotta s’intègre naturellement au paysage | Plus abstrait | Cohérent mais moins lisible à petite taille |

**Décision retenue : Piste A — Editorial Forest.**

---

## 2. Identité visuelle & Logo (`src/mark.svg`)

- **Symbole** : « C » ouvert en arc circulaire (trajectoire de recherche) d’où s’élève un avion en papier origami à 3 facettes (`#145C4E` vert forêt, `#132623` encre profonde, `#B34B2A` pli terracotta).
- **Livrables générés** : `src/mark.svg`, `public/favicon-48.png`, `public/apple-touch-icon.png` (180×180), `public/og-canditrack.png` (1200×630 pour LinkedIn/Discord).
- **Slogan** : « Ne postulez pas plus. Postulez mieux. »

---

## 3. Design Tokens (`src/tokens.css`)

### Palette de marque et surfaces

| Token | Valeur | Rôle | Contraste vérifié |
| --- | --- | --- | --- |
| `--ct-ink` | `#132623` | Texte principal, titres | **14,3:1** sur `--ct-canvas` (AAA) |
| `--ct-ink-secondary` | `#3C524E` | Sous-titres, corps secondaire | **7,9:1** sur `--ct-paper` (AAA) |
| `--ct-ink-muted` | `#526762` | Métadonnées, légendes | **5,7:1** sur `--ct-paper` (AA+) |
| `--ct-forest` | `#145C4E` | Action primaire, actif, marque | **7,7:1** avec texte `#FFFFFF` (AAA) |
| `--ct-forest-hover` | `#0E463B` | Survol action primaire | **10,4:1** avec texte `#FFFFFF` (AAA) |
| `--ct-terracotta` | `#B34B2A` | Accent narratif, trajectoire avion | **5,0:1** avec texte `#FFFFFF` (AA) |
| `--ct-terracotta-ink` | `#8E371B` | Échéances urgentes, étape formulaire | **7,2:1** sur `--ct-paper` (AAA) |
| `--ct-canvas` | `#F6F4EE` | Fond éditorial principal | Surface papier chaud |
| `--ct-paper` | `#FCFBF8` | Cartes, rail latéral, dialogues | Surface élevée sobre |
| `--ct-tray` | `#EAE6DC` | Plateau de prévisualisation PDF A4 | Cadre de contraste feuille A4 |
| `--ct-sage-soft` | `#E5EFE8` | Bannière d’accueil, surfaces douces | Accent naturel |
| `--ct-border` | `#DDD8CB` | Filets structurels 1 px | Séparation éditoriale |

### Couleurs sémantiques métier

- **À préparer** : `#445652` sur `#ECE9E0`
- **Envoyée** : `#1B4D78` sur `#E6F0F8`
- **Relancée** : `#87430D` sur `#FBF0DF`
- **Entretien** : `#145C4E` sur `#E2EFEA`
- **Offre reçue** : `#0D5A3D` sur `#DCF3E8`
- **Erreur / Danger** : `#A62626` sur `#FCEAEA`

### Typographie locale (`src/fonts.css`)

- **Display / Titres** : `Plus Jakarta Sans Variable` (`latin`, 27,3 Ko `.woff2`), `font-weight: 750–800`, tracking négatif maîtrisé (`-0.045em` à `-0.025em`), `text-wrap: balance`.
- **Corps / UI** : `Inter Variable` (`latin`, 48,4 Ko `.woff2`), `line-height: 1.55–1.65`, `font-variant-numeric: tabular-nums` sur compteurs, dates et pagination.

### Échelle, rayons, élévations & breakpoints

- **Espacements** : grille 4 px (`--ct-space-1` à `--ct-space-12`).
- **Rayons** : `6px` (tags), `10px` (champs/boutons secondaires), `14px` (CTA/cartes compactes), `18px` (panneaux), `24px` (dialogues).
- **Breakpoints** : `360 / 370 / 540 / 600 / 767 / 800 / 899 / 1000 / 1024 / 1180 / 1250 px`, testés sans débordement horizontal de `320 px` à `1920 px`.
- **Focus** : `outline: 2.5px solid #145C4E; outline-offset: 3px` + halo doux `--ct-focus-ring`.

---

## 4. Grammaire de mouvement (`src/motion.css`)

**Choix technique** : animations CSS + SVG GPU-accelerated natives (`transform`, `opacity`, `stroke-dashoffset`), sans bibliothèque tierce redondante, compatibles avec la CSP stricte et le fichier autonome `file://`.

| Catégorie | Durée & courbe | Usage |
| --- | --- | --- |
| Micro-interactions (hover/press) | `180ms` `cubic-bezier(0.22, 1, 0.36, 1)` | Boutons, flèches, cases à cocher, cartes, monogrammes |
| Transitions d’interface | `240–280ms` `var(--ct-ease-out)` | Changement d’onglet, détail d’offre, canvas Smart CV, dialogues |
| Feedback toast | `260ms` `cubic-bezier(0.34, 1.35, 0.64, 1)` | Apparition des confirmations avec bouton « Annuler » |
| Entrée Hero & 3 piliers | `280–380ms` en cascade (`55ms` / `60ms`) | Hiérarchie visuelle immédiate sans bloquer la lisibilité |
| Signature avion en papier | `6,8 s` (glisse) + `5,6 s` (trajectoire pointillée) | Identité vivante sans filtre SVG coûteux (`feDropShadow` supprimé) |

**Accessibilité** : `@media (prefers-reduced-motion: reduce)` neutralise immédiatement toutes les durées d’animation et transitions ; l’ensemble du contenu reste visible dès le HTML initial (`opacity: 1`).
