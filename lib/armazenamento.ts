import AsyncStorage from "@react-native-async-storage/async-storage";

export type Armazem = {
  getItem(chave: string): Promise<string | null>;
  setItem(chave: string, valor: string): Promise<void>;
  removeItem(chave: string): Promise<void>;
};

let armazem: Armazem = AsyncStorage;

export function trocarArmazem(novo: Armazem) {
  armazem = novo;
}

export async function lerJson<T>(chave: string, padrao: T): Promise<T> {
  try {
    const bruto = await armazem.getItem(chave);
    return bruto ? (JSON.parse(bruto) as T) : padrao;
  } catch {
    return padrao;
  }
}

export async function gravarJson(chave: string, valor: unknown): Promise<void> {
  try {
    await armazem.setItem(chave, JSON.stringify(valor));
  } catch {
    return;
  }
}

export async function remover(chave: string): Promise<void> {
  try {
    await armazem.removeItem(chave);
  } catch {
    return;
  }
}

export type MedicaoPendente =
  | { id: string; tipo: "glicemia"; userId: string; valor: number; contexto: string; medidoEm: string }
  | { id: string; tipo: "pressao"; userId: string; sis: number; dia: number; medidoEm: string };

const CHAVE_FILA = "prohealth:fila-medicoes";

export async function lerFila(): Promise<MedicaoPendente[]> {
  return lerJson<MedicaoPendente[]>(CHAVE_FILA, []);
}

export async function gravarFila(fila: MedicaoPendente[]): Promise<void> {
  await gravarJson(CHAVE_FILA, fila);
}

export async function enfileirar(item: MedicaoPendente): Promise<number> {
  const fila = await lerFila();
  fila.push(item);
  await gravarFila(fila);
  return fila.length;
}

export function chaveCache(nome: string, pacienteId: string, dias?: number): string {
  return `prohealth:cache:${nome}:${pacienteId}${dias ? `:${dias}` : ""}`;
}
