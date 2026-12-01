// Teste de carga de leitura (painel do familiar). Rode contra um projeto de TESTE.
import http from "k6/http";
import { check, sleep } from "k6";

export const options = {
  stages: [
    { duration: "30s", target: 20 },
    { duration: "1m", target: 100 }, // pico
    { duration: "30s", target: 0 },
  ],
  thresholds: {
    http_req_failed: ["rate<0.01"],
    http_req_duration: ["p(95)<800"],
  },
};

const URL = __ENV.SUPABASE_URL;
const KEY = __ENV.SUPABASE_ANON_KEY;

export function setup() {
  const r = http.post(
    `${URL}/auth/v1/token?grant_type=password`,
    JSON.stringify({ email: __ENV.TEST_EMAIL, password: __ENV.TEST_PASSWORD }),
    { headers: { apikey: KEY, "Content-Type": "application/json" } }
  );
  check(r, { "login ok": (x) => x.status === 200 });
  return { token: r.json("access_token") };
}

export default function (data) {
  const since = new Date(Date.now() - 30 * 86400_000).toISOString();
  const h = { apikey: KEY, Authorization: `Bearer ${data.token}` };
  const g = http.get(
    `${URL}/rest/v1/glucose_logs?select=id,glucose_mgdl,measured_at&measured_at=gte.${since}&order=measured_at.desc&limit=100`,
    { headers: h }
  );
  check(g, { "glicemia 200": (x) => x.status === 200 });
  // alertas abertos (índice parcial) e página de histórico (range)
  const a = http.get(`${URL}/rest/v1/alertas?select=id,estado,mensagem,created_at&estado=neq.resolvido&order=created_at.desc&limit=15`, { headers: h });
  check(a, { "alertas 200": (x) => x.status === 200 });
  const pg = http.get(`${URL}/rest/v1/blood_pressure_logs?select=*&order=measured_at.desc`, { headers: { ...h, Range: "0-49", "Range-Unit": "items" } });
  check(pg, { "pagina 200/206": (x) => x.status === 200 || x.status === 206 });
  sleep(1);
}
