require("dotenv").config();

const app = require("./app");
const connectDatabase = require("./config/database");

const PORT = process.env.PORT || 3001;

async function startServer() {
  await connectDatabase();

  app.listen(PORT, () => {
    console.log(`Serveur Réseau démarré sur le port ${PORT}`);
  });
}

startServer();
