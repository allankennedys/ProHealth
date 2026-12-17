import { googleLoginAvailable, signInWithGoogle } from "@/lib/google-auth";
import InstalarApp from "@/components/InstalarApp";
import CampoSenha from "@/components/CampoSenha";
import { isValidPin, pinToPassword } from "@/lib/health";
import { s } from "@/lib/styles";
import { useRepos } from "@/lib/di";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { router } from "expo-router";
import { useEffect, useState } from "react";
import { Image, Pressable, ScrollView, Text, TextInput, View } from "react-native";

const LAST_EMAIL = "prohealth:last-email";

export default function Login() {
  const { auth } = useRepos();
  const [mode, setMode] = useState<"pin" | "senha">("pin");
  const [email, setEmail] = useState("");
  const [secret, setSecret] = useState("");
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState("");
  const [needsConfirm, setNeedsConfirm] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(LAST_EMAIL).then((v) => v && setEmail(v));
  }, []);

  async function handleLogin() {
    setErrorMsg("");
    if (!email.trim()) return setErrorMsg("Digite seu e-mail.");
    if (mode === "pin" && !isValidPin(secret)) return setErrorMsg("O PIN tem 4 números.");
    if (mode === "senha" && !secret) return setErrorMsg("Digite sua senha.");

    setLoading(true);
    const r = await auth.entrar(email.trim(), mode === "pin" ? pinToPassword(secret) : secret);
    setLoading(false);

    if (r.erro) {
      if (r.codigo === "email_not_confirmed") {
        setNeedsConfirm(true);
        setErrorMsg("Seu e-mail ainda não foi confirmado. Abra a mensagem que enviamos e toque no link.");
        return;
      }
      setNeedsConfirm(false);
      setErrorMsg(mode === "pin" ? "E-mail ou PIN incorretos." : "E-mail ou senha incorretos.");
      return;
    }
    await AsyncStorage.setItem(LAST_EMAIL, email.trim());
    router.replace("/");
  }

  async function resendConfirmation() {
    const r = await auth.reenviarConfirmacao(email.trim());
    setErrorMsg(r.erro ? "Não foi possível reenviar agora. Tente em alguns minutos." : "E-mail de confirmação reenviado.");
  }

  async function handleGoogle() {
    setErrorMsg("");
    setLoading(true);
    const r = await signInWithGoogle(auth);
    setLoading(false);
    if (r.erro) return setErrorMsg(r.erro);
    if (!r.cancelado) router.replace("/");
  }

  const big = mode === "pin";

  return (
    <ScrollView contentContainerStyle={{ flexGrow: 1, justifyContent: "center", padding: 30, backgroundColor: "white" }}>
      <View style={{ width: "100%", maxWidth: 440, alignSelf: "center" }}>
        <Image source={require("../../assets/images/logol.png")} style={{ width: 90, height: 90, alignSelf: "center", marginBottom: 24 }} resizeMode="contain" />

        <View style={{ flexDirection: "row", flexWrap: "wrap", gap: 8, justifyContent: "center", marginBottom: 20 }}>
          {(["pin", "senha"] as const).map((m) => (
            <Pressable accessibilityRole="button" accessibilityState={{ selected: mode === m }} key={m} onPress={() => { setMode(m); setSecret(""); setErrorMsg(""); }}
              style={[s.chip, mode === m && s.chipActive]}>
              <Text style={{ color: mode === m ? "#fff" : "#333", fontWeight: "700" }}>
                {m === "pin" ? "Entrar com PIN" : "Entrar com senha"}
              </Text>
            </Pressable>
          ))}
        </View>

        <Text style={s.label}>E-mail</Text>
        <TextInput style={s.input} accessibilityLabel="E-mail" keyboardType="email-address" autoCapitalize="none" value={email} onChangeText={setEmail} />

        <Text style={s.label}>{big ? "PIN (4 números)" : "Senha"}</Text>
        <CampoSenha
          key={mode}
          tipo={big ? "pin" : "senha"}
          accessibilityLabel={big ? "PIN de 4 números" : "Senha"}
          style={[s.input, big && { fontSize: 32, letterSpacing: 18, textAlign: "center" }]}
          value={secret}
          onChangeText={(t) => setSecret(big ? t.replace(/\D/g, "").slice(0, 4) : t)}
          keyboardType={big ? "number-pad" : "default"}
          maxLength={big ? 4 : undefined}
          onSubmitEditing={handleLogin}
        />

        {errorMsg !== "" && <Text style={{ color: "#A91E1F", marginTop: 12, fontSize: 16 }}>{errorMsg}</Text>}

        {needsConfirm && (
          <Pressable accessibilityRole="button" onPress={resendConfirmation} style={s.link}>
            <Text style={{ color: "#0B7285", marginTop: 8, fontSize: 16, fontWeight: "700" }}>Reenviar e-mail de confirmação</Text>
          </Pressable>
        )}

        <Pressable accessibilityRole="button" style={[s.button, { marginTop: 28, paddingVertical: 20 }]} disabled={loading} onPress={handleLogin}>
          <Text style={[s.buttonText, { fontSize: 22 }]}>{loading ? "Entrando..." : "Entrar"}</Text>
        </Pressable>

        {googleLoginAvailable && (
          <Pressable accessibilityRole="button" accessibilityLabel="Entrar com Google" disabled={loading} onPress={handleGoogle}
            style={[s.buttonGhost, { marginTop: 14, paddingVertical: 16 }]}>
            <Text style={{ textAlign: "center", fontWeight: "700", fontSize: 18, color: "#333" }}>Entrar com Google</Text>
          </Pressable>
        )}

        {!big && (
          <Pressable accessibilityRole="button" onPress={() => router.push("/(auth)/forgot")} style={s.link}>
            <Text style={{ color: "#0B7285", textAlign: "center", marginTop: 18, fontSize: 15 }}>Esqueci minha senha</Text>
          </Pressable>
        )}
        <Pressable accessibilityRole="button" onPress={() => router.push("/(auth)/register")} style={s.link}>
          <Text style={{ color: "#0B7285", textAlign: "center", marginTop: 16, fontSize: 17 }}>Criar nova conta</Text>
        </Pressable>
        <InstalarApp />
      </View>
    </ScrollView>
  );
}
