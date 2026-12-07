const express = require("express");
const Information = require("../models/Information");

const router = express.Router();
const categories = ["ecole", "college", "lycee", "mairie", "gare"];

router.get("/", async (req, res) => {
  try {
    const { codePostal, categorie } = req.query;
    const filtres = {};

    if (codePostal) {
      filtres["adresse.codePostal"] = String(codePostal).trim();
    }

    if (categorie) {
      if (!categories.includes(String(categorie).toLowerCase())) {
        return res.status(400).json({
          message: "Catégorie invalide",
          categoriesAutorisees: categories,
        });
      }

      filtres.categorie = String(categorie).toLowerCase();
    }

    const informations = await Information.find(filtres).sort({ titre: 1 });
    res.json(informations);
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la recherche des informations",
      erreur: error.message,
    });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const information = await Information.findOne({ id: req.params.id });

    if (!information) {
      return res.status(404).json({
        message: "Information introuvable",
      });
    }

    res.json(information);
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la récupération de l'information",
      erreur: error.message,
    });
  }
});

module.exports = router;
