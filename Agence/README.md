# API Agence

API REST de gestion des annonces immobilières avec Express et MongoDB.

## Démarrage

Depuis ce dossier, copiez `.env.example` vers `.env`, puis installez les dépendances et lancez le serveur :

```bash
npm install
npm run dev
```

L'API écoute par défaut sur `http://localhost:3000`. Les routes des annonces sont disponibles sous `/api/annonces`.

## Routes

- `GET /api/annonces` : rechercher et parcourir les annonces. Filtres disponibles : `ville`, `prixMin`, `prixMax`, `surfaceMin`, `surfaceMax`, `page` et `limit`.
- `GET /api/annonces/:id` : consulter une annonce.
- `POST /api/annonces` : créer une annonce.
- `PUT /api/annonces/:id` : modifier une annonce.
- `DELETE /api/annonces/:id` : supprimer une annonce.
