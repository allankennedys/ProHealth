import { fireEvent, render, screen, waitFor } from "@testing-library/react-native";
import { Platform } from "react-native";
import NotificacoesWeb from "@/components/NotificacoesWeb";
import { RepositoriosProvider } from "@/lib/di";
import { textoNotificacao } from "@/lib/domain/alerta";
import { chaveEmBytes, cancelarPush, inscreverPush, inscricaoAtual, pushDisponivel } from "@/lib/push";
import { criarNotificacaoRepositorio } from "@/lib/data/supabase/notificacoes";
import { estadoNotificacaoWeb } from "@/lib/reminders";
import { criarRepositoriosFalsos } from "./fakes";

jest.mock("@/lib/reminders", () => ({
  estadoNotificacaoWeb: jest.fn(() => "pedir"),
  ativarNotificacoesWeb: jest.fn(async () => "ativa"),
  showWebNotification: jest.fn(),
}));
jest.mock("@/lib/push", () => ({
  ...jest.requireActual("@/lib/push"),
  pushDisponivel: jest.fn(() => true),
  inscricaoAtual: jest.fn(async () => null),
  inscreverPush: jest.fn(),
  cancelarPush: jest.fn(async () => null),
}));

const inscricao = { endpoint: "https://push.exemplo/1", p256dh: "c", auth: "s", navegador: "Chrome" };
const soOriginal = Platform.OS;

function abrir(perfil: "idoso" | "familiar", salvar = jest.fn(async () => undefined), remover = jest.fn(async () => undefined)) {
  render(
    <RepositoriosProvider valor={criarRepositoriosFalsos({ notificacoes: { salvar, remover } })}>
      <NotificacoesWeb perfil={perfil} />
    </RepositoriosProvider>,
  );
  return { salvar, remover };
}

beforeEach(() => {
  Platform.OS = "web";
  jest.mocked(estadoNotificacaoWeb).mockReturnValue("pedir");
  jest.mocked(pushDisponivel).mockReturnValue(true);
  jest.mocked(inscricaoAtual).mockResolvedValue(null);
  jest.mocked(inscreverPush).mockReset().mockResolvedValue(inscricao);
  jest.mocked(cancelarPush).mockClear();
});
afterAll(() => { Platform.OS = soOriginal; });

describe("notificações do navegador", () => {
  it("familiar ativa: inscreve o navegador e salva no servidor", async () => {
    const { salvar } = abrir("familiar");
    fireEvent.press(screen.getByText("Ativar notificações"));
    await waitFor(() => expect(salvar).toHaveBeenCalledWith(inscricao));
    expect(await screen.findByText(/mesmo com o ProHealth fechado/)).toBeTruthy();
  });

  it("se o servidor recusar, desfaz a inscrição e não promete aviso com o app fechado", async () => {
    abrir("familiar", jest.fn(async () => { throw new Error("falhou"); }));
    fireEvent.press(screen.getByText("Ativar notificações"));
    expect(await screen.findByText(/Não foi possível ativar/)).toBeTruthy();
    expect(cancelarPush).toHaveBeenCalled();
    expect(screen.queryByText(/mesmo com o ProHealth fechado/)).toBeNull();
  });

  it("familiar desativa: apaga no servidor e no navegador", async () => {
    jest.mocked(estadoNotificacaoWeb).mockReturnValue("ativa");
    jest.mocked(inscricaoAtual).mockResolvedValue(inscricao);
    const { remover } = abrir("familiar");
    fireEvent.press(await screen.findByText("Desativar neste aparelho"));
    await waitFor(() => expect(cancelarPush).toHaveBeenCalled());
    expect(remover).toHaveBeenCalledWith(inscricao.endpoint);
  });

  it("idoso ativa só os lembretes locais, sem inscrição no servidor", async () => {
    const { salvar } = abrir("idoso");
    fireEvent.press(screen.getByText("Ativar notificações"));
    expect(await screen.findByText(/lembretes tocam enquanto/)).toBeTruthy();
    expect(salvar).not.toHaveBeenCalled();
  });

  it("o texto não expõe valores clínicos e separa atraso de valor fora da meta", () => {
    expect(textoNotificacao("medicao_atrasada")).toMatch(/atrasada/);
    expect(textoNotificacao("glicemia_alta")).toMatch(/fora da meta/);
    expect(textoNotificacao("pressao_baixa")).not.toMatch(/\d/);
  });

  it("converte a chave VAPID de base64url para bytes", () => {
    expect(Array.from(chaveEmBytes("-_8B"))).toEqual([251, 255, 1]);
    expect(Array.from(chaveEmBytes("AQ"))).toEqual([1]);
  });
});

describe("repositório de notificações", () => {
  it("salva pela função do banco e repassa o erro", async () => {
    const rpc = jest.fn(async () => ({ error: null as null | { message: string } }));
    const repo = criarNotificacaoRepositorio({ rpc } as any);
    await repo.salvar(inscricao);
    expect(rpc).toHaveBeenCalledWith("salvar_inscricao_push", {
      p_endpoint: inscricao.endpoint, p_p256dh: "c", p_auth: "s", p_user_agent: "Chrome",
    });
    rpc.mockResolvedValue({ error: { message: "negado" } });
    await expect(repo.salvar(inscricao)).rejects.toThrow("negado");
  });

  it("remove pelo endpoint", async () => {
    const eq = jest.fn(async () => ({ error: null }));
    await criarNotificacaoRepositorio({ from: () => ({ delete: () => ({ eq }) }) } as any).remover("https://x");
    expect(eq).toHaveBeenCalledWith("endpoint", "https://x");
  });
});
