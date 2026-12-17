import type { SupabaseClient } from "@supabase/supabase-js";
import type { NotificacaoRepositorio } from "@/lib/data/contratos";

export function criarNotificacaoRepositorio(db: SupabaseClient): NotificacaoRepositorio {
  return {
    async salvar(i) {
      const { error } = await db.rpc("salvar_inscricao_push", {
        p_endpoint: i.endpoint, p_p256dh: i.p256dh, p_auth: i.auth, p_user_agent: i.navegador,
      });
      if (error) throw new Error(error.message);
    },

    async remover(endpoint) {
      const { error } = await db.from("push_subscriptions").delete().eq("endpoint", endpoint);
      if (error) throw new Error(error.message);
    },
  };
}
