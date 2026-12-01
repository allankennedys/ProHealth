import { useCallback, useEffect, useState } from "react";
import { useRepos } from "@/lib/di";
import { contarPendentes, validarTransicao, type Alerta, type EstadoAlerta } from "@/lib/domain/alerta";

export function useAlertas(pacienteId: string | undefined) {
  const { alertas: repo } = useRepos();
  const [alertas, setAlertas] = useState<Alerta[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);

  const carregar = useCallback(async () => {
    if (!pacienteId) {
      setAlertas([]);
      setLoading(false);
      return;
    }
    try {
      const r = await repo.listar(pacienteId);
      setAlertas(r.alertas);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os alertas.");
    } finally {
      setLoading(false);
    }
  }, [pacienteId, repo]);

  useEffect(() => {
    setLoading(true);
    carregar();
    if (!pacienteId) return;
    return repo.assinar(pacienteId, carregar);
  }, [pacienteId, carregar, repo]);

  const mudarEstado = useCallback(async (alerta: Alerta, estado: EstadoAlerta): Promise<string | null> => {
    const motivo = validarTransicao(alerta.estado, estado);
    if (motivo) return motivo;
    try {
      await repo.mudarEstado(alerta.id, estado);
      await carregar();
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Não foi possível atualizar o alerta.";
    }
  }, [repo, carregar]);

  const marcarVistos = useCallback(async (): Promise<string | null> => {
    if (!pacienteId) return null;
    try {
      await repo.marcarVistos(pacienteId);
      await carregar();
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Não foi possível atualizar os alertas.";
    }
  }, [pacienteId, repo, carregar]);

  return { alertas, pendentes: contarPendentes(alertas), loading, erro, carregar, mudarEstado, marcarVistos };
}
