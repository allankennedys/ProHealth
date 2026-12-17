import { Platform } from "react-native";

type EventoInstalacao = Event & { prompt: () => Promise<unknown> };

let evento: EventoInstalacao | null = null;
const ouvintes = new Set<() => void>();
const avisar = () => ouvintes.forEach((f) => f());

// O navegador avisa uma única vez, logo no início, que o app pode ser instalado. Por isso a escuta fica no módulo.
if (Platform.OS === "web" && typeof window !== "undefined" && typeof window.addEventListener === "function") {
  window.addEventListener("beforeinstallprompt", (e) => {
    e.preventDefault();
    evento = e as EventoInstalacao;
    avisar();
  });
  window.addEventListener("appinstalled", () => { evento = null; avisar(); });
}

export const podeInstalar = () => evento !== null;

export async function instalar() {
  const e = evento;
  if (!e) return;
  evento = null;
  avisar();
  await e.prompt();
}

export function aoMudarInstalacao(f: () => void): () => void {
  ouvintes.add(f);
  return () => { ouvintes.delete(f); };
}
