type Envio = (nome: string) => Promise<void>;

let envio: Envio | null = null;
let ativo = false;

export function configurarAnalytics(fn: Envio | null, habilitado: boolean) {
  envio = fn;
  ativo = habilitado;
}

export function track(nome: string) {
  if (!ativo || !envio) return;
  envio(nome).catch(() => undefined);
}
