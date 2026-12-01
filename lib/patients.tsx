import React, { createContext, useCallback, useContext, useEffect, useState } from "react";
import { useRepos } from "./di";
import type { Profile } from "./health";
import { useSession } from "./session";

type Ctx = {
  patients: Profile[];
  patient: Profile | null;
  selectPatient: (id: string) => void;
  reload: () => Promise<void>;
  vincular: (codigo: string) => Promise<string>;
  loading: boolean;
};

const PatientsContext = createContext<Ctx>({
  patients: [], patient: null, selectPatient: () => {}, reload: async () => {}, vincular: async () => "", loading: true,
});
export const usePatients = () => useContext(PatientsContext);

export function PatientsProvider({ children }: { children: React.ReactNode }) {
  const { profile } = useSession();
  const { perfis } = useRepos();
  const [patients, setPatients] = useState<Profile[]>([]);
  const [selected, setSelected] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const reload = useCallback(async () => {
    if (!profile) return;
    setPatients(await perfis.pacientesDoFamiliar(profile.id));
    setLoading(false);
  }, [profile, perfis]);

  useEffect(() => { reload(); }, [reload]);

  const vincular = useCallback((codigo: string) => perfis.vincularPaciente(codigo), [perfis]);

  const patient = patients.find((p) => p.id === selected) ?? patients[0] ?? null;
  return (
    <PatientsContext.Provider value={{ patients, patient, selectPatient: setSelected, reload, vincular, loading }}>
      {children}
    </PatientsContext.Provider>
  );
}
