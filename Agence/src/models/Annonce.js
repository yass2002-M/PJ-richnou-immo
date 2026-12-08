const mongoose = require("mongoose");

const annonceSchema = new mongoose.Schema(
  {
    proprietaire: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    },
    reference: {
      type: String,
      trim: true,
      unique: true,
      sparse: true,
    },
    titre: {
      type: String,
      required: true,
      trim: true,
    },

    description: {
      type: String,
      required: true,
    },

    prix: {
      type: Number,
      required: true,
      min: 0,
    },

    surface: {
      type: Number,
      required: true,
      min: 0,
    },

    nombrePieces: {
      type: Number,
      required: true,
      min: 1,
    },

    type: {
      type: String,
      enum: ["vente", "location"],
      required: true,
    },

    adresse: {
      rue: String,
      codePostal: String,
      ville: String,
      departement: String,
    },
  },
  {
    timestamps: true,
  },
);

module.exports = mongoose.model("Annonce", annonceSchema);
