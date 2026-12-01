import type { SupabaseClient } from "@supabase/supabase-js";
import type { AutenticacaoServico } from "@/lib/data/contratos";

export function criarAutenticacaoServico(db: SupabaseClient): AutenticacaoServico {
  return {
    async sessaoAtual() {
      const { data } = await db.auth.getSession();
      return data.session;
    },

    aoMudarSessao(ouvinte) {
      const { data } = db.auth.onAuthStateChange((_evento, s) => ouvinte(s));
      return () => data.subscription.unsubscribe();
    },

    async entrar(email, senha) {
      const { error } = await db.auth.signInWithPassword({ email, password: senha });
      return error ? { erro: error.message, codigo: error.code } : {};
    },

    async cadastrar(d) {
      const { data, error } = await db.auth.signUp({
        email: d.email,
        password: d.senha,
        options: {
          data: {
            full_name: d.nome,
            role: d.role,
            terms_accepted: true,
            birth_date: d.nascimento,
            phone: d.telefone,
            emergency_name: d.emergenciaNome ?? null,
            emergency_phone: d.emergenciaTelefone ?? null,
            emergency_email: d.emergenciaEmail ?? null,
          },
        },
      });
      if (error || !data.user) return { erro: error?.message ?? "Erro ao criar usuário." };
      return { precisaConfirmar: !data.session };
    },

    async reenviarConfirmacao(email) {
      const { error } = await db.auth.resend({ type: "signup", email });
      return error ? { erro: error.message } : {};
    },

    async recuperarSenha(email, redirecionar) {
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: redirecionar });
      return error ? { erro: error.message } : {};
    },

    async trocarSenha(novaSenha) {
      const { error } = await db.auth.updateUser({ password: novaSenha });
      return error ? { erro: error.message } : {};
    },

    async sair() {
      await db.auth.signOut();
    },

    async excluirConta() {
      const { error } = await db.rpc("excluir_minha_conta");
      if (error) return { erro: error.message };
      await db.auth.signOut();
      return {};
    },

    async entrarComGoogle(redirecionar, abrir) {
      const { data, error } = await db.auth.signInWithOAuth({
        provider: "google",
        options: { redirectTo: redirecionar, skipBrowserRedirect: true },
      });
      if (error || !data?.url) return { erro: error?.message ?? "Não foi possível iniciar o login com Google." };
      const url = await abrir(data.url);
      if (!url) return { cancelado: true };
      const params = new URLSearchParams(url.split("#")[1] ?? "");
      const access_token = params.get("access_token");
      const refresh_token = params.get("refresh_token");
      if (!access_token || !refresh_token) return { erro: "Resposta de login inválida." };
      const { error: erroSessao } = await db.auth.setSession({ access_token, refresh_token });
      return erroSessao ? { erro: erroSessao.message } : {};
    },
  };
}
