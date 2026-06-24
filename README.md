# Job Tracker — Assistant de candidatures

Application web de suivi de candidatures d'alternance : centralise les entreprises contactées, leurs statuts, et signale automatiquement quand relancer.

## Stack

- **Backend** : Node.js, Express
- **Base de données** : SQLite (via `better-sqlite3`) — un seul fichier `.db`, aucun serveur à installer
- **Frontend** : HTML / CSS / JavaScript vanilla, templates EJS rendus côté serveur
- **Auth** : sessions Express + mots de passe hashés (`bcryptjs`)
- **Export** : CSV natif, PDF généré avec `pdfkit`

## Installation (local)

Prérequis : [Node.js](https://nodejs.org) installé (v18 ou plus).

```bash
cd job-tracker
npm install
npm start
```

L'appli tourne sur **http://localhost:3000**. La base SQLite (`db/jobtracker.db`) est créée automatiquement au premier lancement.

## Structure du projet

```
job-tracker/
├── server.js              # point d'entrée, config Express + sessions
├── db/
│   └── database.js        # connexion SQLite + création des tables
├── middleware/
│   └── auth.js             # protection des routes (requireAuth)
├── routes/
│   ├── auth.js              # inscription / connexion / déconnexion
│   ├── pages.js              # rendu des pages EJS (dashboard)
│   ├── api.js                  # API REST CRUD candidatures (JSON)
│   └── export.js              # export CSV et PDF
├── utils/
│   └── relance.js          # logique métier : calcul du statut de relance
├── views/                   # templates EJS (login, register, dashboard)
└── public/
    ├── css/                  # styles
    └── js/dashboard.js        # logique front (modale, fetch API)
```

## Fonctionnalités

- **Comptes utilisateurs** : chaque utilisateur ne voit que ses propres candidatures (isolation par `user_id` dans toutes les requêtes SQL)
- **CRUD complet** : ajout, modification, suppression de candidatures via une modale, sans rechargement de formulaire séparé
- **Statuts** : envoyé / relancé / réponse positive / réponse négative / sans réponse
- **Relance automatique (visuelle)** : un badge "À relancer" apparaît dès qu'une candidature dépasse le délai configuré (réglable par utilisateur) sans nouvelle action. Un bouton "Relancer" met à jour la date en un clic.
- **Dashboard** : nombre total de candidatures, taux de réponse, nombre à relancer, réponses positives
- **Export CSV** : liste brute des candidatures, compatible Excel (BOM UTF-8 inclus)
- **Export PDF** : récapitulatif chiffré + tableau détaillé, généré à la volée avec `pdfkit`

## Points à mettre en avant en entretien

- **Séparation des responsabilités** : routes / logique métier (`utils/relance.js`) / accès données sont dans des fichiers distincts, pas un script monolithique.
- **Sécurité de base** : mots de passe jamais stockés en clair (`bcryptjs`), requêtes SQL paramétrées (pas de concaténation de chaînes → pas d'injection SQL), vérification systématique que la candidature appartient bien à l'utilisateur connecté avant modification/suppression.
- **API REST interne** : le CRUD passe par une API JSON (`/api/applications`) consommée en `fetch()` côté client, ce qui sépare proprement le rendu de page (SSR) de la manipulation de données (comme dans une vraie appli pro), même si le projet reste mono-page.
- **Logique métier isolée** : le calcul "faut-il relancer ?" est dans une fonction pure (`getRelanceInfo`), testable indépendamment du reste.
- **Choix SQLite plutôt que MySQL** : pour un usage local/démo, ça évite d'installer et configurer un serveur de base de données séparé, tout en restant du vrai SQL (requêtes, contraintes `CHECK`, clés étrangères) — argument facile à défendre si on te demande "pourquoi pas MySQL".

## Limites connues (à mentionner si on te le demande, ça montre de la rigueur)

- Pas d'envoi d'email automatique : la relance est uniquement visuelle dans l'interface (choix volontaire pour rester simple en local, évolution possible avec `nodemailer`).
- Le secret de session est en dur dans `server.js` — acceptable en local, à mettre en variable d'environnement avant tout déploiement public.
- Pas de pagination sur le tableau : suffisant pour un usage personnel (quelques dizaines/centaines de candidatures), à prévoir si le volume grossit beaucoup.

## Évolutions possibles

- Notifications email via `nodemailer` (SMTP)
- Filtres et recherche dans le tableau
- Graphique d'évolution des candidatures dans le temps (Chart.js)
- Déploiement (Render, Railway) avec PostgreSQL à la place de SQLite
