import { useCallback, useEffect, useState } from "react";
import { useRepos } from "@/lib/di";
import type { GlucoseLog, PressureLog } from "@/lib/health";

export function useMedicoes(pacienteId: string | undefined, dias: number) {
  const { medicoes } = useRepos();
  const [glucose, setGlucose] = useState<GlucoseLog[]>([]);
  const [pressure, setPressure] = useState<PressureLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [doCache, setDoCache] = useState(false);

  const reload = useCallback(async () => {
    if (!pacienteId) {
      setGlucose([]);
      setPressure([]);
      setLoading(false);
      return;
    }
    try {
      const r = await medicoes.listar(pacienteId, dias);
      setGlucose(r.glicemia);
      setPressure(r.pressao);
      setDoCache(r.doCache);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar as medições.");
    } finally {
      setLoading(false);
    }
  }, [pacienteId, dias, medicoes]);

  useEffect(() => {
    setLoading(true);
    reload();
    if (!pacienteId) return;
    return medicoes.assinar(pacienteId, reload);
  }, [pacienteId, reload, medicoes]);

  return { glucose, pressure, loading, erro, doCache, reload };
}
