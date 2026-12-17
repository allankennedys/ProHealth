import PatientPicker from "@/components/PatientPicker";
import { ageFrom } from "@/lib/health";
import { usePatients } from "@/lib/patients";
import { s } from "@/lib/styles";
import { notify } from "@/lib/ui";
import { useRepos } from "@/lib/di";
import { dataBrParaIso, mascaraData } from "@/lib/domain/medicao";
import { useEffect, useState } from "react";
import { Pressable, ScrollView, Text, TextInput, View } from "react-native";

export default function Metas() {
  const { perfis } = useRepos();
  const { patient, reload } = usePatients();
  const [f, setF] = useState({ name: "", birth: "", gmin: "", gmax: "", smin: "", smax: "", dmin: "", dmax: "", emName: "", emPhone: "", emEmail: "" });
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!patient) return;
    const b = patient.birth_date ? patient.birth_date.split("-").reverse().join("/") : "";
    setF({
      name: patient.full_name ?? "", birth: b,
      gmin: String(patient.glucose_min), gmax: String(patient.glucose_max),
      smin: String(patient.sys_min), smax: String(patient.sys_max),
      dmin: String(patient.dia_min), dmax: String(patient.dia_max),
      emName: patient.emergency_name ?? "", emPhone: patient.emergency_phone ?? "", emEmail: patient.emergency_email ?? "",
    });
  }, [patient]);

  const set = (k: keyof typeof f) => (v: string) => setF((o) => ({ ...o, [k]: v }));

  async function save() {
    if (!patient) return;
    const n = (v: string) => parseFloat(v.replace(",", "."));
    const [gmin, gmax, smin, smax, dmin, dmax] = [f.gmin, f.gmax, f.smin, f.smax, f.dmin, f.dmax].map(n);
    if ([gmin, gmax, smin, smax, dmin, dmax].some(isNaN)) return notify("Valores inválidos", "Preencha todas as faixas com números.");
    if (gmin >= gmax || smin >= smax || dmin >= dmax) return notify("Faixas inválidas", "O mínimo deve ser menor que o máximo.");
    let birth: string | null = null;
    if (f.birth) {
      birth = dataBrParaIso(f.birth);
      if (!birth) return notify("Data inválida", "Use DD/MM/AAAA.");
    }
    setSaving(true);
    try {
      await perfis.atualizar(patient.id, {
        full_name: f.name.trim() || null, birth_date: birth,
        glucose_min: gmin, glucose_max: gmax, sys_min: smin, sys_max: smax, dia_min: dmin, dia_max: dmax,
        emergency_name: f.emName.trim() || null, emergency_phone: f.emPhone.trim() || null, emergency_email: f.emEmail.trim() || null,
      });
    } catch (e) {
      setSaving(false);
      return notify("Erro ao salvar", e instanceof Error ? e.message : undefined);
    }
    setSaving(false);
    await reload();
    notify("Metas salvas", "Os alertas passam a usar estas faixas.");
  }

  const range = (label: string, unit: string, a: keyof typeof f, b: keyof typeof f) => (
    <View style={s.card}>
      <Text style={s.h2}>{label}</Text>
      <View style={s.row}>
        <View style={{ flex: 1 }}><Text style={s.label}>Mínimo ({unit})</Text><TextInput accessibilityLabel={`${label}, mínimo em ${unit}`} style={s.input} keyboardType="decimal-pad" value={f[a]} onChangeText={set(a)} /></View>
        <View style={{ flex: 1 }}><Text style={s.label}>Máximo ({unit})</Text><TextInput accessibilityLabel={`${label}, máximo em ${unit}`} style={s.input} keyboardType="decimal-pad" value={f[b]} onChangeText={set(b)} /></View>
      </View>
    </View>
  );

  return (
    <ScrollView style={s.screen} contentContainerStyle={[s.content, { paddingTop: 56 }]}>
      <Text style={{ fontSize: 28, fontWeight: "800" }}>Metas e limites</Text>
      <PatientPicker showLink={!patient} />
      {patient && (
        <>
          <Text style={s.muted}>Faixas aceitáveis definidas pelo médico. Fora delas, o familiar recebe alerta.</Text>
          {range("Glicemia", "mg/dL", "gmin", "gmax")}
          {range("Pressão sistólica (maior)", "mmHg", "smin", "smax")}
          {range("Pressão diastólica (menor)", "mmHg", "dmin", "dmax")}

          <View style={s.card}>
            <Text style={s.h2}>Cadastro do paciente</Text>
            <Text style={s.label}>Nome</Text>
            <TextInput accessibilityLabel="Nome do paciente" style={s.input} value={f.name} onChangeText={set("name")} />
            <Text style={s.label}>Nascimento {ageFrom(patient.birth_date) !== null ? `(${ageFrom(patient.birth_date)} anos)` : ""}</Text>
            <TextInput accessibilityLabel="Data de nascimento do paciente" style={s.input} value={f.birth} onChangeText={(t) => set("birth")(mascaraData(t))} placeholder="DD/MM/AAAA" placeholderTextColor="#666" keyboardType="number-pad" maxLength={10} />
            <Text style={s.label}>Contato de emergência (nome)</Text>
            <TextInput accessibilityLabel="Nome do contato de emergência" style={s.input} value={f.emName} onChangeText={set("emName")} />
            <Text style={s.label}>Telefone</Text>
            <TextInput accessibilityLabel="Telefone do contato de emergência" style={s.input} value={f.emPhone} onChangeText={set("emPhone")} keyboardType="phone-pad" />
            <Text style={s.label}>E-mail</Text>
            <TextInput accessibilityLabel="E-mail do contato de emergência" style={s.input} value={f.emEmail} onChangeText={set("emEmail")} keyboardType="email-address" autoCapitalize="none" />
          </View>

          <Pressable accessibilityRole="button" style={[s.button, { paddingVertical: 18 }]} onPress={save} disabled={saving}>
            <Text style={s.buttonText}>{saving ? "Salvando..." : "Salvar metas"}</Text>
          </Pressable>
        </>
      )}
    </ScrollView>
  );
}
