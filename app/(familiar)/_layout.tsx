import { PatientsProvider } from "@/lib/patients";
import { useSession } from "@/lib/session";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { rotuloCabeNaAba } from "@/lib/ui";
import { Redirect, Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";

export default function FamiliarLayout() {
  const { session, profile, loading } = useSession();
  const { width, fontScale } = useWindowDimensions();
  if (loading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;
  if (profile?.role === "idoso") return <Redirect href="/(idoso)" />;

  const icon = (name: keyof typeof MaterialCommunityIcons.glyphMap) =>
    function TabIcon({ color }: { color: string }) {
      return <MaterialCommunityIcons name={name} size={26} color={color} />;
    };

  return (
    <PatientsProvider>
      <Tabs screenOptions={{
        headerShown: false, tabBarActiveTintColor: "#0B6577", tabBarInactiveTintColor: "#555",
        tabBarLabelStyle: { fontSize: 12 },
        tabBarStyle: { height: 64, paddingTop: 4, paddingBottom: 8 },
        tabBarShowLabel: rotuloCabeNaAba(width, 5, fontScale, "Relatório".length, 12),
      }}>
        <Tabs.Screen name="index" options={{ title: "Painel", tabBarAccessibilityLabel: "Painel", tabBarIcon: icon("view-dashboard") }} />
        <Tabs.Screen name="metas" options={{ title: "Metas", tabBarAccessibilityLabel: "Metas", tabBarIcon: icon("target") }} />
        <Tabs.Screen name="remedios" options={{ title: "Remédios", tabBarAccessibilityLabel: "Remédios", tabBarIcon: icon("pill") }} />
        <Tabs.Screen name="relatorio" options={{ title: "Relatório", tabBarAccessibilityLabel: "Relatório", tabBarIcon: icon("file-pdf-box") }} />
        <Tabs.Screen name="perfil" options={{ title: "Eu", tabBarAccessibilityLabel: "Eu", tabBarIcon: icon("account") }} />
      </Tabs>
    </PatientsProvider>
  );
}
