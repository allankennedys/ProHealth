import type { Session } from "@supabase/supabase-js";
import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { configurarAnalytics } from "./analytics";
import { useRepos } from "./di";
import type { Profile } from "./health";
import { definirDiagnostico } from "./monitoring";
import { cancelarPush, inscricaoAtual } from "./push";
import { useRede } from "./rede";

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
  const { auth, perfis, consentimentos, notificacoes } = useRepos();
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

  useEffect(() => {
    let ativo = true;
    auth.sessaoAtual().then(async (s) => {
      if (!ativo) return;
      setSession(s);
      await loadProfile(s?.user.id);
      if (ativo) setLoading(false);
      if (s) aplicarConsentimento(true);
    });
    const cancelar = auth.aoMudarSessao((s) => {
      setSession(s);
      setTimeout(() => {
        loadProfile(s?.user.id);
        aplicarConsentimento(!!s);
      }, 0);
    });
    return () => { ativo = false; cancelar(); };
  }, [auth, loadProfile, aplicarConsentimento]);

  // Aberto sem internet, o app tem a sessão mas não o perfil: busca de novo quando a conexão volta.
  const { online } = useRede();
  const uidSemPerfil = !loading && !profile ? session?.user.id : undefined;
  useEffect(() => {
    if (online && uidSemPerfil) loadProfile(uidSemPerfil);
  }, [online, uidSemPerfil, loadProfile]);

  const value: Ctx = {
    session, profile, loading,
    refreshProfile: () => loadProfile(session?.user.id),
    signOut: async () => {
      // Quem usar este navegador depois não pode receber os alertas da conta que saiu.
      try {
        const inscricao = await inscricaoAtual();
        if (inscricao) {
          await cancelarPush();
          await notificacoes.remover(inscricao.endpoint);
        }
      } catch {}
      await auth.sair();
      setProfile(null);
    },
  };
  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
