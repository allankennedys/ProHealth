import { atualizarRede, criarFetch, esperaComJitter, lerRede } from "@/lib/rede";

const resposta = (status: number) => ({ status, ok: status < 400 }) as Response;
const sem = { espera: async () => undefined, aleatorio: () => 0.5 };

beforeEach(() => atualizarRede({ online: true, lenta: false, pendentes: 0, doCache: false }));

describe("esperaComJitter", () => {
  it("cresce de forma exponencial e respeita o jitter", () => {
    expect(esperaComJitter(0, 400, () => 1)).toBe(400);
    expect(esperaComJitter(2, 400, () => 1)).toBe(1600);
    expect(esperaComJitter(2, 400, () => 0)).toBe(0);
    expect(esperaComJitter(1, 400, () => 0.5)).toBe(400);
  });
});

describe("criarFetch", () => {
  it("repete GET quando o servidor responde 503", async () => {
    const base = jest.fn().mockResolvedValueOnce(resposta(503)).mockResolvedValueOnce(resposta(200));
    const f = criarFetch(base as unknown as typeof fetch, sem);
    const r = await f("http://x", { method: "GET" });
    expect(r.status).toBe(200);
    expect(base).toHaveBeenCalledTimes(2);
  });

  it("repete GET quando a rede falha e marca offline no fim", async () => {
    const base = jest.fn().mockRejectedValue(new Error("Network request failed"));
    const f = criarFetch(base as unknown as typeof fetch, { ...sem, tentativas: 3 });
    await expect(f("http://x")).rejects.toThrow("Network");
    expect(base).toHaveBeenCalledTimes(3);
    expect(lerRede().online).toBe(false);
  });

  it("nao repete POST", async () => {
    const base = jest.fn().mockRejectedValue(new Error("falhou"));
    const f = criarFetch(base as unknown as typeof fetch, sem);
    await expect(f("http://x", { method: "POST" })).rejects.toThrow();
    expect(base).toHaveBeenCalledTimes(1);
  });

  it("nao repete erro 400", async () => {
    const base = jest.fn().mockResolvedValue(resposta(400));
    const f = criarFetch(base as unknown as typeof fetch, sem);
    const r = await f("http://x");
    expect(r.status).toBe(400);
    expect(base).toHaveBeenCalledTimes(1);
  });

  it("volta a ficar online depois de uma resposta", async () => {
    atualizarRede({ online: false });
    const f = criarFetch(jest.fn().mockResolvedValue(resposta(200)) as unknown as typeof fetch, sem);
    await f("http://x");
    expect(lerRede().online).toBe(true);
  });

  it("aborta a chamada quando passa do tempo limite", async () => {
    const base = jest.fn((_u, init?: RequestInit) => new Promise<Response>((_res, rej) => {
      init?.signal?.addEventListener("abort", () => rej(new Error("abort")));
    }));
    const f = criarFetch(base as unknown as typeof fetch, { ...sem, tempoLimiteMs: 20, tentativas: 1 });
    await expect(f("http://x")).rejects.toThrow("abort");
  });

  it("sinaliza lentidao enquanto espera", async () => {
    let liberar: (r: Response) => void = () => undefined;
    const base = jest.fn(() => new Promise<Response>((res) => { liberar = res; }));
    const f = criarFetch(base as unknown as typeof fetch, { ...sem, limiteLentoMs: 10 });
    const p = f("http://x");
    await new Promise((r) => setTimeout(r, 40));
    expect(lerRede().lenta).toBe(true);
    liberar(resposta(200));
    await p;
    expect(lerRede().lenta).toBe(false);
  });
});
