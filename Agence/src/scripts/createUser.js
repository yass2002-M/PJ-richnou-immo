require("dotenv").config();
const mongoose = require("mongoose");
const bcrypt = require("bcryptjs");
const connectDatabase = require("../config/database");
const User = require("../models/User");
const { getJwtSecret } = require("../config/jwt");

async function main() {
  getJwtSecret();
  const { NEW_USER_NAME: nom, NEW_USER_EMAIL, NEW_USER_PASSWORD: password } = process.env;
  const email = (NEW_USER_EMAIL || "").trim().toLowerCase();
  const role = process.env.NEW_USER_ROLE || "vendeur";
  if (!nom?.trim() || !email || !email.includes("@")) throw new Error("Renseignez NEW_USER_NAME et un NEW_USER_EMAIL valide dans .env.");
  if (!password || Buffer.byteLength(password, "utf8") < 12 || Buffer.byteLength(password, "utf8") > 72) {
    throw new Error("NEW_USER_PASSWORD doit contenir entre 12 et 72 octets.");
  }
  if (!["admin", "vendeur"].includes(role)) throw new Error("NEW_USER_ROLE doit être admin ou vendeur.");

  await connectDatabase();
  const hash = await bcrypt.hash(password, 12);
  await User.findOneAndUpdate(
    { email },
    { $set: { nom: nom.trim(), password: hash, role } },
    { upsert: true, runValidators: true, setDefaultsOnInsert: true },
  );
  console.log(`Compte ${role} prêt pour ${email}.`);
}

main().catch((error) => {
  console.error("Création du compte impossible :", error.message);
  process.exitCode = 1;
}).finally(async () => {
  await mongoose.disconnect();
});
