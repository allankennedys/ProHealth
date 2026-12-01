import type { SupabaseClient } from "@supabase/supabase-js";
import type { Lembrete, Medicamento, MedicamentoRepositorio } from "@/lib/data/contratos";
import { chaveCache, gravarJson, lerJson } from "@/lib/armazenamento";
import { atualizarRede } from "@/lib/rede";

export function criarMedicamentoRepositorio(db: SupabaseClient): MedicamentoRepositorio {
  return {
    async listar(pacienteId) {
      const chave = chaveCache("medicamentos", pacienteId);
      try {
        const { data, error } = await db.from("medicamentos").select("id, nome, dosagem, lembretes(id, horario)")
          .eq("usuario", pacienteId).order("created_at", { ascending: true });
        if (error) throw new Error(error.message);
        const itens: Medicamento[] = ((data as any[]) ?? []).map((m) => ({
          ...m,
          lembretes: (m.lembretes ?? []).sort((a: Lembrete, b: Lembrete) => a.horario.localeCompare(b.horario)),
        }));
        await gravarJson(chave, itens);
        return { itens, doCache: false };
      } catch (e) {
        const guardado = await lerJson<Medicamento[] | null>(chave, null);
        if (!guardado) throw e;
        atualizarRede({ doCache: true });
        return { itens: guardado, doCache: true };
      }
    },

    async criar(pacienteId, nome, dosagem, horarios) {
      const { error } = await db.rpc("criar_medicamento", { p_usuario: pacienteId, p_nome: nome, p_dosagem: dosagem, p_horarios: horarios });
      if (error) throw new Error(error.message);
    },

    async editar(id, nome, dosagem) {
      const { error } = await db.from("medicamentos").update({ nome, dosagem }).eq("id", id);
      if (error) throw new Error(error.message);
    },

    async excluir(id) {
      const { error } = await db.rpc("excluir_medicamento", { p_id: id });
      if (error) throw new Error(error.message);
    },

    async adicionarHorario(medicamentoId, horario) {
      const { error } = await db.from("lembretes").insert([{ medicamento_id: medicamentoId, horario }]);
      if (error) throw new Error(error.message);
    },

    async removerHorario(id) {
      const { error } = await db.from("lembretes").delete().eq("id", id);
      if (error) throw new Error(error.message);
    },
  };
}
