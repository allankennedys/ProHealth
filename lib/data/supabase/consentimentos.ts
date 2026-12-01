import type { SupabaseClient } from "@supabase/supabase-js";
import type { AdminRepositorio, ConsentimentoRepositorio } from "@/lib/data/contratos";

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

export function criarAdminRepositorio(db: SupabaseClient): AdminRepositorio {
  return {
    async listarUsuarios(limite, deslocamento) {
      const { data, error } = await db.rpc("admin_listar_usuarios", { p_limite: limite, p_deslocamento: deslocamento });
      if (error) throw new Error(error.message);
      return (data as any[]) ?? [];
    },

    async definirPerfil(usuarioId, role) {
      const { error } = await db.rpc("admin_definir_role", { p_usuario: usuarioId, p_role: role });
      if (error) throw new Error(error.message);
    },
  };
}
