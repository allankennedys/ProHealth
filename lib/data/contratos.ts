import type { Session } from "@supabase/supabase-js";
import type { Alerta, EstadoAlerta } from "@/lib/domain/alerta";
import type { GlucoseLog, PressureLog, Profile, Role } from "@/lib/health";

export type ResultadoMedicoes = {
  glicemia: GlucoseLog[];
  pressao: PressureLog[];
  doCache: boolean;
};

export type ResultadoRegistro = { pendente: boolean };

export interface MedicaoRepositorio {
  listar(pacienteId: string, dias: number): Promise<ResultadoMedicoes>;
  pagina(tabela: "glucose_logs" | "blood_pressure_logs", pacienteId: string, pagina: number, tamanho?: number): Promise<unknown[]>;
  registrarGlicemia(userId: string, valor: number, contexto: string): Promise<ResultadoRegistro>;
  registrarPressao(userId: string, sis: number, dia: number): Promise<ResultadoRegistro>;
  sincronizarPendentes(): Promise<number>;
  contarPendentes(): Promise<number>;
  assinar(pacienteId: string, aoMudar: () => void): () => void;
}

export type ResultadoAlertas = { alertas: Alerta[]; doCache: boolean };

export interface AlertaRepositorio {
  listar(pacienteId: string): Promise<ResultadoAlertas>;
  mudarEstado(id: string, estado: EstadoAlerta): Promise<void>;
  marcarVistos(pacienteId: string): Promise<number>;
  assinar(pacienteId: string, aoMudar: () => void): () => void;
}

export type Lembrete = { id: string; horario: string };
export type Medicamento = { id: string; nome: string; dosagem: string | null; lembretes: Lembrete[] };

export interface MedicamentoRepositorio {
  listar(pacienteId: string): Promise<{ itens: Medicamento[]; doCache: boolean }>;
  criar(pacienteId: string, nome: string, dosagem: string | null, horarios: string[]): Promise<void>;
  editar(id: string, nome: string, dosagem: string | null): Promise<void>;
  excluir(id: string): Promise<void>;
  adicionarHorario(medicamentoId: string, horario: string): Promise<void>;
  removerHorario(id: string): Promise<void>;
}

export type CamposPerfil = Partial<Pick<Profile,
  "full_name" | "phone" | "birth_date" | "emergency_name" | "emergency_phone" | "emergency_email" |
  "horarios_glicemia" | "horarios_pressao" | "glucose_min" | "glucose_max" | "sys_min" | "sys_max" | "dia_min" | "dia_max"
>>;

export interface PerfilRepositorio {
  carregar(uid: string): Promise<Profile | null>;
  atualizar(uid: string, campos: CamposPerfil): Promise<void>;
  pacientesDoFamiliar(familiarId: string): Promise<Profile[]>;
  vincularPaciente(codigo: string): Promise<string>;
  definirPerfil(role: "idoso" | "familiar"): Promise<void>;
  salvarTokenPush(uid: string, token: string): Promise<void>;
}

export type DadosCadastro = {
  email: string;
  senha: string;
  nome: string;
  role: Role;
  nascimento: string | null;
  telefone: string | null;
  emergenciaNome?: string | null;
  emergenciaTelefone?: string | null;
  emergenciaEmail?: string | null;
};

export type ResultadoAuth = { erro?: string; codigo?: string };

export interface AutenticacaoServico {
  sessaoAtual(): Promise<Session | null>;
  aoMudarSessao(ouvinte: (s: Session | null) => void): () => void;
  entrar(email: string, senha: string): Promise<ResultadoAuth>;
  cadastrar(d: DadosCadastro): Promise<ResultadoAuth & { precisaConfirmar?: boolean }>;
  reenviarConfirmacao(email: string): Promise<ResultadoAuth>;
  recuperarSenha(email: string, redirecionar: string): Promise<ResultadoAuth>;
  trocarSenha(novaSenha: string): Promise<ResultadoAuth>;
  sair(): Promise<void>;
  excluirConta(): Promise<ResultadoAuth>;
  entrarComGoogle(redirecionar: string, abrir: (url: string) => Promise<string | null>): Promise<ResultadoAuth & { cancelado?: boolean }>;
}

export type TipoConsentimento = "termos_uso" | "diagnostico";

export interface ConsentimentoRepositorio {
  registrar(tipo: TipoConsentimento, aceito: boolean): Promise<string>;
  vigente(tipo: TipoConsentimento): Promise<{ aceito: boolean; registradoEm: string | null }>;
  registrarEvento(nome: string): Promise<void>;
}

export type UsuarioAdmin = { id: string; nome: string | null; email: string; role: string; criado_em: string };

export interface AdminRepositorio {
  listarUsuarios(limite: number, deslocamento: number): Promise<UsuarioAdmin[]>;
  definirPerfil(usuarioId: string, role: string): Promise<void>;
}

export type Repositorios = {
  medicoes: MedicaoRepositorio;
  alertas: AlertaRepositorio;
  medicamentos: MedicamentoRepositorio;
  perfis: PerfilRepositorio;
  auth: AutenticacaoServico;
  consentimentos: ConsentimentoRepositorio;
  admin: AdminRepositorio;
};
