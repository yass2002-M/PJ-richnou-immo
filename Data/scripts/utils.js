const fs = require("node:fs/promises");
const path = require("node:path");

const DEPARTMENT_CODE = process.env.DEPARTMENT_CODE || "92";
const DEPARTMENT_NAME = "Hauts-de-Seine";
const OUTPUT_DIR = path.join(__dirname, "..", "output");

function valueAsText(value) {
  if (value === undefined || value === null) return "";
  if (Array.isArray(value)) return value.map(valueAsText).filter(Boolean).join(" ");
  if (typeof value === "object") return "";
  return String(value).trim();
}

function parseJson(value) {
  if (typeof value !== "string") return value;

  try {
    return JSON.parse(value);
  } catch {
    return value;
  }
}

function numeric(value) {
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}

function roundedCoordinate(value, minimum, maximum) {
  const parsed = numeric(value);
  if (parsed === undefined || parsed < minimum || parsed > maximum) return undefined;
  return Number(parsed.toFixed(6));
}

function normalizeInformation(information) {
  const id = valueAsText(information.id);
  const titre = valueAsText(information.titre);
  const categorie = valueAsText(information.categorie).toLowerCase();
  const rue = valueAsText(information.adresse?.rue);
  const codePostal = valueAsText(information.adresse?.codePostal);
  const ville = valueAsText(information.adresse?.ville);

  if (!id || !titre || !["ecole", "college", "lycee", "mairie", "gare"].includes(categorie)) {
    return null;
  }

  const lon = roundedCoordinate(information.position?.lon, -180, 180);
  const lat = roundedCoordinate(information.position?.lat, -90, 90);

  return {
    id,
    titre,
    categorie,
    ...(lon !== undefined && lat !== undefined ? { position: { lon, lat } } : {}),
    adresse: {
      rue,
      codePostal,
      ville,
      departement: valueAsText(information.adresse?.departement) || DEPARTMENT_NAME,
    },
  };
}

async function requestJson(url, attempt = 1) {
  try {
    const response = await fetch(url, {
      headers: { Accept: "application/json", "User-Agent": "RichnouImmoData/1.0" },
      signal: AbortSignal.timeout(30000),
    });

    if (!response.ok) {
      const details = await response.text();
      throw new Error(`HTTP ${response.status} pour ${url}: ${details.slice(0, 300)}`);
    }

    return await response.json();
  } catch (error) {
    if (attempt >= 3) throw error;
    await new Promise((resolve) => setTimeout(resolve, attempt * 1000));
    return requestJson(url, attempt + 1);
  }
}

async function fetchOpendatasoftRecords(endpoint, where) {
  const limit = 100;
  let offset = 0;
  const records = [];

  while (true) {
    const url = new URL(endpoint);
    url.searchParams.set("where", where);
    url.searchParams.set("limit", String(limit));
    url.searchParams.set("offset", String(offset));

    const payload = await requestJson(url);
    const page = Array.isArray(payload.results) ? payload.results : [];
    records.push(...page);

    const total = Number(payload.total_count);
    if (page.length === 0 || page.length < limit || (Number.isFinite(total) && records.length >= total)) {
      break;
    }

    offset += page.length;
  }

  return records;
}

async function writeOutput(filename, records) {
  await fs.mkdir(OUTPUT_DIR, { recursive: true });
  const filePath = path.join(OUTPUT_DIR, filename);
  await fs.writeFile(filePath, `${JSON.stringify(records, null, 2)}\n`, "utf8");
  console.log(`${records.length} enregistrement(s) écrit(s) dans ${filePath}`);
}

async function readOutput(filename) {
  const filePath = path.join(OUTPUT_DIR, filename);
  const content = await fs.readFile(filePath, "utf8");
  const parsed = JSON.parse(content);
  if (!Array.isArray(parsed)) throw new Error(`${filename} doit contenir un tableau JSON`);
  return parsed;
}

module.exports = {
  DEPARTMENT_CODE,
  DEPARTMENT_NAME,
  fetchOpendatasoftRecords,
  normalizeInformation,
  numeric,
  parseJson,
  readOutput,
  requestJson,
  roundedCoordinate,
  valueAsText,
  writeOutput,
};
