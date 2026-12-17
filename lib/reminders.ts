import * as Notifications from "expo-notifications";
import { Platform } from "react-native";

export type Reminder = { key: string; time: string; title: string; body: string };

if (Platform.OS !== "web") {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldPlaySound: true,
      shouldSetBadge: false,
      shouldShowBanner: true,
      shouldShowList: true,
    }),
  });
}

/** Agenda (nativo) uma notificação diária com som para cada lembrete, substituindo as anteriores. */
export async function syncNativeReminders(reminders: Reminder[]) {
  if (Platform.OS === "web") return;
  const { status } = await Notifications.getPermissionsAsync();
  let granted = status === "granted";
  if (!granted) granted = (await Notifications.requestPermissionsAsync()).status === "granted";
  if (!granted) return;

  if (Platform.OS === "android") {
    await Notifications.setNotificationChannelAsync("lembretes", {
      name: "Lembretes de saúde",
      importance: Notifications.AndroidImportance.MAX,
      sound: "default",
      vibrationPattern: [0, 400, 200, 400],
    });
  }

  await Notifications.cancelAllScheduledNotificationsAsync();
  for (const r of reminders) {
    const [hour, minute] = r.time.split(":").map(Number);
    await Notifications.scheduleNotificationAsync({
      content: { title: r.title, body: r.body, sound: "default" },
      trigger: {
        type: Notifications.SchedulableTriggerInputTypes.DAILY,
        hour, minute,
        channelId: "lembretes",
      },
    });
  }
}

/** Bipe de alerta no web (Web Audio — sem arquivo de som). */
export function playBeep() {
  if (Platform.OS !== "web") return;
  try {
    const Ctx = (window as any).AudioContext || (window as any).webkitAudioContext;
    const ctx = new Ctx();
    [0, 0.35, 0.7].forEach((offset) => {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.frequency.value = 880;
      osc.connect(gain);
      gain.connect(ctx.destination);
      gain.gain.setValueAtTime(0.25, ctx.currentTime + offset);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + offset + 0.3);
      osc.start(ctx.currentTime + offset);
      osc.stop(ctx.currentTime + offset + 0.3);
    });
  } catch {}
}

/** Pasta onde o app web está publicado (ex.: "/ProHealth/"), lida do link do manifesto. */
function baseWeb(): string {
  const link = typeof document !== "undefined" ? document.querySelector<HTMLLinkElement>('link[rel="manifest"]') : null;
  return link ? new URL(".", link.href).pathname : "/";
}

/** Registra o service worker, que é quem mostra as notificações no celular (obrigatório no iPhone). */
export async function registrarServiceWorker() {
  if (Platform.OS !== "web" || typeof window === "undefined" || !window.isSecureContext) return;
  if (!("serviceWorker" in navigator)) return;
  const base = baseWeb();
  try { await navigator.serviceWorker.register(`${base}sw.js`, { scope: base }); } catch {}
}

export type EstadoNotificacaoWeb = "indisponivel" | "precisa-https" | "instalar-na-tela" | "pedir" | "ativa" | "bloqueada";

export function estadoNotificacaoWeb(): EstadoNotificacaoWeb {
  if (Platform.OS !== "web" || typeof window === "undefined") return "indisponivel";
  if (!window.isSecureContext) return "precisa-https";
  const ios = /iPhone|iPad|iPod/.test(navigator.userAgent);
  const instalado = (navigator as Navigator & { standalone?: boolean }).standalone === true
    || window.matchMedia?.("(display-mode: standalone)").matches;
  if (typeof Notification === "undefined") return ios && !instalado ? "instalar-na-tela" : "indisponivel";
  if (Notification.permission === "granted") return "ativa";
  if (Notification.permission === "denied") return "bloqueada";
  return "pedir";
}

/** Pede a permissão. No iPhone só funciona se chamado direto do toque num botão. */
export async function ativarNotificacoesWeb(): Promise<EstadoNotificacaoWeb> {
  if (typeof Notification !== "undefined" && Notification.permission === "default") {
    try { await Notification.requestPermission(); } catch {}
  }
  return estadoNotificacaoWeb();
}

export async function showWebNotification(title: string, body: string, tag?: string) {
  if (Platform.OS !== "web" || typeof Notification === "undefined" || Notification.permission !== "granted") return;
  const icon = `${baseWeb()}icon-192.png`;
  try {
    const reg = "serviceWorker" in navigator ? await navigator.serviceWorker.getRegistration() : undefined;
    if (reg?.active) { await reg.showNotification(title, { body, icon, badge: icon, tag }); return; }
  } catch {}
  try { new Notification(title, { body, icon, tag }); } catch {}
}

// Pequeno barramento para o ReminderWatcher recarregar quando remédios/horários mudam.
const listeners = new Set<() => void>();
export const onRemindersChanged = (fn: () => void) => { listeners.add(fn); return () => { listeners.delete(fn); }; };
export const emitRemindersChanged = () => listeners.forEach((fn) => fn());
