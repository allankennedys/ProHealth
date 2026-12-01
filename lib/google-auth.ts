import * as Linking from "expo-linking";
import * as WebBrowser from "expo-web-browser";
import { Platform } from "react-native";
import type { AutenticacaoServico } from "./data/contratos";

export const googleLoginAvailable = Platform.OS !== "web";

export async function signInWithGoogle(auth: AutenticacaoServico) {
  const redirecionar = Linking.createURL("auth-callback");
  return auth.entrarComGoogle(redirecionar, async (url) => {
    const r = await WebBrowser.openAuthSessionAsync(url, redirecionar);
    return r.type === "success" ? r.url : null;
  });
}
