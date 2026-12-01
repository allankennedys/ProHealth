export type EstadoAlerta = "pendente" | "visto" | "resolvido";

export type Alerta = {
  id: string;
  tipo: string;
  mensagem: string;
  lido: boolean;
  estado: EstadoAlerta;
  created_at: string;
};

export const ROTULO_ESTADO: Record<EstadoAlerta, string> = {
  pendente: "Pendente",
  visto: "Visto",
  resolvido: "Resolvido",
};

const PROXIMO: Record<EstadoAlerta, EstadoAlerta | null> = {
  pendente: "visto",
  visto: "resolvido",
  resolvido: null,
};

export function proximoEstado(atual: EstadoAlerta): EstadoAlerta | null {
  return PROXIMO[atual];
}

export function validarTransicao(de: EstadoAlerta, para: EstadoAlerta): string | null {
  if (de === para) return null;
  if (de === "resolvido") return "Este alerta já foi resolvido e não pode ser reaberto";
  if (de === "pendente" && para === "resolvido") return "Marque o alerta como visto antes de resolvê-lo";
  if (de === "visto" && para === "pendente") return "Um alerta visto não pode voltar para pendente";
  return null;
}

export function contarPendentes(alertas: Alerta[]): number {
  return alertas.filter((a) => a.estado === "pendente").length;
}
