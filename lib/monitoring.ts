import * as Sentry from "@sentry/react-native";
import { lerJson, gravarJson } from "./armazenamento";

const dsn = process.env.EXPO_PUBLIC_SENTRY_DSN;
const CHAVE = "prohealth:diagnostico";

export const monitoringEnabled = !!dsn;

let iniciado = false;

function iniciar() {
  if (!dsn || iniciado) return;
  Sentry.init({
    dsn,
    sendDefaultPii: false,
    tracesSampleRate: 0.2,
    enableAutoPerformanceTracing: true,
    beforeSend(event) {
      delete event.user;
      return event;
    },
  });
  iniciado = true;
}

export async function initMonitoring() {
  const aceito = await lerJson<boolean>(CHAVE, false);
  if (aceito) iniciar();
}

export async function definirDiagnostico(aceito: boolean) {
  await gravarJson(CHAVE, aceito);
  if (aceito) {
    iniciar();
    return;
  }
  if (iniciado) {
    await Sentry.close();
    iniciado = false;
  }
}

export function trace<T>(name: string, op: string, fn: () => Promise<T>): Promise<T> {
  if (!iniciado) return fn();
  return Sentry.startSpan({ name, op }, fn);
}

export const wrapRoot = <T extends React.ComponentType<any>>(c: T): T => (dsn ? (Sentry.wrap(c) as T) : c);
