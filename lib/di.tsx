import React, { createContext, useContext } from "react";
import type { Repositorios } from "@/lib/data/contratos";
import { criarRepositorios } from "@/lib/data/supabase";
import { trace } from "@/lib/monitoring";
import { supabase } from "@/supabase";

const padrao = criarRepositorios(supabase, trace);

const RepositoriosContext = createContext<Repositorios>(padrao);

export function RepositoriosProvider({ valor, children }: { valor?: Repositorios; children: React.ReactNode }) {
  return <RepositoriosContext.Provider value={valor ?? padrao}>{children}</RepositoriosContext.Provider>;
}

export const useRepos = () => useContext(RepositoriosContext);
