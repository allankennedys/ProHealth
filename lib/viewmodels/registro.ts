import { useCallback, useState } from "react";
import { useRepos } from "@/lib/di";
import { track } from "@/lib/analytics";

export function useRegistroMedicao() {
  const { medicoes } = useRepos();
  const [salvando, setSalvando] = useState(false);

  const glicemia = useCallback(async (userId: string, valor: number, contexto: string) => {
    setSalvando(true);
    try {
      const r = await medicoes.registrarGlicemia(userId, valor, contexto);
      track("glicemia_registrada");
      return { ...r, erro: null as string | null };
    } catch (e) {
      return { pendente: false, erro: e instanceof Error ? e.message : "Não foi possível salvar." };
    } finally {
      setSalvando(false);
    }
  }, [medicoes]);

  const pressao = useCallback(async (userId: string, sis: number, dia: number) => {
    setSalvando(true);
    try {
      const r = await medicoes.registrarPressao(userId, sis, dia);
      track("pressao_registrada");
      return { ...r, erro: null as string | null };
    } catch (e) {
      return { pendente: false, erro: e instanceof Error ? e.message : "Não foi possível salvar." };
    } finally {
      setSalvando(false);
    }
  }, [medicoes]);

  return { salvando, glicemia, pressao };
}
