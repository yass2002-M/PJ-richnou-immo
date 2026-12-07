const { spawn } = require("node:child_process");
const path = require("node:path");

const scripts = ["index.js", path.join("grpc", "server.js")];
const children = scripts.map((script) => spawn(process.execPath, [path.join(__dirname, script)], { stdio: "inherit" }));
let stopping = false;

function stopChildren(signal = "SIGTERM") {
  if (stopping) return;
  stopping = true;
  for (const child of children) {
    if (child.exitCode === null && child.signalCode === null) child.kill(signal);
  }
}

process.on("SIGTERM", () => stopChildren("SIGTERM"));
process.on("SIGINT", () => stopChildren("SIGINT"));

for (const child of children) {
  child.on("error", (error) => {
    console.error("Impossible de démarrer un service Réseau :", error.message);
    process.exitCode = 1;
    stopChildren();
  });
  child.on("exit", (code, signal) => {
    if (!stopping) {
      console.error(`Un service Réseau s'est arrêté (${signal || code}); arrêt du conteneur.`);
      process.exitCode = code && code > 0 ? code : 1;
      stopChildren();
    }
  });
}
