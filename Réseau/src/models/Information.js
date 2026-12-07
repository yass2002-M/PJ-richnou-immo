const mongoose = require("mongoose");

const informationSchema = new mongoose.Schema(
  {
    id: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },
    titre: {
      type: String,
      required: true,
      trim: true,
    },
    categorie: {
      type: String,
      enum: ["ecole", "college", "lycee", "mairie", "gare"],
      required: true,
      index: true,
    },
    position: {
      lon: { type: Number, min: -180, max: 180 },
      lat: { type: Number, min: -90, max: 90 },
    },
    adresse: {
      rue: { type: String, trim: true },
      codePostal: { type: String, trim: true, index: true },
      ville: { type: String, trim: true },
      departement: { type: String, trim: true },
    },
  },
  {
    timestamps: true,
    id: false,
  },
);

module.exports = mongoose.model("Information", informationSchema);
