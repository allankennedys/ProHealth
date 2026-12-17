import type { SupabaseClient } from "@supabase/supabase-js";
import type { ConsentimentoRepositorio } from "@/lib/data/contratos";

export function criarConsentimentoRepositorio(db: SupabaseClient): ConsentimentoRepositorio {
  return {
    async registrar(tipo, aceito) {
      const { data, error } = await db.rpc("registrar_consentimento", { p_tipo: tipo, p_aceito: aceito });
      if (error) throw new Error(error.message);
      return data as string;
    },

    async vigente(tipo) {
      const { data } = await db.from("consentimentos").select("aceito, registrado_em")
        .eq("tipo", tipo).order("registrado_em", { ascending: false }).limit(1);
      const ultimo = data?.[0];
      return { aceito: ultimo?.aceito ?? false, registradoEm: ultimo?.registrado_em ?? null };
    },

    async registrarEvento(nome) {
      await db.rpc("registrar_evento", { p_nome: nome });
    },
  };
}
