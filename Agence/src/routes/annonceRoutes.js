const express = require("express");
const Annonce = require("../models/Annonce");

const router = express.Router();

router.get("/", async (req, res) => {
  try {
    const filtres = {};
    if (req.query.ville) {
      filtres["adresse.ville"] = { $regex: req.query.ville, $options: "i" };
    }
    if (req.query.prixMin || req.query.prixMax) {
      filtres.prix = {};
      if (req.query.prixMin) filtres.prix.$gte = Number(req.query.prixMin);
      if (req.query.prixMax) filtres.prix.$lte = Number(req.query.prixMax);
    }
    if (req.query.surfaceMin || req.query.surfaceMax) {
      filtres.surface = {};
      if (req.query.surfaceMin) filtres.surface.$gte = Number(req.query.surfaceMin);
      if (req.query.surfaceMax) filtres.surface.$lte = Number(req.query.surfaceMax);
    }

    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.max(1, Math.min(50, Number(req.query.limit) || 10));
    const [annonces, total] = await Promise.all([
      Annonce.find(filtres).skip((page - 1) * limit).limit(limit),
      Annonce.countDocuments(filtres),
    ]);
    res.json({ total, page, limit, totalPages: Math.ceil(total / limit), annonces });
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de la recherche des annonces", erreur: error.message });
  }
});

router.post("/", async (req, res) => {
  try {
    const annonce = await Annonce.create(req.body);
    res.status(201).json(annonce);
  } catch (error) {
    res.status(400).json({ message: "Erreur lors de la création de l'annonce", erreur: error.message });
  }
});

router.get("/:id", async (req, res) => {
  try {
    const annonce = await Annonce.findById(req.params.id);
    if (!annonce) return res.status(404).json({ message: "Annonce introuvable" });
    res.json(annonce);
  } catch (error) {
    const invalidId = error.name === "CastError";
    res.status(invalidId ? 400 : 500).json({
      message: invalidId ? "Identifiant d'annonce invalide" : "Erreur lors de la récupération de l'annonce",
      erreur: error.message,
    });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const annonce = await Annonce.findByIdAndUpdate(req.params.id, req.body, {
      new: true,
      runValidators: true,
    });
    if (!annonce) return res.status(404).json({ message: "Annonce introuvable" });
    res.json(annonce);
  } catch (error) {
    const invalidInput = ["CastError", "ValidationError"].includes(error.name);
    res.status(invalidInput ? 400 : 500).json({ message: "Erreur lors de la modification de l'annonce", erreur: error.message });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const annonce = await Annonce.findByIdAndDelete(req.params.id);
    if (!annonce) return res.status(404).json({ message: "Annonce introuvable" });
    res.json({ message: "Annonce supprimée avec succès", annonce });
  } catch (error) {
    const invalidId = error.name === "CastError";
    res.status(invalidId ? 400 : 500).json({ message: "Erreur lors de la suppression de l'annonce", erreur: error.message });
  }
});

module.exports = router;
