const express = require("express");
const authRoutes = require("./routes/authRoutes");
const annonceRoutes = require("./routes/annonceRoutes");

const app = express();
app.use(express.json({ limit: "1mb" }));
app.get("/", (req, res) => res.json({ message: "Bienvenue sur l'API Richnou Immo" }));
app.use("/api/auth", authRoutes);
app.use("/api/annonces", annonceRoutes);

module.exports = app;
