import NetInfo from "@react-native-community/netinfo";
import { useEffect } from "react";
import { useRepos } from "@/lib/di";
import { atualizarRede } from "@/lib/rede";

export function useSincronizacao() {
  const { medicoes } = useRepos();
  useEffect(() => {
    medicoes.contarPendentes();
    const cancelar = NetInfo.addEventListener((s) => {
      const online = s.isConnected !== false && s.isInternetReachable !== false;
      atualizarRede({ online });
      if (online) medicoes.sincronizarPendentes();
    });
    return cancelar;
  }, [medicoes]);
}
