import { useSession } from "@/lib/session";
import { s } from "@/lib/styles";
import { confirmAction, notify } from "@/lib/ui";
import { useRepos } from "@/lib/di";
import type { UsuarioAdmin } from "@/lib/data/contratos";
import { Redirect, useRouter } from "expo-router";
import { useCallback, useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, View } from "react-native";

type Usuario = UsuarioAdmin;
const PAGE = 20;

/** Gestão de usuários (só admin). O servidor valida o papel em cada chamada. */
export default function Admin() {
  const { profile, signOut } = useSession();
  const { admin } = useRepos();
  const router = useRouter();
  const [rows, setRows] = useState<Usuario[]>([]);
  const [page, setPage] = useState(0);
  const [loading, setLoading] = useState(true);

  const load = useCallback(async () => {
    setLoading(true);
    try {
      setRows(await admin.listarUsuarios(PAGE, page * PAGE));
    } catch (e) {
      notify("Erro", e instanceof Error ? e.message : undefined);
    }
    setLoading(false);
  }, [page, admin]);
  useEffect(() => { load(); }, [load]);

  if (profile && profile.role !== "admin") return <Redirect href="/" />;

  async function mudar(u: Usuario, role: string) {
    if (!(await confirmAction("Alterar perfil", `Definir ${u.nome ?? u.email} como ${role}?`, "Confirmar"))) return;
    try {
      await admin.definirPerfil(u.id, role);
    } catch (e) {
      return notify("Não permitido", e instanceof Error ? e.message : undefined);
    }
    load();
  }

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: 56 }]}>
      <Text style={{ fontSize: 28, fontWeight: "800" }} accessibilityRole="header">Administração</Text>
      {loading && <ActivityIndicator size="large" color="#1FB9C9" />}
      {rows.map((u) => (
        <View key={u.id} style={s.card}>
          <Text style={{ fontWeight: "800", fontSize: 16 }}>{u.nome ?? "(sem nome)"}</Text>
          <Text style={s.muted}>{u.email} • {u.role}</Text>
          {u.id !== profile?.id && (
            <View style={{ flexDirection: "row", gap: 8, flexWrap: "wrap" }}>
              {["idoso", "familiar", "admin"].filter((r) => r !== u.role).map((r) => (
                <Pressable accessibilityRole="button" key={r} style={s.chip} onPress={() => mudar(u, r)}><Text style={{ minHeight: 24 }}>Tornar {r}</Text></Pressable>
              ))}
            </View>
          )}
        </View>
      ))}
      <View style={{ flexDirection: "row", gap: 10 }}>
        <Pressable accessibilityRole="button" style={s.chip} disabled={page === 0} onPress={() => setPage(page - 1)}><Text>‹ Anterior</Text></Pressable>
        <Pressable accessibilityRole="button" style={s.chip} disabled={rows.length < PAGE} onPress={() => setPage(page + 1)}><Text>Próxima ›</Text></Pressable>
      </View>
      <Pressable accessibilityRole="button" style={[s.button, { backgroundColor: "#D63031" }]}
        onPress={async () => { await signOut(); router.replace("/(auth)/login"); }}>
        <Text style={s.buttonText}>Sair</Text>
      </Pressable>
    </ScrollView>
  );
}
