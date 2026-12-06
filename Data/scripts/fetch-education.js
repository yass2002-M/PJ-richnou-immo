const {
  DEPARTMENT_CODE,
  DEPARTMENT_NAME,
  fetchOpendatasoftRecords,
  normalizeInformation,
  parseJson,
  valueAsText,
  writeOutput,
} = require("./utils");

const endpoint =
  "https://data.education.gouv.fr/api/explore/v2.1/catalog/datasets/fr-en-annuaire-education/records";

function getCategory(type) {
  const normalized = valueAsText(type).toLocaleLowerCase("fr-FR");
  if (normalized.includes("ecole") || normalized.includes("école")) return "ecole";
  if (normalized.includes("collège") || normalized.includes("college")) return "college";
  if (normalized.includes("lycée") || normalized.includes("lycee")) return "lycee";
  return null;
}

function getPosition(record) {
  const position = parseJson(record.position);
  if (Array.isArray(position)) return { lat: position[0], lon: position[1] };
  if (position && typeof position === "object") {
    return {
      lat: position.lat ?? position.latitude ?? record.latitude,
      lon: position.lon ?? position.longitude ?? record.longitude,
    };
  }
  return { lat: record.latitude, lon: record.longitude };
}

async function main() {
  const departmentCode = DEPARTMENT_CODE.padStart(3, "0");
  const records = await fetchOpendatasoftRecords(endpoint, `code_departement="${departmentCode}"`);
  if (records.length === 0) {
    throw new Error(`Aucun établissement retourné pour le code départemental ${departmentCode}.`);
  }

  const informations = records
    .map((record) => {
      const categorie = getCategory(record.type_etablissement);
      if (!categorie) return null;

      const idSource = valueAsText(record.identifiant_de_l_etablissement);
      const position = getPosition(record);
      const rue = [record.adresse_1, record.adresse_2]
        .map(valueAsText)
        .filter(Boolean)
        .join(", ");

      return normalizeInformation({
        id: `education-${idSource}`,
        titre: record.nom_etablissement,
        categorie,
        position: { lon: position.lon, lat: position.lat },
        adresse: {
          rue,
          codePostal: record.code_postal,
          ville: record.nom_commune,
          departement: record.libelle_departement || DEPARTMENT_NAME,
        },
      });
    })
    .filter(Boolean);

  await writeOutput("education.json", informations);
  console.log(`Département ${DEPARTMENT_CODE} : écoles, collèges et lycées récupérés.`);
}

main().catch((error) => {
  console.error("Échec de la récupération des données de l'Éducation nationale :", error.message);
  process.exitCode = 1;
});
