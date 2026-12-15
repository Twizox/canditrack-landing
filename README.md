# CandiTrack

Page de test B2C pour les étudiants en recherche d’alternance. React, TypeScript, Vite et Tailwind. Polices et illustration hébergées avec la page. Source du contenu au 15 décembre 2026 — [Start-Up and IT, sections 4 et 5](https://docs.google.com/document/d/1sjPZVhQvs5oqVs-3UwPtGl0dYkk6GCHoiR3PeVVcmPc/edit), à lire avec la planche « Session N°3 — Marché et solution », partie ⑤.

## Aperçu sans collecte

Avec Node 24, exécuter `npm ci`, puis `npm run dev`. Ouvrir le chemin `/canditrack-landing/` sur le serveur indiqué. Après `npm run build`, le fichier autonome `dist/index.html` s’ouvre par double-clic. La démonstration montre directement la page, avec la première question à l’ouverture du formulaire. Le suffixe `#equipe` permet de faire le parcours entier sans mesure, même sur la version de campagne. La campagne et le parcours équipe commencent par la qualification avant toute exposition à la promesse.

La page regroupe le titre, le sous-titre, les trois bénéfices, la preuve, un seul appel à l’action, le formulaire et les mentions. Le témoignage est réservé à la version validée. La date de signature et les mentions ne sont pas établies dans le document de travail. Aucune inscription dans l’aperçu ordinaire.

## Mesure proposée avant signature

Les trois formulations de la section 4.7 sont dans `src/protocol.json`. La première réponse précède l’exposition à la promesse, puis figure en lecture seule dans le formulaire. Le visiteur peut quitter la page sans s’inscrire. Le rapport retient seulement les « Oui ». La recherche active en France repose sur le ciblage de la diffusion, sans géolocalisation ni question ajoutée.

Un identifiant aléatoire et la réponse initiale sont conservés dans le stockage local du navigateur pour la campagne. Une seule visite par identifiant, une inscription par identifiant et par adresse normalisée. Un changement d’appareil ou la suppression du stockage peut compter une même personne plusieurs fois. Un navigateur partagé peut en confondre plusieurs. Faire valider cette approximation et l’information correspondante avant signature. Utiliser uniquement le lien équipe pour les essais.

Ajouter `?utm_source=linkedin`, `discord`, `groupes`, `ecoles` ou `recommandations` au lien de diffusion en remplaçant la valeur après le signe égal. Le premier canal est conservé. Une valeur inconnue est classée en accès direct. Aucun paramètre libre n’est enregistré.

## API et données privées

GitHub Pages héberge seulement les fichiers statiques de `dist`. Héberger séparément `server/` avec `src/protocol.json` et `src/validation.json` sur un serveur Node 24 disposant d’un volume persistant privé. Définir `CT_DATA_DIR` sur un chemin absolu hors du dépôt et de toute racine web, accessible au seul compte du service. Lancer `npm run api` depuis la racine du projet. L’écoute se fait sur 127.0.0.1, port 8787 par défaut. Placer un proxy HTTPS devant les routes POST et OPTIONS `/visit` et `/signup`, limiter les requêtes et désactiver les journaux contenant des données personnelles. L’origine attendue est celle des Pages de Twizox. Aucun accès HTTP de lecture aux réponses.

Seul l’opérateur autorisé exécute `npm run report` avec le même dossier privé. Il obtient les volumes par canal et le taux global des inscrits qualifiés sur les visiteurs qualifiés. Le résultat reste provisoire avant clôture. Après clôture, la décision exige au moins 100 visiteurs qualifiés et `CT_COUNT_VERIFIED=yes` après vérification du comptage. GO dès 15 %, PIVOT à partir de 5 % et en dessous de 15 %, KILL en dessous de 5 %. Organiser les demandes de suppression et la purge du volume et des sauvegardes à l’échéance validée. Ne jamais déposer de réponses, d’export, de justificatif signé ou de secret dans GitHub.

Pour un essai technique isolé, définir `CT_MODE=test` et un dossier privé temporaire distinct côté API. Démarrer Vite avec `VITE_LOCAL_TEST=yes` sur 127.0.0.1, port 5175. La base de simulation accepte uniquement le domaine réservé `example.invalid`. Aucun essai technique sur le serveur de campagne.

## Démonstration publique

Dans [Offres](https://twizox.github.io/canditrack-landing/#offres), six exemples fictifs permettent de tester le parcours. Pour une annonce réelle, importer un PDF texte, un DOCX ou un TXT, ou coller le texte. Le suivi conserve l’annonce dans la session de l’onglet lorsqu’on ajoute une candidature.

[Smart CV](https://twizox.github.io/canditrack-landing/#smart-cv) compare localement les mots de l’offre et du CV. Vérifier la première ligne (nom), les coordonnées et le texte extrait des documents à plusieurs colonnes. Les scans nécessitent une transcription. Corriger les mots-clés, cocher les compétences pertinentes puis relire le document avant export. Le modèle PDF remplace la mise en page initiale. La priorisation des projets s’appuie sur les titres de rubriques et les lignes vides entre projets. Le CV ne quitte pas le navigateur et n’est pas écrit dans le stockage de session.

L’accès [Espace candidat](https://twizox.github.io/canditrack-landing/#espace) ouvre un profil fictif sans authentification. Les vues Candidatures, Actions et Entretiens sont liées. Les modifications restent dans le stockage de session de l’onglet et peuvent être réinitialisées. Aucun compte réel, synchronisation ou envoi de relance. L’accès est absent du mode campagne.

Le workflow manuel « Démonstration publique sans collecte » déploie uniquement le fichier autonome sur [GitHub Pages](https://twizox.github.io/canditrack-landing/). Il désactive la collecte et bloque les envois réseau du formulaire dans le navigateur. La démonstration et la campagne partagent cette adresse. Relancer la démonstration après le lancement de la campagne remplacerait la campagne.

## Publication manuelle de la campagne

1. Confirmer la fiche signée, les dates réelles, la méthode de comptage, la transcription et l’autorisation de diffusion de V03, puis les mentions RGPD. Le test doit durer au moins trois semaines. Conserver les justificatifs hors du dépôt.
2. Compléter `src/validation.json` uniquement avec les informations destinées au public. Utiliser des dates ISO avec fuseau, une fin exclusive, une URL de contact HTTPS et la racine HTTPS de l’API sans barre finale. Renseigner la notice de comptage avant l’enregistrement de la première réponse. Les champs booléens ne remplacent pas les validations humaines.
3. Vérifier la connexion à l’hébergement choisi et le parcours. Le document prévoit aussi un test de compréhension en cinq secondes avec une personne extérieure au groupe.
4. Après confirmation seulement, sélectionner GitHub Actions comme source dans Settings → Pages si l’offre du compte autorise Pages pour ce dépôt privé. Le workflow « Publication CandiTrack » se lance manuellement sur main avec les trois confirmations. Chaque push déclenche uniquement la compilation. Une validation incomplète bloque la publication. Vérifier l’URL renvoyée par GitHub et la fermeture du formulaire en fin de campagne.
