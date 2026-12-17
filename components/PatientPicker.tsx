import { usePatients } from "@/lib/patients";
import { s } from "@/lib/styles";
import { notify } from "@/lib/ui";
import { useState } from "react";
import { Pressable, Text, TextInput, View } from "react-native";

/** Chips para trocar de paciente + campo para vincular um novo pelo código. */
export default function PatientPicker({ showLink = true }: { showLink?: boolean }) {
  const { patients, patient, selectPatient, reload, vincular } = usePatients();
  const [code, setCode] = useState("");
  const [busy, setBusy] = useState(false);

  async function link() {
    if (code.trim().length < 4) return notify("Digite o código do paciente");
    setBusy(true);
    try {
      const id = await vincular(code.trim());
      setCode("");
      await reload();
      if (id) selectPatient(id);
    } catch (e) {
      notify("Não foi possível vincular", e instanceof Error ? e.message : undefined);
    } finally {
      setBusy(false);
    }
  }

  return (
    <View style={{ gap: 12 }}>
      {patients.length > 1 && (
        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8 }}>
          {patients.map((p) => (
            <Pressable accessibilityRole="button" accessibilityState={{ selected: patient?.id === p.id }} key={p.id} onPress={() => selectPatient(p.id)} style={[s.chip, patient?.id === p.id && s.chipActive]}>
              <Text style={{ color: patient?.id === p.id ? "#fff" : "#333", fontWeight: "700" }}>{p.full_name ?? "Paciente"}</Text>
            </Pressable>
          ))}
        </View>
      )}
      {showLink && (
        <View style={s.card}>
          <Text style={s.h2}>{patients.length ? "Vincular outro paciente" : "Vincule um paciente"}</Text>
          <Text style={s.muted}>Peça o código de 6 caracteres que aparece na aba &quot;Eu&quot; do app do paciente.</Text>
          <View style={[s.row, { flexWrap: "wrap" }]}>
            <TextInput accessibilityLabel="Código de vínculo do paciente, 6 caracteres" style={[s.input, { flex: 1, minWidth: 130, letterSpacing: 4, fontWeight: "700" }]} value={code} autoCapitalize="characters"
              onChangeText={(t) => setCode(t.toUpperCase())} maxLength={6} placeholder="ABC123" placeholderTextColor="#666" />
            <Pressable accessibilityRole="button" style={[s.button, { paddingHorizontal: 22 }]} onPress={link} disabled={busy}>
              <Text style={s.buttonText}>{busy ? "..." : "Vincular"}</Text>
            </Pressable>
          </View>
        </View>
      )}
    </View>
  );
}
