const express = require("express");
const Annonce = require("../models/Annonce");
const informationGrpcClient = require("../services/informationGrpcClient");
const { authenticate, requireRole } = require("../middleware/authMiddleware");

const router = express.Router();
router.use(authenticate);

const champsModifiables = [
  "reference", "titre", "description", "prix", "surface", "nombrePieces", "type", "adresse",
];

function peutGererAnnonce(user, annonce) {
  return user.role === "admin" || String(annonce.proprietaire || "") === String(user._id);
}

router.get("/", async (req, res) => {
  try {
    const {
      ville,
      prixMin,
      prixMax,
      surfaceMin,
      surfaceMax,
      page = 1,
      limit = 10,
    } = req.query;

    const filtres = {};

    // Recherche par ville
    if (ville) {
      filtres["adresse.ville"] = {
        $regex: ville,
        $options: "i",
      };
    }

    // Filtre de prix
    if (prixMin || prixMax) {
      filtres.prix = {};

      if (prixMin) {
        filtres.prix.$gte = Number(prixMin);
      }

      if (prixMax) {
        filtres.prix.$lte = Number(prixMax);
      }
    }

    // Filtre de surface
    if (surfaceMin || surfaceMax) {
      filtres.surface = {};

      if (surfaceMin) {
        filtres.surface.$gte = Number(surfaceMin);
      }

      if (surfaceMax) {
        filtres.surface.$lte = Number(surfaceMax);
      }
    }

    const pageActuelle = Math.max(1, Number(page));
    const limite = Math.max(1, Math.min(50, Number(limit)));
    const skip = (pageActuelle - 1) * limite;

    const [annonces, total] = await Promise.all([
      Annonce.find(filtres).skip(skip).limit(limite),

      Annonce.countDocuments(filtres),
    ]);

    res.json({
      total,
      page: pageActuelle,
      limit: limite,
      totalPages: Math.ceil(total / limite),
      annonces,
    });
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la recherche des annonces",
      erreur: error.message,
    });
  }
});

router.get("/mes-annonces", async (req, res) => {
  try {
    const annonces = await Annonce.find({ proprietaire: req.user._id }).sort({ createdAt: -1 });
    res.json({ total: annonces.length, annonces });
  } catch (error) {
    res.status(500).json({
      message: "Erreur lors de la récupération de vos annonces",
      erreur: error.message,
    });
  }
});

router.get("/export", requireRole("admin"), async (req, res) => {
  try {
    const annonces = await Annonce.find().sort({ createdAt: 1 });
    res.set("Content-Disposition", 'attachment; filename="annonces-richnou.json"');
    res.json(annonces);
  } catch (error) {
    res.status(500).json({ message: "Erreur lors de l'export des annonces", erreur: error.message });
  }
});

router.post("/import", requireRole("admin"), async (req, res) => {
  const entries = Array.isArray(req.body) ? req.body : req.body?.annonces;
  if (!Array.isArray(entries) || entries.length === 0 || entries.length > 1000) {
    return res.status(400).json({ message: "Envoyez un tableau contenant entre 1 et 1000 annonces" });
  }

  try {
    const annonces = await Annonce.insertMany(
      entries.map((entry) => {
        const { _id, __v, createdAt, updatedAt, proprietaire, ...champsAnnonce } = entry;
        return { ...champsAnnonce, proprietaire: req.user._id };
      }),
      { ordered: true },
    );
    res.status(201).json({ message: "Import terminé", total: annonces.length, annonces });
  } catch (error) {
    res.status(400).json({ message: "Import impossible : vérifiez le format des annonces", erreur: error.message });
  }
});

// POST annonce

router.post("/", async (req, res) => {
  try {
    const annonce = new Annonce({ ...req.body, proprietaire: req.user._id });

    const nouvelleAnnonce = await annonce.save();

    res.status(201).json(nouvelleAnnonce);
  } catch (error) {
    res.status(400).json({
      message: "Erreur lors de la création de l'annonce",
      erreur: error.message,
    });
  }
});

router.put("/:id", async (req, res) => {
  try {
    const annonceExistante = await Annonce.findById(req.params.id);

    if (!annonceExistante) {
      return res.status(404).json({
        message: "Annonce introuvable",
      });
    }

    if (!peutGererAnnonce(req.user, annonceExistante)) {
      return res.status(403).json({ message: "Vous ne pouvez modifier que vos annonces" });
    }

    const modifications = Object.fromEntries(
      champsModifiables
        .filter((champ) => Object.hasOwn(req.body, champ))
        .map((champ) => [champ, req.body[champ]]),
    );
    annonceExistante.set(modifications);
    const annonceModifiee = await annonceExistante.save();

    res.json(annonceModifiee);
  } catch (error) {
    const erreurClient = ["CastError", "ValidationError"].includes(error.name);

    res.status(erreurClient ? 400 : 500).json({
      message: erreurClient
        ? "Identifiant ou données d'annonce invalides"
        : "Erreur lors de la modification de l'annonce",
      erreur: error.message,
    });
  }
});

router.delete("/:id", async (req, res) => {
  try {
    const annonceExistante = await Annonce.findById(req.params.id);

    if (!annonceExistante) {
      return res.status(404).json({
        message: "Annonce introuvable",
      });
    }

    if (!peutGererAnnonce(req.user, annonceExistante)) {
      return res.status(403).json({ message: "Vous ne pouvez supprimer que vos annonces" });
    }

    const annonceSupprimee = await Annonce.findByIdAndDelete(req.params.id);

    res.json({
      message: "Annonce supprimée avec succès",
      annonce: annonceSupprimee,
    });
  } catch (error) {
    const identifiantInvalide = error.name === "CastError";

    res.status(identifiantInvalide ? 400 : 500).json({
      message: identifiantInvalide
        ? "Identifiant d'annonce invalide"
        : "Erreur lors de la suppression de l'annonce",
      erreur: error.message,
    });
  }
});

router.get("/:id", async (req, res) => {
  let annonce;

  try {
    annonce = await Annonce.findById(req.params.id);
  } catch (error) {
    return res.status(error.name === "CastError" ? 400 : 500).json({
      message: error.name === "CastError"
        ? "Identifiant d'annonce invalide"
        : "Erreur lors de la récupération de l'annonce",
      erreur: error.name === "CastError" ? undefined : error.message,
    });
  }

  if (!annonce) {
    return res.status(404).json({
      message: "Annonce introuvable",
    });
  }

  let informations = [];

  if (annonce.adresse?.codePostal) {
    try {
      informations = await informationGrpcClient.getByCodePostal(annonce.adresse.codePostal);
    } catch (error) {
      return res.status(502).json({
        message: "Impossible de récupérer les informations du Réseau via gRPC",
        erreur: error.details || error.message,
      });
    }
  }

  res.json({ annonce, informations });
});

module.exports = router;
