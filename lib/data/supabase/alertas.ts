import type { SupabaseClient } from "@supabase/supabase-js";
import type { AlertaRepositorio } from "@/lib/data/contratos";
import type { Alerta } from "@/lib/domain/alerta";
import { chaveCache, gravarJson, lerJson } from "@/lib/armazenamento";
import { atualizarRede } from "@/lib/rede";

export function criarAlertaRepositorio(db: SupabaseClient): AlertaRepositorio {
  return {
    async listar(pacienteId) {
      const chave = chaveCache("alertas", pacienteId);
      try {
        const { data, error } = await db.from("alertas").select("id, tipo, mensagem, lido, estado, created_at")
          .eq("paciente_id", pacienteId).order("created_at", { ascending: false }).limit(15);
        if (error) throw new Error(error.message);
        const alertas = (data as Alerta[]) ?? [];
        await gravarJson(chave, alertas);
        return { alertas, doCache: false };
      } catch (e) {
        const guardado = await lerJson<Alerta[] | null>(chave, null);
        if (!guardado) throw e;
        atualizarRede({ doCache: true });
        return { alertas: guardado, doCache: true };
      }
    },

    async mudarEstado(id, estado) {
      const { error } = await db.from("alertas").update({ estado }).eq("id", id);
      if (error) throw new Error(error.message);
    },

    async marcarVistos(pacienteId) {
      const { data, error } = await db.rpc("alertas_marcar_vistos", { p_paciente: pacienteId });
      if (error) throw new Error(error.message);
      return (data as number) ?? 0;
    },

    assinar(pacienteId, aoMudar) {
      const canal = db.channel(`alertas:${pacienteId}:${Math.random().toString(36).slice(2, 8)}`)
        .on("postgres_changes", { event: "*", schema: "public", table: "alertas", filter: `paciente_id=eq.${pacienteId}` }, aoMudar)
        .subscribe();
      return () => { db.removeChannel(canal); };
    },
  };
}
