# Serveur Réseau

API REST des informations locales stockées dans la base MongoDB Réseau. Le
serveur expose les établissements scolaires, mairies et gares par code postal
et catégorie.

## Démarrage

1. Copier `.env.example` vers `.env` et adapter `MONGODB_URI` si nécessaire.
2. Installer les dépendances avec `npm install`.
3. Démarrer le serveur avec `npm run dev` (développement) ou `npm start`.
4. Dans un autre terminal, démarrer gRPC avec `npm run grpc:dev`.

Par défaut, le serveur écoute sur le port 3001 et se connecte à
`mongodb://localhost:27018/richnou_reseau`.
Le serveur gRPC écoute sur le port 50051 et répond aux demandes d'informations par code postal.

Le mode local ci-dessus lance les deux processus Node.js sur le PC. Le README global décrit aussi le profil Docker `apps`, qui lance l'API REST et le serveur gRPC ensemble dans le conteneur Réseau.

## Routes

- `GET /` : vérifier que l'API répond.
- `GET /api/informations` : lister les informations.
- `GET /api/informations?codePostal=95000` : filtrer par code postal.
- `GET /api/informations?categorie=ecole` : filtrer par catégorie (`ecole`,
  `college`, `lycee`, `mairie` ou `gare`).
- `GET /api/informations/:id` : récupérer une information par son identifiant
  source.

Chaque information contient un identifiant source, un titre, une catégorie,
une position géographique facultative et une adresse.
