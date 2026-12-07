require("dotenv").config();

const path = require("node:path");
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");
const Information = require("../models/Information");
const connectDatabase = require("../config/database");

const PROTO_PATH = path.join(__dirname, "../../proto/information.proto");
const PORT = Number(process.env.GRPC_PORT || 50051);

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const informationPackage = grpc.loadPackageDefinition(packageDefinition).information;
const server = new grpc.Server();

async function getByCodePostal(call, callback) {
  const codePostal = String(call.request.codePostal || "").trim();

  if (!/^\d{5}$/.test(codePostal)) {
    callback({
      code: grpc.status.INVALID_ARGUMENT,
      details: "Le code postal doit contenir 5 chiffres.",
    });
    return;
  }

  try {
    const records = await Information.find({ "adresse.codePostal": codePostal })
      .sort({ categorie: 1, titre: 1 })
      .lean();

    callback(null, {
      informations: records.map((record) => ({
        id: record.id || "",
        titre: record.titre || "",
        categorie: record.categorie || "",
        rue: record.adresse?.rue || "",
        codePostal: record.adresse?.codePostal || "",
        ville: record.adresse?.ville || "",
        departement: record.adresse?.departement || "",
        lon: record.position?.lon || 0,
        lat: record.position?.lat || 0,
      })),
    });
  } catch (error) {
    callback({
      code: grpc.status.INTERNAL,
      details: "Erreur lors de la recherche des informations locales.",
    });
  }
}

server.addService(informationPackage.InformationService.service, {
  getByCodePostal,
});

async function startServer() {
  await connectDatabase();

  server.bindAsync(
    `0.0.0.0:${PORT}`,
    grpc.ServerCredentials.createInsecure(),
    (error, boundPort) => {
      if (error) {
        console.error("Erreur de démarrage du serveur gRPC :", error.message);
        process.exit(1);
      }

      console.log(`Serveur gRPC Réseau démarré sur le port ${boundPort}`);
    },
  );
}

process.on("SIGINT", () => {
  server.tryShutdown(() => process.exit(0));
});

process.on("SIGTERM", () => {
  server.tryShutdown(() => process.exit(0));
});

startServer();
