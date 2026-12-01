import { useRepos } from "@/lib/di";
import { fmtDateTime } from "@/lib/health";
import { definirDiagnostico } from "@/lib/monitoring";
import { configurarAnalytics } from "@/lib/analytics";
import { useSession } from "@/lib/session";
import { confirmAction, notify } from "@/lib/ui";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useEffect, useState } from "react";
import { ActivityIndicator, ScrollView, StyleSheet, Switch, Text, TouchableOpacity, View } from "react-native";

export default function PrivacyModal() {
  const { consentimentos } = useRepos();
  const { signOut } = useSession();
  const router = useRouter();
  const [diagnostico, setDiagnostico] = useState(false);
  const [termosEm, setTermosEm] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [updating, setUpdating] = useState(false);
  const [erro, setErro] = useState<string | null>(null);

  useEffect(() => {
    (async () => {
      try {
        const [d, t] = await Promise.all([consentimentos.vigente("diagnostico"), consentimentos.vigente("termos_uso")]);
        setDiagnostico(d.aceito);
        setTermosEm(t.aceito ? t.registradoEm : null);
      } catch {
        setErro("Não foi possível carregar suas preferências.");
      } finally {
        setLoading(false);
      }
    })();
  }, [consentimentos]);

  async function alternarDiagnostico() {
    if (updating || loading) return;
    const novo = !diagnostico;
    setUpdating(true);
    try {
      await consentimentos.registrar("diagnostico", novo);
      await definirDiagnostico(novo);
      configurarAnalytics(novo ? (nome) => consentimentos.registrarEvento(nome) : null, novo);
      setDiagnostico(novo);
    } catch {
      notify("Erro", "Não foi possível salvar sua preferência.");
    } finally {
      setUpdating(false);
    }
  }

  async function revogarTermos() {
    const ok = await confirmAction(
      "Revogar os Termos de Uso",
      "Sem o aceite dos Termos você não poderá usar o app. Para apagar seus dados, use também a opção de excluir a conta no perfil.",
      "Revogar",
    );
    if (!ok) return;
    try {
      await consentimentos.registrar("termos_uso", false);
      await signOut();
      router.replace("/(auth)/login");
    } catch {
      notify("Erro", "Não foi possível revogar agora.");
    }
  }

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <TouchableOpacity accessibilityRole="button" accessibilityLabel="Fechar" onPress={() => router.back()} style={styles.closeButton}>
          <MaterialCommunityIcons name="close" size={28} color="#444" />
        </TouchableOpacity>
        <Text style={styles.headerTitle} accessibilityRole="header">Privacidade</Text>
        <View style={{ width: 48 }} />
      </View>

      <ScrollView contentContainerStyle={styles.content}>
        {loading && <ActivityIndicator size="large" color="#1FB9C9" />}
        {erro && <Text style={{ color: "#B00020", fontSize: 16 }}>{erro}</Text>}

        <Text style={styles.title}>Política de privacidade</Text>
        <Text style={styles.description}>
          O ProHealth guarda apenas os dados necessários para o acompanhamento: nome, e-mail, data de nascimento, telefone,
          contato de emergência, medições de glicemia e pressão, remédios e alertas. Esses dados ficam em servidor protegido por
          controle de acesso e só são vistos por você e pelos familiares que você vincular. O app não vende dados e não usa
          inteligência artificial. Você pode excluir sua conta e todos os seus dados a qualquer momento na aba do seu perfil.
        </Text>

        <Text style={styles.title}>Melhoria do aplicativo</Text>
        <Text style={styles.description}>
          Opcional. Se você aceitar, enviamos relatórios de falhas, medidas de desempenho e eventos de uso (por exemplo, qual
          tela foi aberta), sem valores de saúde e sem seu nome ou e-mail. Você pode desligar quando quiser.
        </Text>
        <View style={styles.toggleSection}>
          <Text style={styles.toggleLabel}>Enviar dados de uso e de falhas</Text>
          <Switch
            accessibilityLabel="Enviar dados de uso e de falhas"
            value={diagnostico}
            onValueChange={alternarDiagnostico}
            disabled={updating || loading}
            trackColor={{ false: "#999", true: "#0B6E7F" }}
            thumbColor="#fff"
          />
        </View>

        <Text style={styles.title}>Termos de Uso</Text>
        <Text style={styles.description}>
          {termosEm ? `Aceitos em ${fmtDateTime(termosEm)}.` : "Aceite registrado no cadastro."}
        </Text>
        <TouchableOpacity accessibilityRole="button" onPress={revogarTermos} style={styles.revogar}>
          <Text style={styles.revogarTexto}>Revogar aceite dos Termos de Uso</Text>
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, backgroundColor: "#ffffff" },
  header: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    paddingHorizontal: 20, paddingTop: 50, paddingBottom: 16, borderBottomWidth: 1, borderBottomColor: "#eee",
  },
  headerTitle: { fontSize: 20, fontWeight: "600", color: "#222" },
  closeButton: { minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" },
  content: { padding: 20, gap: 8, paddingBottom: 60 },
  title: { fontSize: 18, fontWeight: "700", color: "#222", marginTop: 12 },
  description: { fontSize: 16, color: "#444", lineHeight: 24 },
  toggleSection: {
    flexDirection: "row", justifyContent: "space-between", alignItems: "center",
    backgroundColor: "#F4F8FA", padding: 16, borderRadius: 12, borderWidth: 1, borderColor: "#ddd", minHeight: 64,
  },
  toggleLabel: { fontSize: 16, color: "#222", flex: 1, marginRight: 12 },
  revogar: { minHeight: 48, justifyContent: "center", marginTop: 8 },
  revogarTexto: { color: "#B00020", fontSize: 16, fontWeight: "700" },
});
