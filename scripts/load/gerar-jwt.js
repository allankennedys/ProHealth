const crypto = require("crypto");
const fs = require("fs");

const segredo = process.env.JWT_SECRET;
const pacientes = Number(process.env.USERS || 300);
const familiares = Number(process.env.FAMILIARES || 30);
const saida = process.argv[2];

if (!segredo || !saida) {
  console.error("uso: JWT_SECRET=... node gerar-jwt.js arquivo.json");
  process.exit(1);
}

const b64 = (x) => Buffer.from(x).toString("base64url");

function assinar(sub) {
  const agora = Math.floor(Date.now() / 1000);
  const cab = b64(JSON.stringify({ alg: "HS256", typ: "JWT" }));
  const corpo = b64(JSON.stringify({ sub, role: "authenticated", aud: "authenticated", iat: agora, exp: agora + 7200 }));
  const sig = crypto.createHmac("sha256", segredo).update(`${cab}.${corpo}`).digest("base64url");
  return `${cab}.${corpo}.${sig}`;
}

const uuid = (prefixo, n) => `00000000-0000-4000-${prefixo}-${String(n).padStart(12, "0")}`;

const lista = [];
for (let n = 1; n <= pacientes; n++) {
  lista.push({ tipo: "paciente", id: uuid("8000", n), token: assinar(uuid("8000", n)) });
}
for (let n = 1; n <= familiares; n++) {
  const alvos = [];
  for (let k = 0; k < 10; k++) alvos.push(uuid("8000", ((n - 1) * 10 + k) % pacientes + 1));
  lista.push({ tipo: "familiar", id: uuid("9000", n), token: assinar(uuid("9000", n)), alvos });
}
fs.writeFileSync(saida, JSON.stringify(lista));
