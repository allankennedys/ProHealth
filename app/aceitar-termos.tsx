import TermosdeUso from "@/components/TermosdeUso";
import { useRepos } from "@/lib/di";
import { useSession } from "@/lib/session";
import { s } from "@/lib/styles";
import { notify } from "@/lib/ui";
import { Redirect, useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, Text, View } from "react-native";
import Interruptor from "@/components/Interruptor";

export default function AceitarTermos() {
  const { profile, refreshProfile, signOut } = useSession();
  const { consentimentos } = useRepos();
  const router = useRouter();
  const [aceito, setAceito] = useState(false);
  const [ver, setVer] = useState(false);
  const [busy, setBusy] = useState(false);

  if (profile?.aceitou_termos) return <Redirect href="/" />;

  async function confirmar() {
    if (!aceito) return notify("Aceite necessário", "Marque que leu e aceita os Termos de Uso para continuar.");
    setBusy(true);
    try {
      await consentimentos.registrar("termos_uso", true);
      await refreshProfile();
      router.replace("/");
    } catch (e) {
      notify("Erro", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  async function sair() {
    await signOut();
    router.replace("/(auth)/login");
  }

  return (
    <View style={[s.screen, { justifyContent: "center", padding: 28, gap: 16 }]}>
      <Text style={[s.h2, { fontSize: 26, textAlign: "center" }]} accessibilityRole="header">Termos de Uso</Text>
      <Text style={[s.muted, { textAlign: "center", fontSize: 16 }]}>
        Para continuar usando o ProHealth é preciso aceitar os Termos de Uso e a política de privacidade.
      </Text>
      <Pressable accessibilityRole="button" onPress={() => setVer(true)} style={{ minHeight: 48, justifyContent: "center" }}>
        <Text style={{ color: "#0B6E7F", fontWeight: "700", fontSize: 17, textAlign: "center" }}>Ler os Termos de Uso</Text>
      </Pressable>
      <View style={[s.rowBetween, { minHeight: 48 }]}>
        <Text style={{ flex: 1, fontSize: 16 }}>Li e aceito os Termos de Uso</Text>
        <Interruptor accessibilityLabel="Li e aceito os Termos de Uso" value={aceito} onValueChange={setAceito} />
      </View>
      <Pressable accessibilityRole="button" disabled={busy} style={s.button} onPress={confirmar}>
        <Text style={s.buttonText}>{busy ? "Salvando..." : "Continuar"}</Text>
      </Pressable>
      <Pressable accessibilityRole="button" onPress={sair} style={{ minHeight: 48, justifyContent: "center" }}>
        <Text style={{ textAlign: "center", fontSize: 16, color: "#444" }}>Sair</Text>
      </Pressable>
      <TermosdeUso visible={ver} onClose={() => setVer(false)} />
    </View>
  );
}
