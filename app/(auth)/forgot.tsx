import { useRepos } from "@/lib/di";
import { notify } from "@/lib/ui";
import { router } from "expo-router";
import { useState } from "react";
import {
  StyleSheet,
  Text,
  TextInput,
  TouchableOpacity,
  View,
} from "react-native";

export default function ForgotPassword() {
  const { auth } = useRepos();
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [sent, setSent] = useState(false);

  const handleSendResetEmail = async () => {
    if (!email.trim()) {
      notify("Erro", "Por favor, insira seu e-mail.");
      return;
    }

    setLoading(true);
    const r = await auth.recuperarSenha(email.trim(), "prohealth://reset-password");

    setLoading(false);

    if (r.erro) {
      notify("Erro", "Não foi possível enviar o e-mail. Verifique o endereço e tente novamente.");
    } else {
      setSent(true);
    }
  };

  if (sent) {
    return (
      <View style={styles.container}>
        <Text style={styles.title}>Verifique sua caixa de entrada</Text>
        <Text style={styles.message}>
          Enviamos um link para redefinir sua senha para: {"\n"}
          <Text style={{ fontWeight: "bold" }}>{email}</Text>
        </Text>
        <TouchableOpacity accessibilityRole="button"
          style={styles.button}
          onPress={() => router.replace("/(auth)/login")}
        >
          <Text style={styles.buttonText}>Voltar para o login</Text>
        </TouchableOpacity>
      </View>
    );
  }

  return (
    <View style={styles.container}>
      <Text style={styles.title}>Esqueceu sua senha?</Text>
      <Text style={styles.message}>
        Digite seu e-mail e enviaremos um link para redefinir sua senha.
      </Text>

      <TextInput
        style={styles.input}
        placeholder="seu@email.com"
        accessibilityLabel="E-mail"
        value={email}
        onChangeText={setEmail}
        keyboardType="email-address"
        autoCapitalize="none"
      />

      <TouchableOpacity accessibilityRole="button"
        style={[styles.button, { opacity: loading ? 0.7 : 1 }]}
        onPress={handleSendResetEmail}
        disabled={loading}
      >
        <Text style={styles.buttonText}>
          {loading ? "Enviando..." : "Enviar link"}
        </Text>
      </TouchableOpacity>

      <TouchableOpacity accessibilityRole="button" onPress={() => router.back()}>
        <Text style={styles.link}>Voltar para o login</Text>
      </TouchableOpacity>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: "white",
    justifyContent: "center",
    paddingHorizontal: 30,
  },
  title: {
    fontSize: 22,
    fontWeight: "600",
    textAlign: "center",
    marginBottom: 12,
    color: "#333",
  },
  message: {
    fontSize: 16,
    color: "#666",
    textAlign: "center",
    marginBottom: 30,
    lineHeight: 22,
  },
  input: {
    backgroundColor: "#E9E9E9",
    padding: 14,
    borderRadius: 6,
    fontSize: 16,
    marginBottom: 20,
  },
  button: {
    backgroundColor: "#1FB9C9",
    padding: 16,
    borderRadius: 30,
    alignItems: "center",
  },
  buttonText: {
    color: "white",
    fontSize: 18,
    fontWeight: "600",
  },
  link: {
    color: "#1FB9C9",
    textAlign: "center",
    marginTop: 20,
    fontSize: 15,
  },
});