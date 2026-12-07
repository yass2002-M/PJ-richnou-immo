const mongoose = require("mongoose");

async function connectDatabase() {
  try {
    await mongoose.connect(process.env.MONGODB_URI);
    console.log("MongoDB Réseau connecté avec succès");
  } catch (error) {
    console.error("Erreur de connexion à MongoDB Réseau :", error.message);
    process.exit(1);
  }
}

module.exports = connectDatabase;
