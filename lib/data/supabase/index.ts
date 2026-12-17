import type { SupabaseClient } from "@supabase/supabase-js";
import type { Repositorios } from "@/lib/data/contratos";
import { criarAlertaRepositorio } from "./alertas";
import { criarAutenticacaoServico } from "./autenticacao";
import { criarConsentimentoRepositorio } from "./consentimentos";
import { criarMedicamentoRepositorio } from "./medicamentos";
import { criarMedicaoRepositorio } from "./medicoes";
import { criarNotificacaoRepositorio } from "./notificacoes";
import { criarPerfilRepositorio } from "./perfis";

export function criarRepositorios(db: SupabaseClient, rastrear: <T>(n: string, op: string, f: () => Promise<T>) => Promise<T>): Repositorios {
  return {
    medicoes: criarMedicaoRepositorio(db, rastrear),
    alertas: criarAlertaRepositorio(db),
    medicamentos: criarMedicamentoRepositorio(db),
    perfis: criarPerfilRepositorio(db),
    auth: criarAutenticacaoServico(db),
    consentimentos: criarConsentimentoRepositorio(db),
    notificacoes: criarNotificacaoRepositorio(db),
  };
}
