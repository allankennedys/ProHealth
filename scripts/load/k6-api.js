import http from "k6/http";
import { check, sleep } from "k6";
import { SharedArray } from "k6/data";

const usuarios = new SharedArray("usuarios", () => JSON.parse(open(__ENV.TOKENS_FILE)));
const BASE = __ENV.API_URL;
const ROTULO = __ENV.ROTULO || "execucao";

export const options = {
  stages: [
    { duration: "20s", target: 20 },
    { duration: "30s", target: 100 },
    { duration: "60s", target: 100 },
    { duration: "20s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<800"],
    "http_req_duration{cenario:painel_glicemia}": ["p(95)<800"],
    "http_req_duration{cenario:painel_pressao}": ["p(95)<800"],
    "http_req_duration{cenario:alertas}": ["p(95)<800"],
    "http_req_duration{cenario:historico}": ["p(95)<800"],
    "http_req_duration{cenario:escrita}": ["p(95)<800"],
  },
  summaryTrendStats: ["avg", "min", "med", "p(90)", "p(95)", "p(99)", "max"],
};

function cab(token, extra) {
  return Object.assign({ Authorization: `Bearer ${token}`, "Content-Type": "application/json" }, extra || {});
}

function alvoDe(u) {
  if (u.tipo === "familiar") return u.alvos[Math.floor(Math.random() * u.alvos.length)];
  return u.id;
}

export default function () {
  const u = usuarios[(__VU - 1) % usuarios.length];
  const alvo = alvoDe(u);
  const desde = new Date(Date.now() - 30 * 86400000).toISOString();

  const g = http.get(
    `${BASE}/glucose_logs?select=id,glucose_mgdl,measured_at&user_id=eq.${alvo}&measured_at=gte.${desde}&order=measured_at.desc&limit=100`,
    { headers: cab(u.token), tags: { cenario: "painel_glicemia" } }
  );
  check(g, { "glicemia 200": (r) => r.status === 200 });

  const p = http.get(
    `${BASE}/blood_pressure_logs?select=id,systolic,diastolic,measured_at&user_id=eq.${alvo}&measured_at=gte.${desde}&order=measured_at.desc&limit=100`,
    { headers: cab(u.token), tags: { cenario: "painel_pressao" } }
  );
  check(p, { "pressao 200": (r) => r.status === 200 });

  const a = http.get(
    `${BASE}/alertas?select=id,estado,mensagem,created_at&paciente_id=eq.${alvo}&estado=neq.resolvido&order=created_at.desc&limit=15`,
    { headers: cab(u.token), tags: { cenario: "alertas" } }
  );
  check(a, { "alertas 200": (r) => r.status === 200 });

  const inicio = Math.floor(Math.random() * 5) * 50;
  const h = http.get(
    `${BASE}/blood_pressure_logs?select=*&user_id=eq.${alvo}&order=measured_at.desc`,
    { headers: cab(u.token, { Range: `${inicio}-${inicio + 49}`, "Range-Unit": "items" }), tags: { cenario: "historico" } }
  );
  check(h, { "historico 200/206": (r) => r.status === 200 || r.status === 206 });

  if (u.tipo === "paciente" && Math.random() < 0.4) {
    const w = http.post(
      `${BASE}/glucose_logs`,
      JSON.stringify({ user_id: u.id, glucose_mgdl: 90 + Math.floor(Math.random() * 90) }),
      { headers: cab(u.token, { Prefer: "return=minimal" }), tags: { cenario: "escrita" } }
    );
    check(w, { "escrita 201": (r) => r.status === 201 });
  }

  sleep(1);
}

const CENARIOS = ["painel_glicemia", "painel_pressao", "alertas", "historico", "escrita"];

function linha(nome, m) {
  if (!m) return null;
  const v = m.values;
  return {
    cenario: nome,
    requisicoes: undefined,
    p50_ms: v.med,
    p90_ms: v["p(90)"],
    p95_ms: v["p(95)"],
    p99_ms: v["p(99)"],
    max_ms: v.max,
  };
}

export function handleSummary(data) {
  const d = data.metrics.http_req_duration.values;
  const geral = {
    rotulo: ROTULO,
    requisicoes: data.metrics.http_reqs.values.count,
    vazao_req_s: data.metrics.http_reqs.values.rate,
    taxa_erro: data.metrics.http_req_failed.values.rate,
    p50_ms: d.med,
    p90_ms: d["p(90)"],
    p95_ms: d["p(95)"],
    p99_ms: d["p(99)"],
    max_ms: d.max,
    por_cenario: CENARIOS.map((c) => linha(c, data.metrics[`http_req_duration{cenario:${c}}`])).filter(Boolean),
  };
  const f = (x) => (x === undefined ? "-" : x.toFixed(1));
  let texto = `\n[${ROTULO}] requisicoes=${geral.requisicoes} vazao=${geral.vazao_req_s.toFixed(1)}/s erro=${(geral.taxa_erro * 100).toFixed(3)}%\n`;
  texto += `geral p50=${f(geral.p50_ms)} p90=${f(geral.p90_ms)} p95=${f(geral.p95_ms)} p99=${f(geral.p99_ms)} ms\n`;
  for (const c of geral.por_cenario) {
    texto += `${c.cenario.padEnd(16)} p50=${f(c.p50_ms)} p90=${f(c.p90_ms)} p95=${f(c.p95_ms)} p99=${f(c.p99_ms)} ms\n`;
  }
  return { "/saida/resumo.json": JSON.stringify(geral, null, 2), stdout: texto };
}
