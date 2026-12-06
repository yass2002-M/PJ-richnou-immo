# Données locales

Ces scripts récupèrent les informations des Hauts-de-Seine (département 92), les normalisent au format de l'API Réseau et les importent dans MongoDB.

## Sources

- Établissements scolaires : [Annuaire de l'Éducation](https://data.education.gouv.fr/explore/dataset/fr-en-annuaire-education/)
- Mairies : [Annuaire de l'administration et des services publics](https://api-lannuaire.service-public.gouv.fr/explore/dataset/api-lannuaire-administration/)
- Gares : [Gares de voyageurs SNCF](https://ressources.data.sncf.com/explore/dataset/gares-de-voyageurs/), avec adresses obtenues par géocodage inversé de la [Géoplateforme](https://data.geopf.fr/geocodage/)

## Récupération et import

Dans PowerShell, depuis ce dossier :

```powershell
npm install
npm run fetch:education
npm run fetch:mairies
npm run fetch:gares
npm run clean
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run import
```

Les fichiers JSON intermédiaires sont écrits dans `output/` et ne sont pas suivis par Git. L'import utilise des mises à jour par identifiant : relancer le script ne crée pas de doublons et ne supprime pas les informations déjà enregistrées.
