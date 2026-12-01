import { criarMedicaoRepositorio } from "@/lib/data/supabase/medicoes";
import { atualizarRede, lerRede } from "@/lib/rede";
import { lerFila, trocarArmazem } from "@/lib/armazenamento";

function memoria() {
  const dados = new Map<string, string>();
  return {
    getItem: async (k: string) => dados.get(k) ?? null,
    setItem: async (k: string, v: string) => { dados.set(k, v); },
    removeItem: async (k: string) => { dados.delete(k); },
  };
}

const rastrear = <T,>(_n: string, _o: string, f: () => Promise<T>) => f();

function consulta(resultado: { data?: unknown; error?: { message: string } | null }) {
  const c: any = {
    select: () => c, eq: () => c, gte: () => c, order: () => c, range: () => c,
    limit: () => Promise.resolve({ data: resultado.data ?? [], error: resultado.error ?? null }),
    insert: () => Promise.resolve({ error: resultado.error ?? null }),
  };
  return c;
}

function banco(tabelas: Record<string, ReturnType<typeof consulta> | (() => ReturnType<typeof consulta>)>) {
  return { from: (t: string) => (typeof tabelas[t] === "function" ? (tabelas[t] as () => unknown)() : tabelas[t]), channel: jest.fn(), removeChannel: jest.fn() } as any;
}

beforeEach(() => {
  trocarArmazem(memoria());
  atualizarRede({ online: true, lenta: false, pendentes: 0, doCache: false });
});

describe("repositorio de medicoes", () => {
  it("registra direto quando ha conexao", async () => {
    const repo = criarMedicaoRepositorio(banco({ glucose_logs: consulta({}) }), rastrear);
    expect(await repo.registrarGlicemia("u1", 110, "jejum")).toEqual({ pendente: false });
    expect(await lerFila()).toHaveLength(0);
  });

  it("guarda na fila quando a rede falha", async () => {
    const repo = criarMedicaoRepositorio(banco({ glucose_logs: consulta({ error: { message: "TypeError: Network request failed" } }) }), rastrear);
    expect(await repo.registrarGlicemia("u1", 110, "jejum")).toEqual({ pendente: true });
    expect(await lerFila()).toHaveLength(1);
    expect(lerRede().pendentes).toBe(1);
  });

  it("propaga erro de validacao do servidor sem enfileirar", async () => {
    const repo = criarMedicaoRepositorio(banco({ glucose_logs: consulta({ error: { message: "violates check constraint" } }) }), rastrear);
    await expect(repo.registrarGlicemia("u1", 5, "jejum")).rejects.toThrow("check constraint");
    expect(await lerFila()).toHaveLength(0);
  });

  it("envia a fila ao reconectar", async () => {
    const falha = banco({ blood_pressure_logs: consulta({ error: { message: "Failed to fetch" } }) });
    await criarMedicaoRepositorio(falha, rastrear).registrarPressao("u1", 120, 80);
    expect(await lerFila()).toHaveLength(1);

    const ok = criarMedicaoRepositorio(banco({ blood_pressure_logs: consulta({}) }), rastrear);
    expect(await ok.sincronizarPendentes()).toBe(1);
    expect(await lerFila()).toHaveLength(0);
    expect(lerRede().pendentes).toBe(0);
  });

  it("mantem na fila o que continua sem rede", async () => {
    const falha = criarMedicaoRepositorio(banco({ glucose_logs: consulta({ error: { message: "Failed to fetch" } }) }), rastrear);
    await falha.registrarGlicemia("u1", 100, "jejum");
    expect(await falha.sincronizarPendentes()).toBe(0);
    expect(await falha.contarPendentes()).toBe(1);
  });

  it("lista do servidor e depois do cache quando offline", async () => {
    const linha = { id: 1, glucose_mgdl: 100, context: "jejum", measured_at: "2026-01-01T00:00:00Z" };
    const online = criarMedicaoRepositorio(banco({ glucose_logs: consulta({ data: [linha] }), blood_pressure_logs: consulta({ data: [] }) }), rastrear);
    const primeira = await online.listar("u1", 7);
    expect(primeira.doCache).toBe(false);
    expect(primeira.glicemia).toHaveLength(1);

    const offline = criarMedicaoRepositorio(banco({
      glucose_logs: consulta({ error: { message: "Failed to fetch" } }),
      blood_pressure_logs: consulta({ error: { message: "Failed to fetch" } }),
    }), rastrear);
    const segunda = await offline.listar("u1", 7);
    expect(segunda.doCache).toBe(true);
    expect(segunda.glicemia).toHaveLength(1);
    expect(lerRede().doCache).toBe(true);
  });

  it("falha quando nao ha servidor nem cache", async () => {
    const repo = criarMedicaoRepositorio(banco({
      glucose_logs: consulta({ error: { message: "Failed to fetch" } }),
      blood_pressure_logs: consulta({ error: { message: "Failed to fetch" } }),
    }), rastrear);
    await expect(repo.listar("u9", 7)).rejects.toThrow();
  });
});
