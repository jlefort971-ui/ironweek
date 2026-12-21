# Ironweek — PWA de musculation

Plan d'entraînement généré selon ton objectif, suivi des séances (séries, charges, repos), nutrition, streak hebdomadaire, XP/rangs, badges, quêtes, mensurations, photos et coach hors-ligne. Toutes les données restent sur l'appareil (localStorage), avec export/import JSON.

## Déployer sur Render
1. Pousse ce dossier sur un dépôt GitHub.
2. Render → **New → Blueprint** → choisis le dépôt : `render.yaml` crée un *Static Site* (gratuit, pas de mise en veille).
   - Variante *Web Service* : Build `npm install`, Start `npm start` (serveur `server.js` sans dépendance).
3. Ouvre l'URL sur ton téléphone → « Ajouter à l'écran d'accueil ».

## En local
`npm start` puis http://localhost:3000

## Fichiers
- `public/index.html` — page
- `public/app.js` — logique et écrans
- `public/data.js` — exercices, aliments, rangs, splits
- `public/styles.css` — design (clair/sombre automatique)
- `public/sw.js` + `manifest.webmanifest` — PWA hors-ligne

## Crédits
Illustrations et données d'exercices : [Exercise data by RepDB (repdb.co)](https://repdb.co) — offre gratuite, utilisation dans l'app avec crédit obligatoire (voir https://github.com/RepDB/exercise-dataset/blob/main/LICENSE-DATA.md). Le crédit est affiché dans l'onglet « Moi » : ne pas le retirer.
