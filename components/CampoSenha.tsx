import { MaterialCommunityIcons } from "@expo/vector-icons";
import { useState } from "react";
import { Pressable, StyleSheet, TextInput, TextInputProps, View } from "react-native";

/**
 * Campo de senha ou PIN com o "olhinho" para mostrar ou esconder o que foi digitado.
 * Começa escondido. O botão tem área de toque de 48×48 e o leitor de tela anuncia
 * "Mostrar senha" ou "Ocultar senha" (ou PIN).
 */
export default function CampoSenha({ tipo = "senha", style, ...props }: TextInputProps & { tipo?: "senha" | "pin" }) {
  const [visivel, setVisivel] = useState(false);
  const nome = tipo === "pin" ? "PIN" : "senha";
  const centralizado = StyleSheet.flatten(style)?.textAlign === "center";
  return (
    <View style={{ justifyContent: "center" }}>
      <TextInput
        {...props}
        style={[style, { paddingRight: 56 }, centralizado && { paddingLeft: 56 }]}
        secureTextEntry={!visivel}
        autoCapitalize="none"
        autoCorrect={false}
      />
      <Pressable
        accessibilityRole="button"
        accessibilityLabel={`${visivel ? "Ocultar" : "Mostrar"} ${nome}`}
        onPress={() => setVisivel((v) => !v)}
        hitSlop={4}
        style={{ position: "absolute", right: 0, top: 0, bottom: 0, minWidth: 52, minHeight: 48, alignItems: "center", justifyContent: "center" }}
      >
        <MaterialCommunityIcons name={visivel ? "eye-off-outline" : "eye-outline"} size={26} color="#333" />
      </Pressable>
    </View>
  );
}
