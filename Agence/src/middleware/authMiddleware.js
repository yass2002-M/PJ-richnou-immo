const jwt = require("jsonwebtoken");
const User = require("../models/User");
const { getJwtSecret } = require("../config/jwt");

async function authenticate(req, res, next) {
  const authorization = req.get("authorization") || "";
  const match = authorization.match(/^Bearer\s+(.+)$/i);
  if (!match) return res.status(401).json({ message: "Authentification requise" });

  try {
    const payload = jwt.verify(match[1], getJwtSecret(), {
      algorithms: ["HS256"], issuer: "richnou-immo",
    });
    const user = await User.findById(payload.sub).select("nom email role");
    if (!user) return res.status(401).json({ message: "Token invalide" });
    req.user = user;
    next();
  } catch {
    return res.status(401).json({ message: "Token invalide ou expiré" });
  }
}

function requireRole(...roles) {
  return (req, res, next) => req.user && roles.includes(req.user.role)
    ? next()
    : res.status(403).json({ message: "Accès interdit" });
}

module.exports = { authenticate, requireRole };
