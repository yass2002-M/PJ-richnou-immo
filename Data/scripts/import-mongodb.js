require("dotenv").config();

const { MongoClient } = require("mongodb");
const { readOutput } = require("./utils");

const MONGODB_URI = process.env.MONGODB_URI || "mongodb://127.0.0.1:27018/richnou_reseau";
const COLLECTION_NAME = "information";
const BATCH_SIZE = 500;

async function main() {
  const informations = await readOutput("informations.json");
  if (informations.length === 0) {
    throw new Error("Aucune information à importer. Vérifie les fichiers générés dans Data/output.");
  }

  const client = new MongoClient(MONGODB_URI);

  try {
    await client.connect();
    const database = client.db();
    const collection = database.collection(COLLECTION_NAME);

    for (let index = 0; index < informations.length; index += BATCH_SIZE) {
      const batch = informations.slice(index, index + BATCH_SIZE);
      const now = new Date();
      const operations = batch.map((information) => ({
        updateOne: {
          filter: { id: information.id },
          update: {
            $set: { ...information, updatedAt: now },
            $setOnInsert: { createdAt: now },
          },
          upsert: true,
        },
      }));

      await collection.bulkWrite(operations, { ordered: false });
    }

    const importedCount = await collection.countDocuments();
    console.log(`${informations.length} information(s) importée(s) ou mise(s) à jour dans ${database.databaseName}.${COLLECTION_NAME}.`);
    console.log(`${importedCount} document(s) au total dans la collection.`);
  } finally {
    await client.close();
  }
}

main().catch((error) => {
  console.error("Échec de l'import MongoDB :", error.message);
  process.exitCode = 1;
});
