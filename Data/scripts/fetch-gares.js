const {
  DEPARTMENT_CODE,
  DEPARTMENT_NAME,
  fetchOpendatasoftRecords,
  normalizeInformation,
  parseJson,
  requestJson,
  valueAsText,
  writeOutput,
} = require("./utils");

const endpoint =
  "https://ressources.data.sncf.com/api/explore/v2.1/catalog/datasets/gares-de-voyageurs/records";
const reverseGeocodingEndpoint = "https://data.geopf.fr/geocodage/reverse";

function getCoordinates(value) {
  const position = parseJson(value);
  if (Array.isArray(position)) return { lat: position[0], lon: position[1] };
  if (position && typeof position === "object") {
    return { lat: position.lat ?? position.latitude, lon: position.lon ?? position.longitude };
  }
  return null;
}

async function reverseGeocode({ lat, lon }) {
  const url = new URL(reverseGeocodingEndpoint);
  url.searchParams.set("lat", String(lat));
  url.searchParams.set("lon", String(lon));
  url.searchParams.set("index", "address");

  const result = await requestJson(url);
  const properties = result.features?.[0]?.properties;
  if (!properties) return null;

  return {
    rue: properties.name || properties.street || properties.label?.split(",")[0] || "",
    codePostal: properties.postcode || properties.postalcode || "",
    ville: properties.city || properties.cityname || "",
  };
}

async function main() {
  const records = await fetchOpendatasoftRecords(endpoint, `startswith(codeinsee,"${DEPARTMENT_CODE}")`);
  const informations = [];
  let sansAdresse = 0;

  for (const record of records) {
    const position = getCoordinates(record.position_geographique);
    if (!position || position.lat === undefined || position.lon === undefined) {
      sansAdresse += 1;
      continue;
    }

    try {
      const address = await reverseGeocode(position);
      if (!address?.codePostal || !address?.ville) {
        sansAdresse += 1;
        continue;
      }

      const information = normalizeInformation({
        id: `gare-${valueAsText(record.id)}`,
        titre: record.nom,
        categorie: "gare",
        position,
        adresse: { ...address, departement: DEPARTMENT_NAME },
      });

      if (information) informations.push(information);
      else sansAdresse += 1;
    } catch (error) {
      sansAdresse += 1;
      console.warn(`Géocodage impossible pour ${record.nom || record.id} : ${error.message}`);
    }

    await new Promise((resolve) => setTimeout(resolve, 150));
  }

  await writeOutput("gares.json", informations);
  console.log(`Département ${DEPARTMENT_CODE} : ${informations.length} gare(s) avec adresse; ${sansAdresse} ignorée(s).`);
}

main().catch((error) => {
  console.error("Échec de la récupération des gares :", error.message);
  process.exitCode = 1;
});
