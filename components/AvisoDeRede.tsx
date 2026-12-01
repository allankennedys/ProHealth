import { Text, View } from "react-native";
import { useRede } from "@/lib/rede";

export default function AvisoDeRede() {
  const { online, lenta, pendentes, doCache } = useRede();
  let texto: string | null = null;
  if (!online) texto = "Sem conexão. Você vê os últimos dados salvos";
  else if (lenta) texto = "Conexão lenta, aguarde um momento";
  else if (doCache) texto = "Mostrando dados salvos no aparelho";
  if (pendentes > 0) texto = `${texto ? `${texto}. ` : ""}${pendentes} registro${pendentes > 1 ? "s" : ""} aguardando envio`;
  if (!texto) return null;
  return (
    <View accessibilityRole="alert" accessibilityLiveRegion="polite" style={{ backgroundColor: "#5C4B00", paddingVertical: 8, paddingHorizontal: 16 }}>
      <Text style={{ color: "#FFFFFF", fontSize: 15, textAlign: "center" }}>{texto}</Text>
    </View>
  );
}
