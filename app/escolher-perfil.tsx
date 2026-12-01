import { useSession } from "@/lib/session";
import { s } from "@/lib/styles";
import { notify } from "@/lib/ui";
import { useRepos } from "@/lib/di";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";

/** Quem entrou pelo Google escolhe, uma única vez, se é paciente ou familiar. O servidor impede trocar depois. */
export default function EscolherPerfil() {
  const { profile, refreshProfile } = useSession();
  const { perfis, consentimentos } = useRepos();
  const router = useRouter();
  const [busy, setBusy] = useState(false);

  if (profile?.role_confirmed) return <Redirect href="/" />;

  async function escolher(role: "idoso" | "familiar") {
    setBusy(true);
    try {
      await perfis.definirPerfil(role);
      await consentimentos.registrar("termos_uso", true);
    } catch (e) {
      setBusy(false);
      return notify("Erro", e instanceof Error ? e.message : undefined);
    }
    await refreshProfile();
    setBusy(false);
    router.replace("/");
  }

  return (
    <View style={[s.screen, { justifyContent: "center", padding: 28, gap: 14 }]}>
      <Text style={[s.h2, { fontSize: 26, textAlign: "center" }]}>Quem vai usar?</Text>
      <Text style={[s.muted, { textAlign: "center" }]}>Essa escolha é feita uma vez. Ao continuar você aceita os Termos de Uso.</Text>
      <Pressable accessibilityRole="button" disabled={busy} style={s.button} onPress={() => escolher("idoso")}>
        <Text style={s.buttonText}>Eu sou o paciente</Text>
      </Pressable>
      <Pressable accessibilityRole="button" disabled={busy} style={s.button} onPress={() => escolher("familiar")}>
        <Text style={s.buttonText}>Sou familiar / cuidador</Text>
      </Pressable>
    </View>
  );
}
