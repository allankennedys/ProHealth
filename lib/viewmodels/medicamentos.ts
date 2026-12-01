import { useCallback, useEffect, useState } from "react";
import type { Medicamento } from "@/lib/data/contratos";
import { useRepos } from "@/lib/di";

export function useMedicamentos(pacienteId: string | undefined) {
  const { medicamentos: repo } = useRepos();
  const [itens, setItens] = useState<Medicamento[]>([]);
  const [loading, setLoading] = useState(true);
  const [erro, setErro] = useState<string | null>(null);
  const [doCache, setDoCache] = useState(false);

  const carregar = useCallback(async () => {
    if (!pacienteId) {
      setItens([]);
      setLoading(false);
      return;
    }
    try {
      const r = await repo.listar(pacienteId);
      setItens(r.itens);
      setDoCache(r.doCache);
      setErro(null);
    } catch (e) {
      setErro(e instanceof Error ? e.message : "Não foi possível carregar os medicamentos.");
    } finally {
      setLoading(false);
    }
  }, [pacienteId, repo]);

  useEffect(() => {
    setLoading(true);
    carregar();
  }, [carregar]);

  const executar = useCallback(async (acao: () => Promise<void>): Promise<string | null> => {
    try {
      await acao();
      await carregar();
      return null;
    } catch (e) {
      return e instanceof Error ? e.message : "Não foi possível concluir a operação.";
    }
  }, [carregar]);

  return {
    itens, loading, erro, doCache, carregar,
    criar: (nome: string, dosagem: string | null, horario: string) => executar(() => repo.criar(pacienteId!, nome, dosagem, [horario])),
    editar: (id: string, nome: string, dosagem: string | null) => executar(() => repo.editar(id, nome, dosagem)),
    excluir: (id: string) => executar(() => repo.excluir(id)),
    adicionarHorario: (id: string, horario: string) => executar(() => repo.adicionarHorario(id, horario)),
    removerHorario: (id: string) => executar(() => repo.removerHorario(id)),
  };
}
