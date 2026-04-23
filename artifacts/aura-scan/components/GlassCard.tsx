import React from "react";
import { StyleSheet, View, ViewProps } from "react-native";

import { useColors } from "@/hooks/useColors";

interface Props extends ViewProps {
  children: React.ReactNode;
  padded?: boolean;
}

export function GlassCard({ children, padded = true, style, ...rest }: Props) {
  const colors = useColors();
  return (
    <View
      {...rest}
      style={[
        styles.card,
        {
          backgroundColor: colors.royalSurface,
          borderColor: colors.glassStrokeSoft,
        },
        padded && styles.padding,
        style,
      ]}
    >
      <View
        pointerEvents="none"
        style={[
          styles.topHighlight,
          { backgroundColor: "rgba(255,255,255,0.05)" },
        ]}
      />
      {children}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: 18,
    borderWidth: StyleSheet.hairlineWidth,
    overflow: "hidden",
  },
  padding: {
    padding: 18,
  },
  topHighlight: {
    position: "absolute",
    top: 0,
    left: 0,
    right: 0,
    height: 1,
  },
});
