require("dotenv").config();

const mongoose = require("mongoose");
const Annonce = require("../models/Annonce");

const annonces = [
  ["Appartement familial lumineux", "vente", 315000, 68, 3, "92000", "Nanterre"],
  ["Deux-pièces proche des commerces", "vente", 420000, 47, 2, "92100", "Boulogne-Billancourt"],
  ["Appartement calme avec balcon", "location", 1450, 43, 2, "92400", "Courbevoie"],
  ["Trois-pièces traversant", "vente", 389000, 71, 3, "92600", "Asnières-sur-Seine"],
  ["Appartement familial avec cave", "location", 1500, 63, 3, "92700", "Colombes"],
  ["Maison avec jardin", "vente", 595000, 89, 4, "92500", "Rueil-Malmaison"],
  ["Deux-pièces meublé près du métro", "location", 1600, 48, 2, "92800", "Puteaux"],
  ["Appartement rénové avec balcon", "vente", 520000, 51, 2, "92300", "Levallois-Perret"],
  ["Trois-pièces familial", "location", 1790, 66, 3, "92130", "Issy-les-Moulineaux"],
  ["Studio lumineux", "vente", 249000, 28, 1, "92120", "Montrouge"],
  ["Maison spacieuse avec terrasse", "vente", 675000, 102, 5, "92140", "Clamart"],
  ["Deux-pièces proche du RER", "location", 1200, 45, 2, "92160", "Antony"],
  ["Appartement de standing", "vente", 850000, 79, 3, "92200", "Neuilly-sur-Seine"],
  ["Appartement une chambre", "location", 1090, 32, 1, "92110", "Clichy"],
  ["Maison familiale avec terrasse", "vente", 610000, 92, 4, "92150", "Suresnes"],
  ["Trois-pièces proche du tramway", "location", 1400, 64, 3, "92230", "Gennevilliers"],
  ["Deux-pièces rénové", "vente", 330000, 50, 2, "92320", "Châtillon"],
  ["Appartement fonctionnel", "location", 1100, 42, 2, "92220", "Bagneux"],
  ["Trois-pièces avec vue dégagée", "vente", 470000, 74, 3, "92190", "Meudon"],
  ["Studio meublé", "location", 980, 30, 1, "92170", "Vanves"],
].map(([titre, type, prix, surface, nombrePieces, codePostal, ville], index) => ({
  reference: `RICHNOU-92-${String(index + 1).padStart(3, "0")}`,
  titre,
  description: "Annonce fictive générée pour les tests et la démonstration du projet Richnou Immo.",
  prix,
  surface,
  nombrePieces,
  type,
  adresse: {
    rue: `Adresse fictive de démonstration ${index + 1}`,
    codePostal,
    ville,
    departement: "Hauts-de-Seine",
  },
}));

async function main() {
  if (!process.env.MONGODB_URI) {
    throw new Error("MONGODB_URI est absente. Vérifie le fichier .env de l'Agence.");
  }

  await mongoose.connect(process.env.MONGODB_URI);

  try {
    for (const annonce of annonces) {
      await Annonce.findOneAndUpdate(
        { reference: annonce.reference },
        { $set: annonce },
        {
          upsert: true,
          returnDocument: "after",
          runValidators: true,
          setDefaultsOnInsert: true,
        },
      );
    }

    const [total, annoncesDemo] = await Promise.all([
      Annonce.countDocuments(),
      Annonce.countDocuments({ reference: /^RICHNOU-92-/ }),
    ]);

    console.log(`${annonces.length} annonces de démonstration créées ou mises à jour.`);
    console.log(`${annoncesDemo} annonces de démonstration; ${total} annonces au total dans la base.`);
  } finally {
    await mongoose.disconnect();
  }
}

main().catch((error) => {
  console.error("Échec de la génération des annonces :", error.message);
  process.exitCode = 1;
});
