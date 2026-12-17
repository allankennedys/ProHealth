// Edge Function: process-alerts
// Rodar a cada ~5 min (pg_cron / Scheduled Function). Faz duas coisas:
//  1. Detecta medições atrasadas (horários em profiles.horarios_glicemia / horarios_pressao)
//     e cria alertas do tipo `medicao_atrasada`.
//  2. Envia por Web Push (VAPID) os alertas recentes ainda não enviados aos familiares vinculados.
//
// Segredos: VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY e VAPID_SUBJECT (endereço https do site ou mailto:).
// Deploy:  supabase functions deploy process-alerts
// Agenda:  veja supabase/README.md
import { createClient } from "npm:@supabase/supabase-js@2";
import webpush from "npm:web-push@3.6.7";

const TZ = "America/Sao_Paulo";
const TOLERANCIA_MIN = 60; // alerta se passou 60 min do horário sem medição
const JANELA_ENVIO_MIN = 120; // depois disso o aviso perde a utilidade; o alerta continua no painel

const supabase = createClient(
  Deno.env.get("SUPABASE_URL")!,
  Deno.env.get("SUPABASE_SERVICE_ROLE_KEY")!,
);

function agoraLocal() {
  const parts = new Intl.DateTimeFormat("en-CA", {
    timeZone: TZ, year: "numeric", month: "2-digit", day: "2-digit",
    hour: "2-digit", minute: "2-digit", hour12: false,
  }).formatToParts(new Date());
  const get = (t: string) => parts.find((p) => p.type === t)!.value;
  const hh = get("hour") === "24" ? "00" : get("hour");
  return { data: `${get("year")}-${get("month")}-${get("day")}`, minutos: Number(hh) * 60 + Number(get("minute")) };
}

// instante UTC de "data HH:MM" no fuso de São Paulo (UTC-3, sem horário de verão desde 2019)
function instanteUTC(data: string, hhmm: string) {
  return new Date(`${data}T${hhmm}:00-03:00`);
}

async function detectarAtrasos() {
  const { data: agora, minutos } = agoraLocal();
  const { data: pacientes } = await supabase
    .from("profiles")
    .select("id, full_name, horarios_glicemia, horarios_pressao")
    .eq("role", "idoso");

  for (const p of pacientes ?? []) {
    const tipos = [
      { nome: "glicemia", horarios: p.horarios_glicemia ?? [], tabela: "glucose_logs", legenda: "a glicemia" },
      { nome: "pressao", horarios: p.horarios_pressao ?? [], tabela: "blood_pressure_logs", legenda: "a pressão" },
    ];
    for (const t of tipos) {
      for (const hhmm of t.horarios as string[]) {
        const [h, m] = hhmm.split(":").map(Number);
        if (minutos < h * 60 + m + TOLERANCIA_MIN) continue; // ainda dentro da tolerância

        // alguma medição desde 1h antes do horário programado?
        const desde = new Date(instanteUTC(agora, hhmm).getTime() - 60 * 60_000).toISOString();
        const { count } = await supabase
          .from(t.tabela)
          .select("id", { count: "exact", head: true })
          .eq("user_id", p.id)
          .gte("measured_at", desde);
        if ((count ?? 0) > 0) continue;

        await supabase.from("alertas").upsert(
          {
            paciente_id: p.id,
            tipo: "medicao_atrasada",
            mensagem: `Alerta: ${p.full_name ?? "O paciente"} não registrou ${t.legenda} das ${hhmm}`,
            chave: `medicao_atrasada:${t.nome}:${agora}:${hhmm}:${p.id}`,
          },
          { onConflict: "chave", ignoreDuplicates: true },
        );
      }
    }
  }
}

type Inscricao = { id: string; user_id: string; endpoint: string; p256dh: string; auth: string; created_at: string };

// Mesmo texto de textoNotificacao em lib/domain/alerta.ts. Aparece na tela bloqueada: sem nome e sem valores.
function textoNotificacao(tipo: string) {
  return tipo === "medicao_atrasada"
    ? "Uma medição está atrasada. Toque para ver no painel."
    : "Uma medição ficou fora da meta definida. Toque para ver no painel.";
}

/** Entrega ao serviço de push do navegador. true = aceito para entrega, o que não garante recebimento nem leitura. */
async function enviarWebPush(i: Inscricao, conteudo: string): Promise<boolean> {
  try {
    const r = webpush.generateRequestDetails(
      { endpoint: i.endpoint, keys: { p256dh: i.p256dh, auth: i.auth } }, conteudo,
      { TTL: JANELA_ENVIO_MIN * 60, urgency: "high" },
    );
    const resposta = await fetch(r.endpoint, {
      method: r.method, headers: r.headers as Record<string, string>, body: r.body, signal: AbortSignal.timeout(10_000),
    });
    await resposta.body?.cancel();
    if (resposta.ok) return true;
    // 404 e 410: a pessoa desinstalou o app ou retirou a permissão
    if (resposta.status === 404 || resposta.status === 410) {
      await supabase.from("push_subscriptions").delete().eq("id", i.id);
    } else {
      console.error("web push recusado:", resposta.status);
    }
  } catch (e) {
    console.error("web push falhou:", e instanceof Error ? e.message : e);
  }
  return false;
}

async function enviarPushes() {
  const publica = Deno.env.get("VAPID_PUBLIC_KEY");
  const privada = Deno.env.get("VAPID_PRIVATE_KEY");
  if (!publica || !privada) return console.error("VAPID não configurado: nenhum aviso enviado");
  webpush.setVapidDetails(Deno.env.get("VAPID_SUBJECT") ?? "https://allankennedys.github.io/ProHealth/", publica, privada);

  const desde = new Date(Date.now() - JANELA_ENVIO_MIN * 60_000).toISOString();
  const { data: alertas } = await supabase
    .from("alertas").select("id, paciente_id, tipo, created_at")
    .eq("enviado_push", false).eq("estado", "pendente").gte("created_at", desde)
    .order("created_at").limit(200);

  for (const a of alertas ?? []) {
    const { data: links } = await supabase
      .from("care_links").select("familiar_id").eq("idoso_id", a.paciente_id);
    const ids = (links ?? []).map((l) => l.familiar_id);
    if (!ids.length) continue;
    const { data: inscricoes } = await supabase
      .from("push_subscriptions").select("id, user_id, endpoint, p256dh, auth, created_at")
      .in("user_id", ids).lte("created_at", a.created_at);

    const conteudo = JSON.stringify({ title: "ProHealth", body: textoNotificacao(a.tipo), tag: `alerta-${a.id}` });
    const aceitos = await Promise.all(((inscricoes ?? []) as Inscricao[]).map((i) => enviarWebPush(i, conteudo)));
    // enviado_push só fica verdadeiro se algum serviço de push aceitou. Sem isso, tenta de novo na próxima rodada.
    if (aceitos.some(Boolean)) await supabase.from("alertas").update({ enviado_push: true }).eq("id", a.id);
  }
}

Deno.serve(async () => {
  await detectarAtrasos();
  await enviarPushes();
  return new Response("ok");
});
