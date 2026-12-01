import { useSyncExternalStore } from "react";

export type EstadoRede = {
  online: boolean;
  lenta: boolean;
  pendentes: number;
  doCache: boolean;
};

let estado: EstadoRede = { online: true, lenta: false, pendentes: 0, doCache: false };
const ouvintes = new Set<() => void>();

export function atualizarRede(parcial: Partial<EstadoRede>) {
  const novo = { ...estado, ...parcial };
  if (
    novo.online === estado.online && novo.lenta === estado.lenta &&
    novo.pendentes === estado.pendentes && novo.doCache === estado.doCache
  ) return;
  estado = novo;
  ouvintes.forEach((f) => f());
}

export function lerRede(): EstadoRede {
  return estado;
}

export function useRede(): EstadoRede {
  return useSyncExternalStore(
    (f) => { ouvintes.add(f); return () => { ouvintes.delete(f); }; },
    () => estado,
    () => estado,
  );
}

export type OpcoesFetch = {
  tempoLimiteMs: number;
  tentativas: number;
  baseMs: number;
  limiteLentoMs: number;
  espera: (ms: number) => Promise<void>;
  aleatorio: () => number;
};

const PADRAO: OpcoesFetch = {
  tempoLimiteMs: 15000,
  tentativas: 3,
  baseMs: 400,
  limiteLentoMs: 4000,
  espera: (ms) => new Promise((r) => setTimeout(r, ms)),
  aleatorio: Math.random,
};

export function esperaComJitter(tentativa: number, baseMs: number, aleatorio: () => number): number {
  const teto = baseMs * 2 ** tentativa;
  return Math.floor(aleatorio() * teto);
}

function repetivel(metodo: string, status?: number): boolean {
  if (metodo !== "GET" && metodo !== "HEAD") return false;
  if (status === undefined) return true;
  return status === 429 || status >= 500;
}

export function criarFetch(base: typeof fetch, opcoes: Partial<OpcoesFetch> = {}): typeof fetch {
  const o = { ...PADRAO, ...opcoes };
  return async (entrada, init) => {
    const metodo = (init?.method ?? (typeof entrada === "object" && "method" in entrada ? entrada.method : "GET")).toUpperCase();
    let ultimoErro: unknown;
    for (let i = 0; i < o.tentativas; i++) {
      const controle = new AbortController();
      const abortar = () => controle.abort();
      init?.signal?.addEventListener?.("abort", abortar);
      const prazo = setTimeout(abortar, o.tempoLimiteMs);
      const lento = setTimeout(() => atualizarRede({ lenta: true }), o.limiteLentoMs);
      try {
        const resposta = await base(entrada, { ...init, signal: controle.signal });
        atualizarRede({ online: true, lenta: false });
        if (repetivel(metodo, resposta.status) && i < o.tentativas - 1) {
          await o.espera(esperaComJitter(i, o.baseMs, o.aleatorio));
          continue;
        }
        return resposta;
      } catch (e) {
        ultimoErro = e;
        atualizarRede({ lenta: false });
        if (!repetivel(metodo) || i === o.tentativas - 1) {
          atualizarRede({ online: false });
          throw e;
        }
        await o.espera(esperaComJitter(i, o.baseMs, o.aleatorio));
      } finally {
        clearTimeout(prazo);
        clearTimeout(lento);
        init?.signal?.removeEventListener?.("abort", abortar);
      }
    }
    throw ultimoErro;
  };
}
