import React from "react";
import { StyleSheet, Text, TextInput, TextInputProps, View } from "react-native";

import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/context/SettingsContext";

interface Props extends TextInputProps {
  label: string;
  labelAr?: string;
  error?: string;
}

export function FormField({ label, labelAr, error, style, ...rest }: Props) {
  const colors = useColors();
  const { isRTL } = useSettings();
  const [focused, setFocused] = React.useState(false);

  return (
    <View style={styles.wrap}>
      <View style={styles.labelRow}>
        <Text style={[styles.label, { color: colors.text }]}>{label}</Text>
        {labelAr && (
          <Text style={[styles.labelAr, { color: colors.textMuted }]}>
            {labelAr}
          </Text>
        )}
      </View>
      <View
        style={[
          styles.inputWrap,
          {
            borderColor: error
              ? colors.danger
              : focused
              ? colors.gold
              : colors.glassStrokeSoft,
            backgroundColor: colors.royalSurfaceHigh,
          },
        ]}
      >
        <TextInput
          {...rest}
          onFocus={(e) => {
            setFocused(true);
            rest.onFocus?.(e);
          }}
          onBlur={(e) => {
            setFocused(false);
            rest.onBlur?.(e);
          }}
          placeholderTextColor={colors.textSubtle}
          style={[
            styles.input,
            {
              color: colors.text,
              textAlign: isRTL ? "right" : "left",
            },
            style,
          ]}
        />
      </View>
      {error ? (
        <Text style={[styles.error, { color: colors.danger }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { marginBottom: 14 },
  labelRow: {
    flexDirection: "row",
    justifyContent: "space-between",
    marginBottom: 6,
  },
  label: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.5,
  },
  labelAr: {
    fontFamily: "Inter_400Regular",
    fontSize: 11,
  },
  inputWrap: {
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    height: 46,
    justifyContent: "center",
  },
  input: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    padding: 0,
  },
  error: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    marginTop: 4,
  },
});
