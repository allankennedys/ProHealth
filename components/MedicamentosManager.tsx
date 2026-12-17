import TimeField from "@/components/TimeField";
import type { Medicamento } from "@/lib/data/contratos";
import { validarMedicamento } from "@/lib/domain/medicao";
import { isValidTime } from "@/lib/health";
import { emitRemindersChanged } from "@/lib/reminders";
import { s } from "@/lib/styles";
import { confirmAction, notify } from "@/lib/ui";
import { useMedicamentos } from "@/lib/viewmodels/medicamentos";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useEffect, useState } from "react";
import { ActivityIndicator, Pressable, ScrollView, Text, TextInput, View } from "react-native";

export default function MedicamentosManager({ patientId, big = false }: { patientId: string; big?: boolean }) {
  const vm = useMedicamentos(patientId);
  const [nome, setNome] = useState("");
  const [dosagem, setDosagem] = useState("");
  const [horario, setHorario] = useState("");
  const [saving, setSaving] = useState(false);
  const [addingFor, setAddingFor] = useState<string | null>(null);
  const [newTime, setNewTime] = useState("");
  const [editando, setEditando] = useState<string | null>(null);
  const [editNome, setEditNome] = useState("");
  const [editDosagem, setEditDosagem] = useState("");
  const fs = big ? 20 : 16;

  useEffect(() => { if (!vm.loading) emitRemindersChanged(); }, [vm.itens, vm.loading]);

  async function add() {
    const invalido = validarMedicamento(nome, horario, isValidTime);
    if (invalido) return notify("Confira os dados", invalido);
    setSaving(true);
    const erro = await vm.criar(nome.trim(), dosagem.trim() || null, horario);
    setSaving(false);
    if (erro) return notify("Erro", erro);
    setNome(""); setDosagem(""); setHorario("");
  }

  async function addTime(medId: string) {
    if (!isValidTime(newTime)) return notify("Horário inválido", "Use HH:MM, por exemplo 14:30.");
    const erro = await vm.adicionarHorario(medId, newTime);
    if (erro) return notify("Erro", erro);
    setAddingFor(null); setNewTime("");
  }

  async function removeTime(id: string) {
    const erro = await vm.removerHorario(id);
    if (erro) notify("Erro", erro);
  }

  async function removeMed(m: Medicamento) {
    if (!(await confirmAction("Excluir remédio", `Excluir ${m.nome} e seus horários?`, "Excluir"))) return;
    const erro = await vm.excluir(m.id);
    if (erro) notify("Erro", erro);
  }

  function comecarEdicao(m: Medicamento) {
    setEditando(m.id);
    setEditNome(m.nome);
    setEditDosagem(m.dosagem ?? "");
  }

  async function salvarEdicao(id: string) {
    if (!editNome.trim()) return notify("Confira os dados", "Falta o nome do remédio");
    const erro = await vm.editar(id, editNome.trim(), editDosagem.trim() || null);
    if (erro) return notify("Erro", erro);
    setEditando(null);
  }

  const meds = vm.itens;
  const loading = vm.loading;

  return (
    <ScrollView contentContainerStyle={[s.content, { padding: 0 }]}>
      {loading && <ActivityIndicator size="large" color="#0B7285" />}
      {!loading && vm.erro && (
        <View style={[s.card, { backgroundColor: "#FDE8E8" }]}>
          <Text style={{ color: "#B00020", fontSize: fs }}>{vm.erro}</Text>
          <Pressable accessibilityRole="button" style={{ minHeight: 48, justifyContent: "center" }} onPress={vm.carregar}>
            <Text style={{ color: "#0B6E7F", fontWeight: "700", fontSize: fs }}>Tentar novamente</Text>
          </Pressable>
        </View>
      )}
      {!loading && !vm.erro && meds.length === 0 && <Text style={{ fontSize: fs, color: "#555" }}>Nenhum remédio cadastrado.</Text>}

      {meds.map((m) => (
        <View key={m.id} style={s.card}>
          <View style={[s.rowBetween, { flexWrap: "wrap" }]}>
            {editando === m.id ? (
              <View style={{ flex: 1, gap: 8 }}>
                <TextInput style={[s.input, { fontSize: fs }]} value={editNome} onChangeText={setEditNome} accessibilityLabel="Nome do remédio" />
                <TextInput style={[s.input, { fontSize: fs }]} value={editDosagem} onChangeText={setEditDosagem} accessibilityLabel="Dosagem" />
                <View style={s.row}>
                  <Pressable accessibilityRole="button" onPress={() => salvarEdicao(m.id)} style={[s.chip, s.chipActive, { minHeight: 48, justifyContent: "center" }]}><Text style={{ color: "#fff", fontWeight: "700", fontSize: fs }}>Salvar</Text></Pressable>
                  <Pressable accessibilityRole="button" onPress={() => setEditando(null)} style={{ minHeight: 48, justifyContent: "center" }}><Text style={{ fontSize: fs }}>Cancelar</Text></Pressable>
                </View>
              </View>
            ) : (
              <>
                <Text style={{ fontSize: fs + 4, fontWeight: "800", flex: 1, minWidth: 100 }}>
                  {m.nome}{m.dosagem ? <Text style={{ fontWeight: "400" }}>  {m.dosagem}</Text> : null}
                </Text>
                <View style={{ flexDirection: "row" }}>
                  <Pressable accessibilityRole="button" onPress={() => comecarEdicao(m)} accessibilityLabel={`Editar ${m.nome}`} style={{ minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" }}>
                    <MaterialCommunityIcons name="pencil-outline" size={28} color="#0B6E7F" />
                  </Pressable>
                  <Pressable accessibilityRole="button" onPress={() => removeMed(m)} accessibilityLabel={`Excluir ${m.nome}`} style={{ minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" }}>
                    <MaterialCommunityIcons name="trash-can-outline" size={30} color="#B00020" />
                  </Pressable>
                </View>
              </>
            )}
          </View>
          <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 10, alignItems: "center" }}>
            {m.lembretes.map((l) => (
              <Pressable accessibilityRole="button" accessibilityLabel={`Remover lembrete das ${String(l.horario).slice(0, 5)}`} key={l.id} onPress={() => removeTime(l.id)} style={[s.chip, { flexDirection: "row", gap: 6, alignItems: "center", backgroundColor: "#E7F7FF" }]}>
                <MaterialCommunityIcons name="alarm" size={fs + 2} color="#0B6577" />
                <Text style={{ fontSize: fs + 2, fontWeight: "700" }}>{String(l.horario).slice(0, 5)}</Text>
                <MaterialCommunityIcons name="close" size={16} color="#666" />
              </Pressable>
            ))}
            {addingFor === m.id ? (
              <View style={[s.row, { flexWrap: "wrap" }]}>
                <TimeField value={newTime} onChange={setNewTime} label={`Novo lembrete para ${m.nome}`} />
                <Pressable accessibilityRole="button" onPress={() => addTime(m.id)} style={[s.chip, s.chipActive]}><Text style={{ color: "#fff", fontWeight: "700", fontSize: fs }}>Salvar</Text></Pressable>
                <Pressable accessibilityRole="button" accessibilityLabel="Cancelar" onPress={() => setAddingFor(null)} style={{ minWidth: 48, minHeight: 48, alignItems: "center", justifyContent: "center" }}><MaterialCommunityIcons name="close" size={24} color="#666" /></Pressable>
              </View>
            ) : (
              <Pressable accessibilityRole="button" onPress={() => { setAddingFor(m.id); setNewTime(""); }} style={[s.chip, { backgroundColor: "#fff", borderWidth: 1, borderColor: "#0B7285" }]}>
                <Text style={{ color: "#0B7285", fontWeight: "700", fontSize: fs }}>+ horário</Text>
              </Pressable>
            )}
          </View>
        </View>
      ))}

      <View style={s.card}>
        <Text style={s.h2}>Cadastrar remédio</Text>
        <Text style={s.label}>Nome</Text>
        <TextInput style={[s.input, { fontSize: fs }]} value={nome} onChangeText={setNome} placeholder="Ex.: Losartana" placeholderTextColor="#666" accessibilityLabel="Nome do remédio" />
        <Text style={s.label}>Dosagem</Text>
        <TextInput style={[s.input, { fontSize: fs }]} value={dosagem} onChangeText={setDosagem} placeholder="Ex.: 50 mg" placeholderTextColor="#666" accessibilityLabel="Dosagem" />
        <Text style={s.label}>Horário</Text>
        <TimeField value={horario} onChange={setHorario} label="Horário do lembrete" />
        <Pressable accessibilityRole="button" style={[s.button, { marginTop: 12 }]} onPress={add} disabled={saving}>
          <Text style={s.buttonText}>{saving ? "Salvando..." : "Cadastrar"}</Text>
        </Pressable>
      </View>
    </ScrollView>
  );
}
