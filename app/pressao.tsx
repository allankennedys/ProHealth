import BigButton from "@/components/BigButton";
import { validarPressao } from "@/lib/domain/medicao";
import { useRegistroMedicao } from "@/lib/viewmodels/registro";
import { pressureStatus, STATUS_BG, STATUS_COLOR } from "@/lib/health";
import { useSession } from "@/lib/session";
import { s } from "@/lib/styles";
import { notify } from "@/lib/ui";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

export default function Pressao() {
  const router = useRouter();
  const { profile } = useSession();
  const [sys, setSys] = useState("");
  const [dia, setDia] = useState("");
  const { salvando: saving, pressao } = useRegistroMedicao();
  const [pendente, setPendente] = useState(false);
  const [done, setDone] = useState<{ sys: number; dia: number } | null>(null);

  async function save() {
    const v = validarPressao(sys, dia);
    if (v.erro || v.sis === undefined || v.dia === undefined) return notify("Confira os valores", v.erro);
    const r = await pressao(profile!.id, v.sis, v.dia);
    if (r.erro) return notify("Não foi possível salvar", r.erro);
    setPendente(r.pendente);
    setDone({ sys: v.sis, dia: v.dia });
  }

  if (done) {
    const st = pressureStatus(done.sys, done.dia, profile!);
    return (
      <View style={[s.screen, { justifyContent: "center", padding: 28, gap: 20, backgroundColor: STATUS_BG[st] }]}>
        <MaterialCommunityIcons name="check-circle" size={110} color={STATUS_COLOR[st]} style={{ alignSelf: "center" }} />
        <Text style={{ fontSize: 32, fontWeight: "800", textAlign: "center" }}>{pendente ? "Registro guardado no aparelho" : "Registro salvo com sucesso."}</Text>
        <Text style={{ fontSize: 26, textAlign: "center", color: STATUS_COLOR[st], fontWeight: "800" }}>
          {done.sys}/{done.dia} mmHg, {st === "ok" ? "dentro da faixa definida" : "fora da faixa definida. Seu familiar será avisado."}
        </Text>
        {pendente && <Text style={{ fontSize: 18, textAlign: "center" }}>Sem internet agora. O registro será enviado quando a conexão voltar.</Text>}
        <BigButton label="Voltar" bg="#0B7285" onPress={() => router.back()} />
      </View>
    );
  }

  const field = (label: string, hint: string, v: string, set: (t: string) => void, ph: string) => (
    <View style={[s.card, { alignItems: "center" }]}>
      <Text style={{ fontSize: 22, fontWeight: "700" }}>{label}</Text>
      <Text style={{ fontSize: 16, color: "#666" }}>{hint}</Text>
      <TextInput
        value={v} onChangeText={(t) => set(t.replace(/\D/g, "").slice(0, 3))}
        keyboardType="number-pad" placeholder={ph} placeholderTextColor="#666" maxLength={3}
        style={{ fontSize: 64, fontWeight: "800", textAlign: "center", width: "100%" }}
        accessibilityLabel={`${label} em mmHg`}
      />
      <Text style={{ fontSize: 18, color: "#666" }}>mmHg</Text>
    </View>
  );

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: 48 }]}>
      <Text style={{ fontSize: 32, fontWeight: "800" }}>Pressão arterial</Text>
      {field("Sistólica", "o número MAIOR", sys, setSys, "120")}
      {field("Diastólica", "o número MENOR", dia, setDia, "80")}
      <BigButton icon="content-save" label={saving ? "Salvando..." : "Salvar"} bg="#1B6B3A" disabled={saving} onPress={save} />
      <Pressable accessibilityRole="button" accessibilityLabel="Voltar" onPress={() => router.back()} style={{ padding: 18 }}>
        <Text style={{ fontSize: 20, textAlign: "center", color: "#666" }}>Cancelar</Text>
      </Pressable>
    </ScrollView>
  );
}
