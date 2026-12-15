<div align="center">

<img src="src/mark.svg" width="72" alt="">

# CandiTrack

**De l’offre d’alternance au CV personnalisé, puis au suivi des relances.**

[Tester la version bleue](#essayer-la-version-bleue) · [Accessibilité](#accessibilité) · [Guide rapide](#essayer-avec-un-cv-fictif) · [Modèles de CV](#trois-présentations-pdf)

</div>

> **Version bleue · thèmes clair et sombre**
>
> La [démo sur GitHub Pages](https://vinc3e.github.io/canditrack-landing/) est publiée manuellement et peut donc différer de `main`. Les inscriptions sont simulées, sans transmission des réponses.

| [Thème clair](docs/clair.png) | [Thème sombre](docs/sombre.png) |
| :---: | :---: |
| [![Page d’accueil bleue sur fond clair](docs/clair.png)](docs/clair.png) | [![Même accueil en bleu nuit](docs/sombre.png)](docs/sombre.png) |

## Essayer la version bleue

Dans les [compilations GitHub](https://github.com/Vinc3e/canditrack-landing/actions/workflows/build.yml), ouvrez la dernière exécution réussie sur `main` déclenchée par un envoi de code. Téléchargez `CandiTrack-demo`, décompressez l’archive et ouvrez **CandiTrack.html**.

Pour compiler la démo vous-même, utilisez une copie du dépôt avec Node.js 24 et npm.

```sh
git switch main
git pull --ff-only
npm ci
npm run build
```

Ouvrez **dist/index.html** dans votre navigateur. Vous pouvez aussi copier ce fichier seul pour une démonstration hors ligne. L’image, les polices et le programme sont inclus.

Le premier affichage reprend le thème de l’appareil. Le bouton **Mode sombre** se trouve en haut de l’accueil et de l’espace candidat. Sur mobile, il prend la forme d’une lune ou d’un soleil. Le choix est enregistré dans ce navigateur sous la clé `ct:theme` si le stockage est autorisé.

## Accessibilité

La conception s’appuie sur les [critères et tests du RGAA 4.1.2](https://accessibilite.numerique.gouv.fr/methode/criteres-et-tests/). Pour vérifier les parcours, utilisez les données fictives de la démo.

- Dès l’accueil, appuyez sur **Tabulation** puis **Entrée** pour aller au contenu. Le bouton de thème s’utilise avec **Espace** ou **Entrée**. **Échap** referme une boîte de dialogue et rend le focus à la commande d’origine.
- Dans la liste d’attente, laissez des champs obligatoires vides. Les erreurs sont affichées près des champs et le focus revient à la première réponse attendue.
- Dans l’espace candidat, cochez une action et utilisez **Annuler**. Dans Smart CV, ouvrez **Lire le CV en texte** pour parcourir les rubriques sans dépendre de l’aperçu graphique.
- Vérifiez les deux thèmes à largeur réduite et avec l’option de réduction des animations de votre appareil.

Les contrôles automatisés et les essais clavier ne remplacent pas un audit complet du RGAA. La compatibilité avec les lecteurs d’écran et le balisage des PDF exportés restent à vérifier.

<details>
<summary><strong>Photo et licence</strong></summary>

La [photo du bureau](https://images.unsplash.com/photo-1497215728101-856f4ea42174?w=1440&fit=max&fm=jpg&q=84) provient d’Unsplash et relève de la [licence Unsplash](https://unsplash.com/license). Elle est décorative et intégrée localement.

</details>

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

Le calendrier du tableau de bord indique le nombre d’actions à faire sur chacun des sept prochains jours. La liste détaille les échéances et signale les retards par écrit.

<details>
<summary><strong>Voir la recherche d’offres</strong></summary>

![Catalogue et annonce sélectionnée avec les missions et les compétences demandées](docs/offres.png)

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
| Lecture | Extraction du texte des PDF, DOCX et TXT jusqu’à 8 Mo, avec 15 pages maximum pour un PDF. Un scan sans couche de texte nécessite une transcription. |
| Analyse | Un classifieur par régression logistique apprend à distinguer douze domaines à partir de courts exemples en français fournis avec l’application. Il analyse le titre, les compétences et les missions. |
| Adaptation | Les expériences sont classées selon la proximité entre domaines, les formulations communes et les compétences citées. Un modèle de rédaction assemble l’accroche. Les termes absents sont signalés séparément. |
| Reformulation facultative | Si le navigateur expose une [API Prompt compatible avec le français](https://developer.chrome.com/docs/ai/prompt-api?hl=fr), une commande propose de reformuler l’accroche ou les expériences avec son modèle local. Un téléchargement initial peut être proposé. La suggestion reste soumise à votre relecture. |
| Export | Les rubriques modifiées sont composées en A4 avec jsPDF et affichées avec PDF.js. |

Le classifieur est un petit modèle spécialisé. La rédaction libre dépend du modèle du navigateur. Les documents complexes, les acronymes et les formulations négatives peuvent provoquer des erreurs. Vérifiez le nom en première ligne, les dates, les compétences et les séparations entre projets avant l’export. Une ligne vide délimite deux expériences.

<details>
<summary><strong>Confidentialité et stockage local</strong></summary>

L’**espace candidat** est une simulation sans compte. Les offres importées, les candidatures, les tâches et les notes restent dans le stockage de session de l’onglet. **Réinitialiser la démo** recharge les exemples.

Le CV est traité en mémoire et ne rejoint pas le stockage de session. Téléchargez le PDF avant de quitter l’outil ou de recharger la page. La démo ne transmet aucune candidature aux employeurs et ne collecte aucune inscription.

</details>

## Développement

Prérequis  ·  Node.js 24 (22.13 au minimum) et npm

```sh
npm ci
npm run dev
```

Ouvrez le chemin `/canditrack-landing/` sur le serveur indiqué.

| Commande | Résultat |
| --- | --- |
| `npm test` | Tests de l’analyse des offres, du classement des expériences et de la composition PDF. |
| `npm run build` | Vérification TypeScript, compilation Vite et création du fichier autonome `dist/index.html`. |
| `npm run preview` | Consultation du build sur un serveur local. |
| `npm run release` | Vérification des validations avant compilation de la campagne. |

Le fichier autonome peut être ouvert par double-clic. La démo fonctionne sans service de génération distant.

### Repères dans le code

- [Appearance.tsx](src/Appearance.tsx) gère le sélecteur de thème, le lien d’évitement et l’ordre des panneaux sur mobile.
- [theme.css](src/theme.css) définit les couleurs, la photo et les styles de focus. [interface.css](src/interface.css) contient les animations et la navigation mobile.
- [Workspace.tsx](src/Workspace.tsx) gère les candidatures, actions et entretiens.
- [Opportunities.tsx](src/Opportunities.tsx) relie les offres au parcours Smart CV.
- [localModel.ts](src/localModel.ts) contient les exemples d’apprentissage, le classement et la rédaction.
- [CvStudio.tsx](src/CvStudio.tsx) et [resumePDF.ts](src/resumePDF.ts) pilotent l’édition et les trois modèles A4.
- [build.yml](.github/workflows/build.yml) lance les tests et joint le fichier HTML autonome à chaque compilation réussie sur `main`. Aucun site public n’est déployé automatiquement.
- [demo.yml](.github/workflows/demo.yml) déploie uniquement la démo compilée depuis `main` sur déclenchement manuel. Dans **Settings → Pages**, conserver **GitHub Actions** comme source. Servir la racine du dépôt afficherait le fichier TypeScript non compilé.
- [scripts/standalone.mjs](scripts/standalone.mjs) pré-rend le premier écran dans le HTML (la question de qualification pour la campagne) et place le JavaScript en fin de page : rien ne s’affiche avant la vraie page, sans décalage au chargement.
- [vite.config.ts](vite.config.ts) embarque PDF.js compressé (`?deflate`, 1,7 Mo → 0,5 Mo). [cvFiles.ts](src/cvFiles.ts) ne le décompresse qu’au premier usage et partage un seul worker entre la lecture des CV et l’aperçu.
- [fonts.css](src/fonts.css) ne charge que le jeu latin des polices, suffisant pour le français.
- Le build de campagne (`VITE_RELEASE=yes`) remplace l’espace candidat par [WorkspaceOff.tsx](src/WorkspaceOff.tsx) : la page publique ne charge ni Smart CV ni la génération PDF.

## Campagne de test de la promesse

> Cette procédure concerne uniquement une éventuelle campagne ultérieure. La collecte est fermée dans la démo.

La page de campagne conserve la qualification avant exposition à la promesse, un seul appel à l’action et les trois questions de la fiche de gel. Le profil de démonstration n’y est pas accessible. Le suffixe `#equipe` permet un essai sans mesure.

<details>
<summary><strong>Protocole, hébergement de l’API et conditions de publication</strong></summary>

## Mesure proposée avant signature

Les trois formulations de la section 4.7 sont dans `src/protocol.json`. La première réponse précède l’exposition à la promesse, puis figure en lecture seule dans le formulaire. Le visiteur peut quitter la page sans s’inscrire. Le rapport retient seulement les « Oui ». La recherche active en France repose sur le ciblage de la diffusion, sans géolocalisation ni question ajoutée.

Un identifiant aléatoire et la réponse initiale sont conservés dans le stockage local du navigateur pour la campagne. Une seule visite par identifiant, une inscription par identifiant et par adresse normalisée. Un changement d’appareil ou la suppression du stockage peut compter une même personne plusieurs fois. Un navigateur partagé peut en confondre plusieurs. Faire valider cette approximation et l’information correspondante avant signature. Utiliser uniquement le lien équipe pour les essais.

Ajouter `?utm_source=linkedin`, `discord`, `groupes`, `ecoles` ou `recommandations` au lien de diffusion en remplaçant la valeur après le signe égal. Le premier canal est conservé. Une valeur inconnue est classée en accès direct. Aucun paramètre libre n’est enregistré.

## API et données privées

Pour une campagne, GitHub Pages hébergera seulement les fichiers statiques de `dist`. Héberger séparément `server/` avec `src/protocol.json` et `src/validation.json` sur un serveur Node 24 disposant d’un volume persistant privé. Définir `CT_DATA_DIR` sur un chemin absolu hors du dépôt et de toute racine web, accessible au seul compte du service. Lancer `npm run api` depuis la racine du projet. L’écoute se fait sur 127.0.0.1, port 8787 par défaut. Placer un proxy HTTPS devant les routes POST et OPTIONS `/visit` et `/signup`, limiter les requêtes et désactiver les journaux contenant des données personnelles. Avant tout lancement, définir `CT_ORIGIN` sur l’origine HTTPS du site retenu, sans chemin ni barre finale (par défaut `https://vinc3e.github.io`). Aucun accès HTTP de lecture aux réponses.

Seul l’opérateur autorisé exécute `npm run report` avec le même dossier privé. Il obtient les volumes par canal et le taux global des inscrits qualifiés sur les visiteurs qualifiés. Le résultat reste provisoire avant clôture. Après clôture, la décision exige au moins 100 visiteurs qualifiés et `CT_COUNT_VERIFIED=yes` après vérification du comptage. GO dès 15 %, PIVOT à partir de 5 % et en dessous de 15 %, KILL en dessous de 5 %. Organiser les demandes de suppression et la purge du volume et des sauvegardes à l’échéance validée. Ne jamais déposer de réponses, d’export, de justificatif signé ou de secret dans GitHub.

Pour un essai technique isolé, définir `CT_MODE=test` et un dossier privé temporaire distinct côté API. Démarrer Vite avec `VITE_LOCAL_TEST=yes` sur 127.0.0.1, port 5175. La base de simulation accepte uniquement le domaine réservé `example.invalid`. Aucun essai technique sur le serveur de campagne.


## Publication manuelle de la campagne

1. Confirmer la fiche signée, les dates réelles, la méthode de comptage, la transcription et l’autorisation de diffusion de V03, puis les mentions RGPD. Le test doit durer au moins trois semaines. Conserver les justificatifs hors du dépôt.
2. Compléter `src/validation.json` uniquement avec les informations destinées au public. Utiliser des dates ISO avec fuseau, une fin exclusive, une URL de contact HTTPS et la racine HTTPS de l’API sans barre finale. Renseigner la notice de comptage avant l’enregistrement de la première réponse. Les champs booléens ne remplacent pas les validations humaines.
3. Vérifier la connexion à l’hébergement choisi et le parcours. Le document prévoit aussi un test de compréhension en cinq secondes avec une personne extérieure au groupe.
4. Après confirmation seulement, vérifier la disponibilité de Pages avec l’offre GitHub du dépôt et sélectionner GitHub Actions dans Settings → Pages. Le workflow « Publication CandiTrack » se lance manuellement sur main avec les trois confirmations. Chaque push déclenche uniquement la compilation. Une validation incomplète bloque la publication. Vérifier l’URL renvoyée par GitHub et la fermeture du formulaire en fin de campagne.

</details>
