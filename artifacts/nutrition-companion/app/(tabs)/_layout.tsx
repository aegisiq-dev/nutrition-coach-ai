import { Feather } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import { Platform } from "react-native";

import { colors, fonts } from "@/theme";

type FeatherName = React.ComponentProps<typeof Feather>["name"];

const tabs: { name: string; title: string; icon: FeatherName }[] = [
  { name: "index", title: "Home", icon: "home" },
  { name: "meals", title: "Meals", icon: "book-open" },
  { name: "plan", title: "Diet Plan", icon: "calendar" },
  { name: "progress", title: "Progress", icon: "trending-up" },
  { name: "profile", title: "Profile", icon: "user" },
];

export default function TabsLayout() {
  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.forest,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: { fontFamily: fonts.bodyMedium, fontSize: 11 },
        tabBarStyle: {
          backgroundColor: colors.surface,
          borderTopColor: colors.border,
          ...(Platform.OS === "web" ? { height: 72, paddingBottom: 12, paddingTop: 8 } : null),
        },
      }}
    >
      {tabs.map((tab) => (
        <Tabs.Screen
          key={tab.name}
          name={tab.name}
          options={{
            title: tab.title,
            tabBarIcon: ({ color, size }) => <Feather name={tab.icon} size={size - 2} color={color} />,
          }}
        />
      ))}
    </Tabs>
  );
}
