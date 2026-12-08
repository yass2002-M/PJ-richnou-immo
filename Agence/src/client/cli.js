const fs = require("node:fs/promises");
const path = require("node:path");

const API_URL = (process.env.AGENCE_API_URL || "http://127.0.0.1:3000").replace(/\/$/, "");
const input = process.stdin;
const output = process.stdout;

function ask(prompt, secret = false) {
  output.write(prompt);
  if (!input.isTTY || typeof input.setRawMode !== "function") {
    return new Promise((resolve) => {
      let value = "";
      input.setEncoding("utf8");
      input.once("data", (chunk) => {
        value = chunk.replace(/[\r\n]+$/, "");
        resolve(value);
      });
    });
  }

  return new Promise((resolve) => {
    let value = "";
    input.setRawMode(true);
    input.resume();
    const finish = (answer) => {
      input.off("data", onData);
      input.setRawMode(false);
      input.pause();
      output.write("\r\n");
      resolve(answer);
    };
    const onData = (chunk) => {
      for (const char of chunk.toString("utf8")) {
        if (char === "\u0003") return finish(null);
        if (char === "\r" || char === "\n") return finish(value);
        if (char === "\u0008" || char === "\u007f") {
          if (value.length) {
            value = value.slice(0, -1);
            output.write("\b \b");
          }
        } else if (char >= " ") {
          value += char;
          output.write(secret ? "*" : char);
        }
      }
    };
    input.on("data", onData);
  });
}

async function api(route, token, options = {}) {
  const headers = { ...(options.body === undefined ? {} : { "content-type": "application/json" }), ...(options.headers || {}) };
  if (token) headers.authorization = `Bearer ${token}`;
  const response = await fetch(`${API_URL}${route}`, {
    ...options,
    headers,
    ...(options.body === undefined || typeof options.body === "string" ? {} : { body: JSON.stringify(options.body) }),
  });
  const raw = await response.text();
  let body;
  try { body = raw ? JSON.parse(raw) : null; } catch { body = raw; }
  if (!response.ok) throw new Error(body?.message || `Erreur API (${response.status})`);
  return body;
}

function showListings(result) {
  console.log(`\n${result.total} annonce(s)`);
  for (const annonce of result.annonces || []) {
    console.log(`${annonce._id} | ${annonce.titre} | ${annonce.adresse?.ville || "Ville inconnue"} | ${annonce.prix} € | ${annonce.surface} m²`);
  }
}

async function searchListings(token) {
  const params = new URLSearchParams();
  for (const [label, key] of [["Ville (laisser vide pour ignorer) : ", "ville"], ["Prix minimum : ", "prixMin"], ["Prix maximum : ", "prixMax"], ["Surface minimum : ", "surfaceMin"], ["Surface maximum : ", "surfaceMax"], ["Page [1] : ", "page"], ["Limite [10] : ", "limit"]]) {
    const value = await ask(label);
    if (value) params.set(key, value);
  }
  const query = params.toString();
  showListings(await api(`/api/annonces${query ? `?${query}` : ""}`, token));
}

async function createListing(token) {
  const annonce = {
    titre: await ask("Titre : "),
    description: await ask("Description : "),
    prix: Number(await ask("Prix (€) : ")),
    surface: Number(await ask("Surface (m²) : ")),
    nombrePieces: Number(await ask("Nombre de pièces : ")),
    type: (await ask("Type (vente/location) : ")).toLowerCase(),
    adresse: {
      rue: await ask("Rue : "),
      codePostal: await ask("Code postal : "),
      ville: await ask("Ville : "),
      departement: await ask("Département : "),
    },
  };
  const result = await api("/api/annonces", token, { method: "POST", body: annonce });
  console.log(`Annonce créée : ${result._id}`);
}

async function exportListings(token) {
  const filename = (await ask("Fichier de sortie [annonces-export.json] : ")) || "annonces-export.json";
  const data = await api("/api/annonces/export", token);
  const file = path.resolve(process.cwd(), filename);
  await fs.writeFile(file, `${JSON.stringify(data, null, 2)}\n`, { flag: "wx" });
  console.log(`${data.length} annonce(s) exportée(s) dans ${file}`);
}

async function importListings(token) {
  const filename = await ask("Chemin du fichier JSON à importer : ");
  const data = JSON.parse(await fs.readFile(path.resolve(process.cwd(), filename), "utf8"));
  const result = await api("/api/annonces/import", token, { method: "POST", body: data });
  console.log(`${result.total} annonce(s) importée(s).`);
}

async function run() {
  console.log(`Richnou Immo — client CLI (${API_URL})`);
  const email = await ask("Email : ");
  const password = await ask("Mot de passe : ", true);
  if (password === null) return;
  const session = await api("/api/auth/login", null, { method: "POST", body: { email, password } });
  let token = session.token;
  const user = session.user;
  console.log(`Connecté en tant que ${user.nom} (${user.role}).`);

  while (token) {
    console.log("\n1. Rechercher des annonces\n2. Voir un détail\n3. Mes annonces\n4. Créer une annonce\n5. Modifier une annonce\n6. Supprimer une annonce\n7. Se déconnecter\n0. Quitter");
    if (user.role === "admin") console.log("A. Exporter toutes les annonces en JSON\nI. Importer une ou plusieurs annonces JSON");
    const choice = (await ask("Choix : ")).toLowerCase();
    try {
      if (choice === "1") await searchListings(token);
      else if (choice === "2") console.log(JSON.stringify(await api(`/api/annonces/${encodeURIComponent(await ask("Identifiant annonce : "))}`, token), null, 2));
      else if (choice === "3") showListings(await api("/api/annonces/mes-annonces", token));
      else if (choice === "4") await createListing(token);
      else if (choice === "5") {
        const id = encodeURIComponent(await ask("Identifiant annonce : "));
        const titre = await ask("Nouveau titre : ");
        console.log(JSON.stringify(await api(`/api/annonces/${id}`, token, { method: "PUT", body: { titre } }), null, 2));
      } else if (choice === "6") {
        const id = encodeURIComponent(await ask("Identifiant annonce : "));
        console.log(JSON.stringify(await api(`/api/annonces/${id}`, token, { method: "DELETE" }), null, 2));
      } else if (choice === "a" && user.role === "admin") await exportListings(token);
      else if (choice === "i" && user.role === "admin") await importListings(token);
      else if (choice === "7") {
        token = null;
        console.log("Session terminée.");
      } else if (choice === "0") return;
      else console.log("Choix non reconnu.");
    } catch (error) {
      console.error(`Erreur : ${error.message}`);
    }
  }
}

if (require.main === module) {
  run().catch((error) => {
    console.error(`Connexion ou client impossible : ${error.message}`);
    process.exitCode = 1;
  });
}

module.exports = { api, ask, run };
