import { Platform } from "react-native";
import type { InscricaoPush } from "@/lib/data/contratos";

const CHAVE_PUBLICA = process.env.EXPO_PUBLIC_VAPID_PUBLIC_KEY;

/** A chave VAPID vem em base64url e a Push API pede os bytes. */
export function chaveEmBytes(base64url: string): Uint8Array<ArrayBuffer> {
  const base64 = base64url.replace(/-/g, "+").replace(/_/g, "/").padEnd(Math.ceil(base64url.length / 4) * 4, "=");
  const texto = atob(base64);
  const bytes = new Uint8Array(new ArrayBuffer(texto.length));
  for (let i = 0; i < texto.length; i++) bytes[i] = texto.charCodeAt(i);
  return bytes;
}

export function pushDisponivel(): boolean {
  return Platform.OS === "web" && !!CHAVE_PUBLICA && typeof window !== "undefined" && window.isSecureContext
    && "serviceWorker" in navigator && "PushManager" in window;
}

function paraInscricao(s: PushSubscription): InscricaoPush | null {
  const j = s.toJSON();
  if (!j.endpoint || !j.keys?.p256dh || !j.keys?.auth) return null;
  return { endpoint: j.endpoint, p256dh: j.keys.p256dh, auth: j.keys.auth, navegador: navigator.userAgent.slice(0, 300) };
}

async function inscricaoDoNavegador(): Promise<PushSubscription | null> {
  if (!pushDisponivel()) return null;
  const registro = await navigator.serviceWorker.getRegistration();
  return (await registro?.pushManager.getSubscription()) ?? null;
}

export async function inscricaoAtual(): Promise<InscricaoPush | null> {
  const s = await inscricaoDoNavegador();
  return s ? paraInscricao(s) : null;
}

/** Inscreve este navegador no serviço de push. A permissão de notificação já precisa ter sido concedida. */
export async function inscreverPush(): Promise<InscricaoPush | null> {
  if (!pushDisponivel()) return null;
  const registro = await navigator.serviceWorker.ready;
  const s = (await registro.pushManager.getSubscription())
    ?? (await registro.pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: chaveEmBytes(CHAVE_PUBLICA!) }));
  return paraInscricao(s);
}

/** Cancela a inscrição deste navegador e devolve o endpoint, para apagar também no servidor. */
export async function cancelarPush(): Promise<string | null> {
  const s = await inscricaoDoNavegador();
  if (!s) return null;
  await s.unsubscribe();
  return s.endpoint;
}
