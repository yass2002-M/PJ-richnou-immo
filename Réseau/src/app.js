const express = require("express");
const informationRoutes = require("./routes/informationRoutes");

const app = express();

app.use(express.json());

app.get("/", (req, res) => {
  res.json({ message: "Bienvenue sur l'API du Réseau Richnou Immo" });
});

app.use("/api/informations", informationRoutes);

module.exports = app;
