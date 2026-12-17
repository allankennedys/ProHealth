// Service worker do ProHealth.
// Guarda só os arquivos da interface (página, scripts, fontes e ícones). Medições e outros dados de saúde
// vêm do Supabase, que é outra origem, e nunca passam por este cache.
// VERSAO e ARQUIVOS são preenchidos por scripts/gerar-precache.js depois do export.
const VERSAO = "dev";
const ARQUIVOS = [];
const CACHE = `prohealth-interface-${VERSAO}`;
const ESPERA_REDE_MS = 5000;
const inicio = () => self.registration.scope;

self.addEventListener("install", (e) => {
  e.waitUntil((async () => {
    const cache = await caches.open(CACHE);
    await cache.addAll(ARQUIVOS.map((a) => new Request(new URL(a, inicio()), { cache: "reload" })));
    await self.skipWaiting();
  })());
});

self.addEventListener("activate", (e) => {
  e.waitUntil((async () => {
    const nomes = await caches.keys();
    await Promise.all(nomes.filter((n) => n.startsWith("prohealth-interface-") && n !== CACHE).map((n) => caches.delete(n)));
    await self.clients.claim();
  })());
});

// Página: rede primeiro, para abrir sempre a versão mais nova; cópia guardada se a rede falhar ou demorar.
async function abrirPagina(pedido) {
  const guardada = await caches.match(new URL("./", inicio()).href, { cacheName: CACHE });
  if (!guardada) return fetch(pedido);
  try {
    const resposta = await Promise.race([
      fetch(pedido),
      new Promise((_, falhar) => setTimeout(() => falhar(new Error("tempo esgotado")), ESPERA_REDE_MS)),
    ]);
    // O GitHub Pages responde 404 para rotas internas (ex.: /privacy); quem resolve a rota é o app.
    return resposta.ok || resposta.type === "opaqueredirect" ? resposta : guardada;
  } catch {
    return guardada;
  }
}

// Scripts, fontes e imagens têm o hash no nome: se está guardado, é o arquivo certo.
async function abrirArquivo(pedido) {
  const cache = await caches.open(CACHE);
  const guardado = await cache.match(pedido);
  if (guardado) return guardado;
  const resposta = await fetch(pedido);
  if (resposta.ok) await cache.put(pedido, resposta.clone());
  return resposta;
}

self.addEventListener("fetch", (e) => {
  const { request } = e;
  if (request.method !== "GET" || !request.url.startsWith(inicio())) return;
  if (request.mode === "navigate") { e.respondWith(abrirPagina(request)); return; }
  const caminho = request.url.slice(inicio().length);
  if (caminho.startsWith("_expo/static/") || caminho.startsWith("assets/")) e.respondWith(abrirArquivo(request));
});

self.addEventListener("push", (e) => {
  let d = {};
  try { d = e.data ? e.data.json() : {}; } catch { d = {}; }
  const icone = new URL("icon-192.png", inicio()).href;
  e.waitUntil(self.registration.showNotification(d.title || "ProHealth", {
    body: d.body || "Há um novo aviso no ProHealth.", icon: icone, badge: icone, tag: d.tag, lang: "pt-BR",
  }));
});

self.addEventListener("notificationclick", (e) => {
  e.notification.close();
  e.waitUntil((async () => {
    const abertas = await self.clients.matchAll({ type: "window", includeUncontrolled: true });
    const doApp = abertas.find((c) => c.url.startsWith(inicio()));
    return doApp ? doApp.focus() : self.clients.openWindow(inicio());
  })());
});
