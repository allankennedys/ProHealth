import { act, renderHook, waitFor } from "@testing-library/react-native";
import React from "react";
import { RepositoriosProvider } from "@/lib/di";
import type { Alerta } from "@/lib/domain/alerta";
import { useAlertas } from "@/lib/viewmodels/alertas";
import { useMedicamentos } from "@/lib/viewmodels/medicamentos";
import { useMedicoes } from "@/lib/viewmodels/medicoes";
import { criarRepositoriosFalsos } from "./fakes";

const alerta = (estado: Alerta["estado"], id = estado): Alerta => ({ id, tipo: "glicemia_alta", mensagem: "m", lido: estado !== "pendente", estado, created_at: "2026-01-01T00:00:00Z" });

function envolver(repos: ReturnType<typeof criarRepositoriosFalsos>) {
  return ({ children }: { children: React.ReactNode }) => <RepositoriosProvider valor={repos}>{children}</RepositoriosProvider>;
}

describe("useAlertas", () => {
  it("carrega e conta pendentes", async () => {
    const repos = criarRepositoriosFalsos({
      alertas: { ...criarRepositoriosFalsos().alertas, listar: async () => ({ alertas: [alerta("pendente"), alerta("visto")], doCache: false }) },
    });
    const { result } = renderHook(() => useAlertas("p1"), { wrapper: envolver(repos) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.pendentes).toBe(1);
  });

  it("bloqueia transicao invalida sem chamar o servidor", async () => {
    const mudarEstado = jest.fn();
    const repos = criarRepositoriosFalsos({
      alertas: { ...criarRepositoriosFalsos().alertas, listar: async () => ({ alertas: [alerta("resolvido")], doCache: false }), mudarEstado },
    });
    const { result } = renderHook(() => useAlertas("p1"), { wrapper: envolver(repos) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    let motivo: string | null = null;
    await act(async () => { motivo = await result.current.mudarEstado(result.current.alertas[0], "visto"); });
    expect(motivo).toMatch(/não pode ser reaberto/);
    expect(mudarEstado).not.toHaveBeenCalled();
  });

  it("chama o servidor na transicao valida", async () => {
    const mudarEstado = jest.fn(async () => undefined);
    const repos = criarRepositoriosFalsos({
      alertas: { ...criarRepositoriosFalsos().alertas, listar: async () => ({ alertas: [alerta("pendente")], doCache: false }), mudarEstado },
    });
    const { result } = renderHook(() => useAlertas("p1"), { wrapper: envolver(repos) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.mudarEstado(result.current.alertas[0], "visto"); });
    expect(mudarEstado).toHaveBeenCalledWith("pendente", "visto");
  });

  it("expõe o erro de carga", async () => {
    const repos = criarRepositoriosFalsos({
      alertas: { ...criarRepositoriosFalsos().alertas, listar: async () => { throw new Error("falhou"); } },
    });
    const { result } = renderHook(() => useAlertas("p1"), { wrapper: envolver(repos) });
    await waitFor(() => expect(result.current.erro).toBe("falhou"));
  });
});

describe("useMedicoes", () => {
  it("carrega e assina atualizacoes", async () => {
    const cancelar = jest.fn();
    const assinar = jest.fn(() => cancelar);
    const repos = criarRepositoriosFalsos({
      medicoes: { ...criarRepositoriosFalsos().medicoes, assinar, listar: async () => ({ glicemia: [{ id: "1", glucose_mgdl: 100, context: "jejum" as const, measured_at: "2026-01-01T00:00:00Z" }], pressao: [], doCache: true }) },
    });
    const { result, unmount } = renderHook(() => useMedicoes("p1", 7), { wrapper: envolver(repos) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.glucose).toHaveLength(1);
    expect(result.current.doCache).toBe(true);
    expect(assinar).toHaveBeenCalled();
    unmount();
    expect(cancelar).toHaveBeenCalled();
  });

  it("limpa os dados sem paciente", async () => {
    const { result } = renderHook(() => useMedicoes(undefined, 7), { wrapper: envolver(criarRepositoriosFalsos()) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    expect(result.current.glucose).toEqual([]);
  });
});

describe("useMedicamentos", () => {
  it("recarrega depois de criar e devolve o erro do servidor", async () => {
    const listar = jest.fn(async () => ({ itens: [], doCache: false }));
    const criar = jest.fn().mockResolvedValueOnce(undefined).mockRejectedValueOnce(new Error("sem permissão"));
    const repos = criarRepositoriosFalsos({ medicamentos: { ...criarRepositoriosFalsos().medicamentos, listar, criar } });
    const { result } = renderHook(() => useMedicamentos("p1"), { wrapper: envolver(repos) });
    await waitFor(() => expect(result.current.loading).toBe(false));
    const antes = listar.mock.calls.length;
    let erro: string | null = "x";
    await act(async () => { erro = await result.current.criar("Losartana", null, "08:00"); });
    expect(erro).toBeNull();
    expect(listar.mock.calls.length).toBeGreaterThan(antes);
    await act(async () => { erro = await result.current.criar("Losartana", null, "08:00"); });
    expect(erro).toBe("sem permissão");
  });
});
