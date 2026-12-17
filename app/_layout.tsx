import AvisoDeRede from "@/components/AvisoDeRede";
import { RepositoriosProvider } from "@/lib/di";
import { initMonitoring, wrapRoot } from "@/lib/monitoring";
import { SessionProvider } from "@/lib/session";
import { registrarServiceWorker } from "@/lib/reminders";
import { useSincronizacao } from "@/lib/sincronizacao";
import { Stack } from "expo-router";
import { useEffect } from "react";
import { View } from "react-native";

initMonitoring();

function Casca() {
  useSincronizacao();
  useEffect(() => { registrarServiceWorker(); }, []);
  return (
    <View style={{ flex: 1 }}>
      <AvisoDeRede />
      <Stack screenOptions={{ headerShown: false }}>
        <Stack.Screen name="(auth)" />
        <Stack.Screen name="(idoso)" />
        <Stack.Screen name="(familiar)" />
        <Stack.Screen name="glicemia" options={{ presentation: "modal" }} />
        <Stack.Screen name="pressao" options={{ presentation: "modal" }} />
        <Stack.Screen name="privacy" options={{ presentation: "modal" }} />
        <Stack.Screen name="escolher-perfil" />
        <Stack.Screen name="aceitar-termos" />
      </Stack>
    </View>
  );
}

function RootLayout() {
  return (
    <RepositoriosProvider>
      <SessionProvider>
        <Casca />
      </SessionProvider>
    </RepositoriosProvider>
  );
}

export default wrapRoot(RootLayout);
