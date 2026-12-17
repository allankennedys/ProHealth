import type { SupabaseClient } from "@supabase/supabase-js";
import { criarAutenticacaoServico, EMAIL_JA_CADASTRADO, traduzirErroAuth } from "@/lib/data/supabase/autenticacao";

const dados = { email: "maria@exemplo.com.br", senha: "segredo1", nome: "Maria", role: "idoso" as const, nascimento: null, telefone: null };

function comSignUp(resposta: unknown) {
  const db = { auth: { signUp: jest.fn().mockResolvedValue(resposta) } } as unknown as SupabaseClient;
  return criarAutenticacaoServico(db);
}

describe("cadastro com e-mail que já existe", () => {
  it("traduz o erro do Supabase (confirmação de e-mail desligada)", async () => {
    const auth = comSignUp({ data: { user: null, session: null }, error: { code: "user_already_exists", message: "User already registered" } });
    expect(await auth.cadastrar(dados)).toEqual({ erro: EMAIL_JA_CADASTRADO });
  });

  it("detecta o usuário sem identidades (confirmação de e-mail ligada)", async () => {
    const auth = comSignUp({ data: { user: { id: "x", identities: [] }, session: null }, error: null });
    expect(await auth.cadastrar(dados)).toEqual({ erro: EMAIL_JA_CADASTRADO });
  });

  it("cadastro novo continua pedindo confirmação quando não há sessão", async () => {
    const auth = comSignUp({ data: { user: { id: "x", identities: [{ id: "i" }] }, session: null }, error: null });
    expect(await auth.cadastrar(dados)).toEqual({ precisaConfirmar: true });
  });
});

describe("traduzirErroAuth", () => {
  it("traduz pela mensagem quando não vem código", () => {
    expect(traduzirErroAuth({ message: "User already registered" })).toBe(EMAIL_JA_CADASTRADO);
  });
  it("traduz limite de tentativas", () => {
    expect(traduzirErroAuth({ code: "over_email_send_rate_limit", message: "email rate limit exceeded" })).toMatch(/Aguarde alguns minutos/);
  });
  it("mantém a mensagem original quando não conhece o erro", () => {
    expect(traduzirErroAuth({ message: "Outro erro" })).toBe("Outro erro");
  });
});
