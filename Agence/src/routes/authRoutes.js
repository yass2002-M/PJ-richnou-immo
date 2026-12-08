const express = require("express");
const bcrypt = require("bcryptjs");
const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { authenticate } = require("../middleware/authMiddleware");
const { getJwtSecret } = require("../config/jwt");

const router = express.Router();

router.post("/login", async (req, res) => {
  const email = typeof req.body?.email === "string" ? req.body.email.trim().toLowerCase() : "";
  const password = typeof req.body?.password === "string" ? req.body.password : "";
  const user = await User.findOne({ email }).select("+password");
  if (!user || !(await bcrypt.compare(password, user.password))) {
    return res.status(401).json({ message: "Email ou mot de passe incorrect" });
  }

  const token = jwt.sign({}, getJwtSecret(), {
    algorithm: "HS256", subject: user.id, issuer: "richnou-immo", expiresIn: "1h",
  });
  return res.json({ token, user: { id: user.id, nom: user.nom, email: user.email, role: user.role } });
});

router.get("/me", authenticate, (req, res) => {
  res.json({ user: { id: req.user.id, nom: req.user.nom, email: req.user.email, role: req.user.role } });
});

module.exports = router;
