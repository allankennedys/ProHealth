import type { SupabaseClient } from "@supabase/supabase-js";
import type { MedicaoRepositorio, ResultadoMedicoes } from "@/lib/data/contratos";
import type { GlucoseLog, PressureLog } from "@/lib/health";
import { chaveCache, enfileirar, gravarFila, gravarJson, lerFila, lerJson, type MedicaoPendente } from "@/lib/armazenamento";
import { atualizarRede } from "@/lib/rede";

const LIMITE = 500;

function novoId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 10)}`;
}

function eErroDeRede(erro: { message?: string } | null): boolean {
  if (!erro) return false;
  return /network|fetch|failed|abort|timeout/i.test(erro.message ?? "");
}

export function criarMedicaoRepositorio(db: SupabaseClient, rastrear: <T>(n: string, op: string, f: () => Promise<T>) => Promise<T>): MedicaoRepositorio {
  async function enviar(item: MedicaoPendente) {
    if (item.tipo === "glicemia") {
      return db.from("glucose_logs").insert([{ user_id: item.userId, glucose_mgdl: item.valor, context: item.contexto, measured_at: item.medidoEm }]);
    }
    return db.from("blood_pressure_logs").insert([{ user_id: item.userId, systolic: item.sis, diastolic: item.dia, measured_at: item.medidoEm }]);
  }

  async function registrar(item: MedicaoPendente) {
    const { error } = await rastrear("registrar_medicao", "db.insert", async () => enviar(item));
    if (!error) return { pendente: false };
    if (!eErroDeRede(error)) throw new Error(error.message);
    const total = await enfileirar(item);
    atualizarRede({ pendentes: total });
    return { pendente: true };
  }

  return {
    async listar(pacienteId, dias) {
      const chave = chaveCache("medicoes", pacienteId, dias);
      const desde = new Date(Date.now() - dias * 86400_000).toISOString();
      try {
        const [g, p] = await rastrear("carregar_medicoes", "db.query", () => Promise.all([
          db.from("glucose_logs").select("id, glucose_mgdl, context, measured_at")
            .eq("user_id", pacienteId).gte("measured_at", desde).order("measured_at", { ascending: false }).limit(LIMITE),
          db.from("blood_pressure_logs").select("id, systolic, diastolic, measured_at")
            .eq("user_id", pacienteId).gte("measured_at", desde).order("measured_at", { ascending: false }).limit(LIMITE),
        ]));
        if (g.error) throw new Error(g.error.message);
        if (p.error) throw new Error(p.error.message);
        const resultado: ResultadoMedicoes = { glicemia: (g.data as GlucoseLog[]) ?? [], pressao: (p.data as PressureLog[]) ?? [], doCache: false };
        await gravarJson(chave, resultado);
        atualizarRede({ doCache: false });
        return resultado;
      } catch (e) {
        const guardado = await lerJson<ResultadoMedicoes | null>(chave, null);
        if (!guardado) throw e;
        atualizarRede({ doCache: true });
        return { ...guardado, doCache: true };
      }
    },

    async pagina(tabela, pacienteId, pagina, tamanho = 50) {
      const de = pagina * tamanho;
      const { data, error } = await db.from(tabela).select("*").eq("user_id", pacienteId)
        .order("measured_at", { ascending: false }).range(de, de + tamanho - 1);
      if (error) throw new Error(error.message);
      return data ?? [];
    },

    registrarGlicemia(userId, valor, contexto) {
      return registrar({ id: novoId(), tipo: "glicemia", userId, valor, contexto, medidoEm: new Date().toISOString() });
    },

    registrarPressao(userId, sis, dia) {
      return registrar({ id: novoId(), tipo: "pressao", userId, sis, dia, medidoEm: new Date().toISOString() });
    },

    async sincronizarPendentes() {
      const fila = await lerFila();
      if (fila.length === 0) {
        atualizarRede({ pendentes: 0 });
        return 0;
      }
      const restantes: MedicaoPendente[] = [];
      let enviados = 0;
      for (const item of fila) {
        const { error } = await enviar(item);
        if (!error) { enviados++; continue; }
        if (eErroDeRede(error)) restantes.push(item);
      }
      await gravarFila(restantes);
      atualizarRede({ pendentes: restantes.length });
      return enviados;
    },

    async contarPendentes() {
      const total = (await lerFila()).length;
      atualizarRede({ pendentes: total });
      return total;
    },

    assinar(pacienteId, aoMudar) {
      const canal = db.channel(`logs:${pacienteId}:${Math.random().toString(36).slice(2, 8)}`)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "glucose_logs", filter: `user_id=eq.${pacienteId}` }, aoMudar)
        .on("postgres_changes", { event: "INSERT", schema: "public", table: "blood_pressure_logs", filter: `user_id=eq.${pacienteId}` }, aoMudar)
        .subscribe();
      return () => { db.removeChannel(canal); };
    },
  };
}
