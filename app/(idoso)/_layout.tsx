import ReminderWatcher from "@/components/ReminderWatcher";
import { useSession } from "@/lib/session";
import { MaterialCommunityIcons } from "@expo/vector-icons";
import { rotuloCabeNaAba } from "@/lib/ui";
import { Redirect, Tabs } from "expo-router";
import { useWindowDimensions } from "react-native";

export default function IdosoLayout() {
  const { session, profile, loading } = useSession();
  const { width, fontScale } = useWindowDimensions();
  if (loading) return null;
  if (!session) return <Redirect href="/(auth)/login" />;
  if (profile?.role === "familiar") return <Redirect href="/(familiar)" />;

  const icon = (name: keyof typeof MaterialCommunityIcons.glyphMap) =>
    function TabIcon({ color }: { color: string }) {
      return <MaterialCommunityIcons name={name} size={32} color={color} />;
    };

  return (
    <>
      <ReminderWatcher />
      <Tabs screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: "#0B6577", tabBarInactiveTintColor: "#555",
        tabBarLabelStyle: { fontSize: 15, fontWeight: "700" },
        tabBarShowLabel: rotuloCabeNaAba(width, 4, fontScale, "Histórico".length, 15),
        tabBarStyle: { height: 74, paddingTop: 6, paddingBottom: 8 },
      }}>
        <Tabs.Screen name="index" options={{ title: "Início", tabBarAccessibilityLabel: "Início", tabBarIcon: icon("home") }} />
        <Tabs.Screen name="historico" options={{ title: "Histórico", tabBarAccessibilityLabel: "Histórico", tabBarIcon: icon("chart-line") }} />
        <Tabs.Screen name="remedios" options={{ title: "Remédios", tabBarAccessibilityLabel: "Remédios", tabBarIcon: icon("pill") }} />
        <Tabs.Screen name="perfil" options={{ title: "Eu", tabBarAccessibilityLabel: "Eu", tabBarIcon: icon("account") }} />
      </Tabs>
    </>
  );
}
