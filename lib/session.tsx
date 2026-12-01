import type { Session } from "@supabase/supabase-js";
import * as Device from "expo-device";
import * as Notifications from "expo-notifications";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { Platform } from "react-native";
import { configurarAnalytics } from "./analytics";
import { useRepos } from "./di";
import type { Profile } from "./health";
import { definirDiagnostico } from "./monitoring";

type Ctx = {
  session: Session | null;
  profile: Profile | null;
  loading: boolean;
  refreshProfile: () => Promise<void>;
  signOut: () => Promise<void>;
};

const SessionContext = createContext<Ctx>({
  session: null, profile: null, loading: true,
  refreshProfile: async () => {}, signOut: async () => {},
});

export const useSession = () => useContext(SessionContext);

export function SessionProvider({ children }: { children: React.ReactNode }) {
  const { auth, perfis, consentimentos } = useRepos();
  const [session, setSession] = useState<Session | null>(null);
  const [profile, setProfile] = useState<Profile | null>(null);
  const [loading, setLoading] = useState(true);

  const loadProfile = useCallback(async (uid: string | undefined) => {
    if (!uid) {
      setProfile(null);
      return;
    }
    setProfile(await perfis.carregar(uid));
  }, [perfis]);

  const aplicarConsentimento = useCallback(async (logado: boolean) => {
    if (!logado) {
      configurarAnalytics(null, false);
      return;
    }
    try {
      const c = await consentimentos.vigente("diagnostico");
      await definirDiagnostico(c.aceito);
      configurarAnalytics((nome) => consentimentos.registrarEvento(nome), c.aceito);
    } catch {
      configurarAnalytics(null, false);
    }
  }, [consentimentos]);

  const registrarToken = useCallback(async (uid: string) => {
    if (Platform.OS === "web" || !Device.isDevice) return;
    try {
      let { status } = await Notifications.getPermissionsAsync();
      if (status !== "granted") ({ status } = await Notifications.requestPermissionsAsync());
      if (status !== "granted") return;
      const token = await Notifications.getExpoPushTokenAsync({ projectId: "fdfa5aff-7594-4495-ba54-0390fb1a0d20" });
      await perfis.salvarTokenPush(uid, token.data);
    } catch (e) {
      console.warn("push token:", e);
    }
  }, [perfis]);

  useEffect(() => {
    let ativo = true;
    auth.sessaoAtual().then(async (s) => {
      if (!ativo) return;
      setSession(s);
      await loadProfile(s?.user.id);
      if (ativo) setLoading(false);
      if (s) {
        registrarToken(s.user.id);
        aplicarConsentimento(true);
      }
    });
    const cancelar = auth.aoMudarSessao((s) => {
      setSession(s);
      setTimeout(() => {
        loadProfile(s?.user.id);
        aplicarConsentimento(!!s);
      }, 0);
    });
    return () => { ativo = false; cancelar(); };
  }, [auth, loadProfile, registrarToken, aplicarConsentimento]);

  const value: Ctx = {
    session, profile, loading,
    refreshProfile: () => loadProfile(session?.user.id),
    signOut: async () => { await auth.sair(); setProfile(null); },
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
