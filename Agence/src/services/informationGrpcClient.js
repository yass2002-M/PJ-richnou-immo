const path = require("node:path");
const grpc = require("@grpc/grpc-js");
const protoLoader = require("@grpc/proto-loader");

const PROTO_PATH = process.env.GRPC_PROTO_PATH
  || path.resolve(__dirname, "../../../Réseau/proto/information.proto");
const GRPC_ADDRESS = process.env.GRPC_RESEAU_ADDRESS || "127.0.0.1:50051";

const packageDefinition = protoLoader.loadSync(PROTO_PATH, {
  keepCase: false,
  longs: String,
  enums: String,
  defaults: true,
  oneofs: true,
});

const informationPackage = grpc.loadPackageDefinition(packageDefinition).information;
const client = new informationPackage.InformationService(
  GRPC_ADDRESS,
  grpc.credentials.createInsecure(),
);

function getByCodePostal(codePostal) {
  return new Promise((resolve, reject) => {
    client.getByCodePostal(
      { codePostal },
      { deadline: Date.now() + 5000 },
      (error, response) => {
        if (error) {
          reject(error);
          return;
        }

        resolve(response.informations || []);
      },
    );
  });
}

module.exports = { getByCodePostal };
