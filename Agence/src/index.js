require("dotenv").config();

const connectDatabase = require("./config/database");
const app = require("./app");
const { getJwtSecret } = require("./config/jwt");

const PORT = process.env.PORT || 3000;

async function startServer() {
  getJwtSecret();
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Serveur démarré sur le port ${PORT}`);
  });
}

startServer();
