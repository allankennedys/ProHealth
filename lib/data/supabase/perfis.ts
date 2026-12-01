import type { SupabaseClient } from "@supabase/supabase-js";
import type { PerfilRepositorio } from "@/lib/data/contratos";
import type { Profile } from "@/lib/health";

export function criarPerfilRepositorio(db: SupabaseClient): PerfilRepositorio {
  return {
    async carregar(uid) {
      const { data, error } = await db.from("profiles").select("*").eq("id", uid).single();
      if (error) return null;
      return data as Profile;
    },

    async atualizar(uid, campos) {
      const { error } = await db.from("profiles").update(campos).eq("id", uid);
      if (error) throw new Error(error.message);
    },

    async pacientesDoFamiliar(familiarId) {
      const { data: vinculos } = await db.from("care_links").select("idoso_id").eq("familiar_id", familiarId);
      const ids = (vinculos ?? []).map((l) => l.idoso_id);
      if (ids.length === 0) return [];
      const { data } = await db.from("profiles").select("*").in("id", ids).order("full_name");
      return (data as Profile[]) ?? [];
    },

    async vincularPaciente(codigo) {
      const { data, error } = await db.rpc("vincular_paciente", { p_codigo: codigo });
      if (error) throw new Error(error.message);
      return data as string;
    },

    async definirPerfil(role) {
      const { error } = await db.rpc("definir_perfil", { p_role: role });
      if (error) throw new Error(error.message);
    },

    async salvarTokenPush(uid, token) {
      await db.from("profiles").update({ expo_push_token: token }).eq("id", uid);
    },
  };
}
