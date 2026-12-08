# API Agence

API REST de gestion des annonces immobilières avec authentification JWT. Le détail d'une annonce peut également récupérer des informations du Réseau via gRPC.

## Démarrage

Copiez `.env.example` vers `.env`, définissez `JWT_SECRET` avec une valeur aléatoire d'au moins 32 octets, puis installez les dépendances et lancez l'API :

```bash
npm install
npm run dev
```

MongoDB doit être accessible via `MONGODB_URI`. Le serveur gRPC du Réseau doit être lancé pour enrichir les annonces avec les informations locales.

## Authentification

Créez un utilisateur en renseignant `NEW_USER_NAME`, `NEW_USER_EMAIL`, `NEW_USER_PASSWORD` et `NEW_USER_ROLE` dans `.env`, puis lancez :

```bash
npm run create-user
```

Connectez-vous avec `POST /api/auth/login` pour obtenir un jeton Bearer. Utilisez ensuite ce jeton dans l'en-tête `Authorization` pour accéder aux routes `/api/annonces` et à `GET /api/auth/me`.

## Routes annonces

- `GET /api/annonces` : rechercher et parcourir les annonces avec les filtres `ville`, `prixMin`, `prixMax`, `surfaceMin`, `surfaceMax`, `page` et `limit`.
- `GET /api/annonces/:id` : consulter une annonce et les informations associées du Réseau via gRPC.
- `POST /api/annonces` : créer une annonce.
- `PUT /api/annonces/:id` : modifier une annonce.
- `DELETE /api/annonces/:id` : supprimer une annonce.

## Client en ligne de commande

Après avoir démarré l'API, lancez le client interactif :

```bash
npm run client
```

Le client utilise `AGENCE_API_URL` si cette variable est définie, ou `http://127.0.0.1:3000` par défaut. Il demande les identifiants du compte créé avec `npm run create-user`.

## Annonces de démonstration

Après avoir démarré MongoDB, créez les annonces fictives du département 92 :

```bash
npm run seed
```

Un exemple JSON pour l'import est disponible dans `examples/annonces-import.json`.
