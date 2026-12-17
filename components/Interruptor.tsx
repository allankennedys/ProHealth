import { Pressable, View } from "react-native";

/**
 * Interruptor liga/desliga acessível. Substitui o Switch do React Native porque, na web,
 * ele tem só 40×20 px de área de toque. Aqui a área é de no mínimo 48×48, o leitor de tela
 * anuncia "interruptor, ativado/desativado" e as cores têm contraste de 3:1 com o fundo branco.
 */
export default function Interruptor({
  value, onValueChange, accessibilityLabel, disabled,
}: { value: boolean; onValueChange: (v: boolean) => void; accessibilityLabel: string; disabled?: boolean }) {
  return (
    <Pressable
      accessibilityRole="switch"
      accessibilityLabel={accessibilityLabel}
      accessibilityState={{ checked: value, disabled: !!disabled }}
      disabled={disabled}
      onPress={() => onValueChange(!value)}
      style={{ minWidth: 56, minHeight: 48, alignItems: "center", justifyContent: "center", opacity: disabled ? 0.5 : 1 }}
    >
      <View style={{
        width: 48, height: 28, borderRadius: 14, padding: 3,
        backgroundColor: value ? "#0B7285" : "#767676",
        alignItems: value ? "flex-end" : "flex-start",
      }}>
        <View style={{ width: 22, height: 22, borderRadius: 11, backgroundColor: "#fff" }} />
      </View>
    </Pressable>
  );
}
