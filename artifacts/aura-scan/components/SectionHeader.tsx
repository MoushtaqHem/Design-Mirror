import { Feather } from "@expo/vector-icons";
import React from "react";
import { StyleSheet, Text, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export function SectionHeader({
  icon,
  title,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  title: string;
}) {
  const colors = useColors();
  return (
    <View style={styles.row}>
      <Feather name={icon} size={18} color={colors.gold} />
      <Text style={[styles.title, { color: colors.text }]}>{title}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginBottom: 14,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 17,
  },
});
