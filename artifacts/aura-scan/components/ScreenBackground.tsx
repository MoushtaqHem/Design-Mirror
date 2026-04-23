import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import { StyleSheet, View } from "react-native";

import { useColors } from "@/hooks/useColors";

export function ScreenBackground({ children }: { children: React.ReactNode }) {
  const colors = useColors();
  return (
    <View style={[styles.root, { backgroundColor: colors.royalDeep }]}>
      <LinearGradient
        colors={[colors.royalDeep, colors.royalBase, colors.royalDeep]}
        start={{ x: 0.2, y: 0 }}
        end={{ x: 0.8, y: 1 }}
        style={StyleSheet.absoluteFill}
      />
      <View
        pointerEvents="none"
        style={[
          styles.glowOrb,
          {
            backgroundColor: colors.gold,
            shadowColor: colors.gold,
          },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1 },
  glowOrb: {
    position: "absolute",
    top: -120,
    right: -100,
    width: 260,
    height: 260,
    borderRadius: 130,
    opacity: 0.06,
    shadowOpacity: 0.5,
    shadowRadius: 80,
  },
});
