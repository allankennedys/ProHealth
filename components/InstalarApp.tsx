import { useEffect, useState } from "react";
import { Platform, Pressable, Text } from "react-native";
import { aoMudarInstalacao, instalar, podeInstalar } from "@/lib/instalacao";
import { s } from "@/lib/styles";

/** Botão que só aparece quando o navegador oferece a instalação do ProHealth na tela inicial. */
export default function InstalarApp({ fs = 17 }: { fs?: number }) {
  const [pode, setPode] = useState(podeInstalar);
  useEffect(() => aoMudarInstalacao(() => setPode(podeInstalar())), []);
  if (Platform.OS !== "web" || !pode) return null;
  return (
    <Pressable accessibilityRole="button" style={[s.buttonGhost, { marginTop: 14 }]} onPress={instalar}>
      <Text style={[s.buttonGhostText, { fontSize: fs }]}>Instalar o ProHealth neste aparelho</Text>
    </Pressable>
  );
}
