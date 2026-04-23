import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { Tabs } from "expo-router";
import React from "react";
import { Platform, StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

function TabIcon({
  name,
  color,
  focused,
  pack = "feather",
}: {
  name: string;
  color: string;
  focused: boolean;
  pack?: "feather" | "mci";
}) {
  const colors = useColors();
  return (
    <View style={styles.iconWrap}>
      {focused && (
        <View
          style={[
            styles.glow,
            { backgroundColor: colors.goldGlow, shadowColor: colors.gold },
          ]}
        />
      )}
      {pack === "feather" ? (
        <Feather name={name as never} size={22} color={color} />
      ) : (
        <MaterialCommunityIcons
          name={name as never}
          size={22}
          color={color}
        />
      )}
      {focused && (
        <View style={[styles.dot, { backgroundColor: colors.gold }]} />
      )}
    </View>
  );
}

export default function TabLayout() {
  const colors = useColors();
  const isWeb = Platform.OS === "web";

  return (
    <Tabs
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: colors.gold,
        tabBarInactiveTintColor: colors.textSubtle,
        tabBarLabelStyle: {
          fontFamily: "Inter_600SemiBold",
          fontSize: 10,
          letterSpacing: 1.2,
          textTransform: "uppercase",
          marginTop: 2,
        },
        tabBarStyle: {
          backgroundColor: colors.royalDeep,
          borderTopColor: colors.glassStrokeSoft,
          borderTopWidth: StyleSheet.hairlineWidth,
          height: isWeb ? 84 : 72,
          paddingTop: 8,
          paddingBottom: isWeb ? 34 : 12,
          elevation: 0,
        },
      }}
    >
      <Tabs.Screen
        name="index"
        options={{
          title: "Scan",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon
              name="line-scan"
              color={color}
              focused={focused}
              pack="mci"
            />
          ),
        }}
      />
      <Tabs.Screen
        name="generate"
        options={{
          title: "Generate",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="plus-square" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="history"
        options={{
          title: "History",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="rotate-ccw" color={color} focused={focused} />
          ),
        }}
      />
      <Tabs.Screen
        name="settings"
        options={{
          title: "Settings",
          tabBarIcon: ({ color, focused }) => (
            <TabIcon name="settings" color={color} focused={focused} />
          ),
        }}
      />
    </Tabs>
  );
}

const styles = StyleSheet.create({
  iconWrap: {
    alignItems: "center",
    justifyContent: "center",
    width: 44,
    height: 28,
  },
  glow: {
    position: "absolute",
    width: 44,
    height: 44,
    borderRadius: 22,
    opacity: 0.7,
    shadowOpacity: 0.6,
    shadowRadius: 12,
    shadowOffset: { width: 0, height: 0 },
  },
  dot: {
    position: "absolute",
    bottom: -6,
    width: 4,
    height: 4,
    borderRadius: 2,
  },
});
