# Richnou Immo

> Dépôt repris depuis `richnou-immo` (historique d'origine, 15 commits) et réorganisé en commits thématiques. Chaque membre a poussé sa partie depuis son propre compte.

Projet de gestion d'annonces immobilières avec des informations locales associées aux villes.

Le [guide PDF de démarrage](docs/Guide_demarrage_Richnou_Immo.pdf) explique l'installation complète pour un nouveau clone.

## Membres du groupe

- ABDENNAADHER Yassin
- BRAHIMI Youcef
- NAJA Yassine

## État actuel

- **Agence** : API REST Express/Mongoose pour créer, consulter, rechercher, modifier et supprimer des annonces. La recherche prend en charge la ville, le prix, la surface et la pagination.
- **Authentification Agence** : connexion par email/mot de passe, mots de passe hachés et jetons JWT pour protéger les routes d'annonces.
- **Réseau** : API REST Express/Mongoose et serveur gRPC pour fournir les informations locales par code postal.
- **Data** : scripts pour récupérer, normaliser et importer les données du département 92.
- **Client** : interface en ligne de commande dans `Agence`, avec connexion, recherche, détail, gestion des annonces et import/export JSON réservé à l'admin.

## Technologies et ports

| Composant | Technologie | Port | Exécution actuelle |
| --- | --- | ---: | --- |
| API Agence | Node.js, Express, Mongoose | 3000 | PC en mode local; conteneur Docker en mode `apps` |
| MongoDB Agence | MongoDB 7 | 27017 | Docker |
| API Réseau | Node.js, Express, Mongoose | 3001 | PC en mode local; conteneur Docker en mode `apps` |
| MongoDB Réseau | MongoDB 7 | 27018 | Docker |
| Scripts Data | Node.js, MongoDB Driver | — | Sur le PC |
| Serveur gRPC Réseau | `@grpc/grpc-js` | 50051 | PC en mode local; conteneur Docker en mode `apps` |
| Client | Node.js (CLI) | — | Sur le PC |

Par défaut, Docker Compose démarre les deux bases MongoDB et les applications Node.js se lancent sur le PC. Le profil optionnel `apps` ajoute deux conteneurs applicatifs : l'API Agence et le serveur Réseau qui lance l'API REST et gRPC. Le déploiement comprend ainsi les quatre conteneurs du plan de travail.

## Démarrage

À la racine du projet, démarrer MongoDB :

```powershell
docker compose up -d
```

### Démarrage de toute la stack dans Docker

Pour lancer les services Node.js en conteneurs au lieu de les exécuter sur le PC, créer le fichier `.env` à la racine et y mettre une clé `JWT_SECRET` aléatoire d'au moins 32 octets. On peut en générer une avec `node -p "require('node:crypto').randomBytes(32).toString('hex')"`. Puis lancer :

```powershell
docker compose --profile apps up -d --build
docker compose ps
```

Dans ce mode, l'API Agence répond sur le port 3000, l'API REST Réseau sur le port 3001 et gRPC sur le port 50051. L'API REST et gRPC tournent dans le même conteneur Réseau. Arrêter les processus Node lancés localement avant de publier ces ports. `docker compose --profile apps down` arrête les conteneurs sans supprimer les volumes MongoDB.

Pour créer un compte dans ce mode, définir les variables dans PowerShell puis lancer le script dans un conteneur temporaire :

```powershell
$env:NEW_USER_NAME = "Nom du compte"
$env:NEW_USER_EMAIL = "vendeur@example.com"
$env:NEW_USER_PASSWORD = "MotDePasseLong123!"
$env:NEW_USER_ROLE = "vendeur"
docker compose --profile apps run --rm -e NEW_USER_NAME -e NEW_USER_EMAIL -e NEW_USER_PASSWORD -e NEW_USER_ROLE agence-api npm run create-user
```

Le client CLI peut ensuite être lancé sur le PC avec `cd Agence; npm run client`.

Dans un terminal pour l'Agence :

```powershell
cd Agence
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev
```

Dans un autre terminal pour le Réseau :

```powershell
cd Réseau
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm install
npm run dev
```

Dans un troisième terminal, démarrer le serveur gRPC du Réseau :

```powershell
cd Réseau
npm run grpc:dev
```

Les API répondent sur `http://localhost:3000` et `http://localhost:3001`.

## Comptes de l'Agence

Dans `Agence/.env`, définir une clé `JWT_SECRET` aléatoire d'au moins 32 octets. Pour créer un compte, renseigner `NEW_USER_NAME`, `NEW_USER_EMAIL`, `NEW_USER_PASSWORD` (12 caractères minimum) et `NEW_USER_ROLE` (`vendeur` ou `admin`), puis lancer :

```powershell
cd Agence
npm run create-user
```

La connexion se fait sur `POST /api/auth/login` avec `{ "email": "...", "password": "..." }`. Envoyer le jeton reçu en en-tête `Authorization: Bearer <token>` pour accéder à `/api/annonces`. `GET /api/auth/me` renvoie le compte connecté et `GET /api/annonces/mes-annonces` liste ses annonces. Les jetons expirent après une heure. Un vendeur peut modifier et supprimer ses propres annonces; un admin peut gérer toutes les annonces. Les annonces déjà en base sans propriétaire ne peuvent être gérées que par un admin.

## Client en ligne de commande

Lancer d'abord l'API Agence, puis dans un autre terminal :

```powershell
cd Agence
npm run client
```

Le client permet de rechercher et consulter les annonces, afficher les siennes, et créer, modifier ou supprimer ses annonces. La connexion utilise un jeton gardé en mémoire pendant la session; le mot de passe est masqué à la saisie. Le menu admin permet d'exporter toutes les annonces dans un fichier JSON ou d'importer un tableau JSON (maximum 1000 annonces).

## Vérification

Avec les deux bases MongoDB démarrées dans Docker, lancer les tests d'authentification, des permissions, de l'import/export, du client CLI et du parcours complet REST/gRPC :

```powershell
cd Agence
npm test
```

Après avoir démarré le profil Docker `apps`, vérifier également la communication entre les conteneurs avec `cd Agence; npm run test:docker`.

Le déroulé de la démonstration et les questions de soutenance sont dans [SOUTENANCE.md](SOUTENANCE.md).

## Annonces de démonstration

Le script suivant ajoute ou met à jour 20 annonces fictives du département 92, sans créer de doublons si on le relance :

```powershell
cd Agence
npm run seed
```

## Import des données du Réseau

Depuis `Data`, installer les dépendances puis lancer les récupérations et l'import :

```powershell
cd Data
npm install
npm run fetch:education
npm run fetch:mairies
npm run fetch:gares
npm run clean
npm run import
```

## Routes disponibles

- Agence : `/api/annonces` (recherche, création, modification et suppression). Le détail d'une annonce inclut les informations du Réseau récupérées via gRPC.
- Agence (admin) : `GET /api/annonces/export` et `POST /api/annonces/import` pour sauvegarder ou importer des annonces JSON.
- Réseau : `/api/informations` (liste et filtres `codePostal` et `categorie`), puis `/api/informations/:id` (détail).
