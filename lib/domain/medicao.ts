export type ContextoGlicemia = "jejum" | "pos_refeicao" | "antes_dormir";

export function validarGlicemia(texto: string): { valor?: number; erro?: string } {
  const v = parseFloat(texto.replace(",", "."));
  if (isNaN(v) || v < 20 || v > 800) return { erro: "Digite a glicemia em mg/dL (ex.: 110)." };
  return { valor: v };
}

export function validarPressao(sistolica: string, diastolica: string): { sis?: number; dia?: number; erro?: string } {
  const sy = parseInt(sistolica, 10);
  const di = parseInt(diastolica, 10);
  if (isNaN(sy) || sy < 50 || sy > 300) return { erro: "A pressão SISTÓLICA (a maior) deve estar entre 50 e 300. Ex.: 120" };
  if (isNaN(di) || di < 30 || di > 200) return { erro: "A pressão DIASTÓLICA (a menor) deve estar entre 30 e 200. Ex.: 80" };
  if (di >= sy) return { erro: "A pressão maior (sistólica) deve ser maior que a menor (diastólica)." };
  return { sis: sy, dia: di };
}

export function validarMedicamento(nome: string, horario: string, horarioValido: (h: string) => boolean): string | null {
  if (!nome.trim()) return "Falta o nome do remédio";
  if (nome.trim().length > 120) return "O nome do remédio é muito longo";
  if (!horarioValido(horario)) return "Use o formato HH:MM, por exemplo 08:00.";
  return null;
}

export function dataBrParaIso(br: string): string | null {
  const m = br.match(/^(\d{2})\/(\d{2})\/(\d{4})$/);
  if (!m) return null;
  const iso = `${m[3]}-${m[2]}-${m[1]}`;
  const d = new Date(`${iso}T00:00:00Z`);
  if (isNaN(d.getTime()) || d.toISOString().slice(0, 10) !== iso) return null;
  return d > new Date() ? null : iso;
}

export function mascaraData(t: string): string {
  const d = t.replace(/\D/g, "").slice(0, 8);
  if (d.length > 4) return `${d.slice(0, 2)}/${d.slice(2, 4)}/${d.slice(4)}`;
  if (d.length > 2) return `${d.slice(0, 2)}/${d.slice(2)}`;
  return d;
}
