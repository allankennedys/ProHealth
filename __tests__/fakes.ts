import type { Repositorios } from "@/lib/data/contratos";

export function criarRepositoriosFalsos(parcial: Partial<Repositorios> = {}): Repositorios {
  const base: Repositorios = {
    medicoes: {
      listar: async () => ({ glicemia: [], pressao: [], doCache: false }),
      pagina: async () => [],
      registrarGlicemia: async () => ({ pendente: false }),
      registrarPressao: async () => ({ pendente: false }),
      sincronizarPendentes: async () => 0,
      contarPendentes: async () => 0,
      assinar: () => () => undefined,
    },
    alertas: {
      listar: async () => ({ alertas: [], doCache: false }),
      mudarEstado: async () => undefined,
      marcarVistos: async () => 0,
      assinar: () => () => undefined,
    },
    medicamentos: {
      listar: async () => ({ itens: [], doCache: false }),
      criar: async () => undefined,
      editar: async () => undefined,
      excluir: async () => undefined,
      adicionarHorario: async () => undefined,
      removerHorario: async () => undefined,
    },
    perfis: {
      carregar: async () => null,
      atualizar: async () => undefined,
      pacientesDoFamiliar: async () => [],
      vincularPaciente: async () => "",
      definirPerfil: async () => undefined,
      salvarTokenPush: async () => undefined,
    },
    auth: {
      sessaoAtual: async () => null,
      aoMudarSessao: () => () => undefined,
      entrar: async () => ({}),
      cadastrar: async () => ({}),
      reenviarConfirmacao: async () => ({}),
      recuperarSenha: async () => ({}),
      trocarSenha: async () => ({}),
      sair: async () => undefined,
      excluirConta: async () => ({}),
      entrarComGoogle: async () => ({}),
    },
    consentimentos: {
      registrar: async () => "2026-01-01T00:00:00Z",
      vigente: async () => ({ aceito: false, registradoEm: null }),
      registrarEvento: async () => undefined,
    },
    admin: {
      listarUsuarios: async () => [],
      definirPerfil: async () => undefined,
    },
  };
  return { ...base, ...parcial };
}
