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
  "https://api-lannuaire.service-public.gouv.fr/api/explore/v2.1/catalog/datasets/api-lannuaire-administration/records";

function getMairieAddress(value) {
  const addresses = parseJson(value);
  if (!Array.isArray(addresses)) return null;
  return addresses.find((address) => address.type_adresse === "Adresse") || addresses[0] || null;
}

function hasMairiePivot(value) {
  const pivot = parseJson(value);
  const serialized = typeof pivot === "string" ? pivot : JSON.stringify(pivot || "");
  return serialized.toLocaleLowerCase("fr-FR").includes("mairie");
}

async function main() {
  const where = `startswith(code_insee_commune,"${DEPARTMENT_CODE}") AND pivot LIKE "mairie"`;
  const records = await fetchOpendatasoftRecords(endpoint, where);
  const informations = records
    .filter((record) => hasMairiePivot(record.pivot))
    .map((record) => {
      const address = getMairieAddress(record.adresse);
      if (!address) return null;

      return normalizeInformation({
        id: `mairie-${valueAsText(record.id)}`,
        titre: record.nom,
        categorie: "mairie",
        position: { lon: address.longitude, lat: address.latitude },
        adresse: {
          rue: [address.numero_voie, address.complement1, address.complement2]
            .map(valueAsText)
            .filter(Boolean)
            .join(", "),
          codePostal: address.code_postal,
          ville: address.nom_commune,
          departement: DEPARTMENT_NAME,
        },
      });
    })
    .filter(Boolean);

  await writeOutput("mairies.json", informations);
  console.log(`Département ${DEPARTMENT_CODE} : mairies récupérées.`);
}

main().catch((error) => {
  console.error("Échec de la récupération des mairies :", error.message);
  process.exitCode = 1;
});
