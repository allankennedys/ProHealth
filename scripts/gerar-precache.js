/* global __dirname */
// Roda depois de `expo export --platform web`: escreve em dist/sw.js a lista de arquivos da interface
// que o service worker guarda, com uma versão calculada do conteúdo, e cria o 404.html do GitHub Pages.
const { createHash } = require("crypto");
const fs = require("fs");
const path = require("path");

const dist = path.resolve(__dirname, "..", process.argv[2] ?? "dist");

function listar(pasta) {
  return fs.readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const p = path.join(pasta, e.name);
    return e.isDirectory() ? listar(p) : [path.relative(dist, p).split(path.sep).join("/")];
  });
}

const doApp = (a) =>
  (a.startsWith("_expo/static/") && /\.(js|css)$/.test(a)) ||
  (a.startsWith("assets/") && /\.(png|jpg|svg)$/.test(a)) ||
  // O Expo exporta todas as fontes de ícones; o app usa só estas. As outras entram no cache se forem pedidas.
  /\/(MaterialCommunityIcons|MaterialIcons)\.[^/]*ttf$/.test(a) ||
  ["manifest.webmanifest", "icon-192.png", "icon-512.png", "apple-touch-icon.png", "favicon.ico"].includes(a);

const arquivos = listar(dist).filter(doApp).sort();
if (!arquivos.some((a) => a.endsWith(".js"))) throw new Error("Nenhum script encontrado em dist. Rode o export antes.");

const hash = createHash("sha256");
for (const a of ["index.html", "sw.js", ...arquivos]) hash.update(a).update(fs.readFileSync(path.join(dist, a)));
const versao = hash.digest("hex").slice(0, 12);

const sw = path.join(dist, "sw.js");
const original = fs.readFileSync(sw, "utf8");
const pronto = original
  .replace('const VERSAO = "dev";', `const VERSAO = "${versao}";`)
  .replace("const ARQUIVOS = [];", `const ARQUIVOS = ${JSON.stringify(["./", ...arquivos])};`);
if (!pronto.includes(versao) || pronto.includes("const ARQUIVOS = [];")) throw new Error("dist/sw.js não tem os marcadores esperados (já foi gerado?).");
fs.writeFileSync(sw, pronto);
fs.copyFileSync(path.join(dist, "index.html"), path.join(dist, "404.html"));

const total = arquivos.reduce((t, a) => t + fs.statSync(path.join(dist, a)).size, 0);
console.log(`Service worker ${versao}: ${arquivos.length + 1} arquivos, ${(total / 1e6).toFixed(1)} MB`);
