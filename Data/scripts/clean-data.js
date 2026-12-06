const {
  normalizeInformation,
  readOutput,
  writeOutput,
} = require("./utils");

async function main() {
  const inputFiles = ["education.json", "mairies.json", "gares.json"];
  const allRecords = (await Promise.all(inputFiles.map(readOutput))).flat();
  const byId = new Map();
  let invalidCount = 0;

  for (const record of allRecords) {
    const normalized = normalizeInformation(record);
    if (!normalized) {
      invalidCount += 1;
      continue;
    }

    byId.set(normalized.id, normalized);
  }

  const cleaned = [...byId.values()];
  await writeOutput("informations.json", cleaned);
  console.log(`${invalidCount} enregistrement(s) invalide(s) ignoré(s); ${cleaned.length} information(s) prêtes à importer.`);
}

main().catch((error) => {
  console.error("Échec du nettoyage des données :", error.message);
  process.exitCode = 1;
});
