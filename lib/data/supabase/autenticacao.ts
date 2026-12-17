import type { SupabaseClient } from "@supabase/supabase-js";
import type { AutenticacaoServico } from "@/lib/data/contratos";

export const EMAIL_JA_CADASTRADO =
  "Este e-mail já está cadastrado. Entre com sua senha ou PIN, ou toque em \"Esqueci minha senha\".";

/** Traduz para o usuário os erros do Supabase Auth. O que não estiver na lista mantém a mensagem original. */
export function traduzirErroAuth(error: { code?: string; message?: string } | null | undefined): string {
  const codigo = error?.code ?? "";
  const msg = error?.message ?? "";
  if (codigo === "user_already_exists" || codigo === "email_exists" || /already (been )?registered|already exists/i.test(msg)) {
    return EMAIL_JA_CADASTRADO;
  }
  if (codigo === "weak_password" || /password should be/i.test(msg)) return "Senha fraca. Use pelo menos 6 caracteres.";
  if (codigo === "same_password") return "A nova senha precisa ser diferente da atual.";
  if (codigo === "email_address_invalid" || /email address .* is invalid/i.test(msg)) return "E-mail inválido. Confira o endereço digitado.";
  if (codigo.startsWith("over_") || /rate limit/i.test(msg)) return "Muitas tentativas seguidas. Aguarde alguns minutos e tente de novo.";
  return msg || "Não foi possível concluir. Tente novamente.";
}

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
      if (error) return { erro: traduzirErroAuth(error) };
      if (!data.user) return { erro: "Erro ao criar usuário." };
      // Com a confirmação de e-mail ligada, o Supabase não devolve erro para e-mail repetido:
      // devolve um usuário sem identidades, para não revelar quem tem conta.
      if (data.user.identities && data.user.identities.length === 0) return { erro: EMAIL_JA_CADASTRADO };
      return { precisaConfirmar: !data.session };
    },

    async reenviarConfirmacao(email) {
      const { error } = await db.auth.resend({ type: "signup", email });
      return error ? { erro: traduzirErroAuth(error) } : {};
    },

    async recuperarSenha(email, redirecionar) {
      const { error } = await db.auth.resetPasswordForEmail(email, { redirectTo: redirecionar });
      return error ? { erro: traduzirErroAuth(error) } : {};
    },

    async trocarSenha(novaSenha) {
      const { error } = await db.auth.updateUser({ password: novaSenha });
      return error ? { erro: traduzirErroAuth(error) } : {};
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
