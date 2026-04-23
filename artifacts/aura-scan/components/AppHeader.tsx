import { MaterialCommunityIcons, Feather } from "@expo/vector-icons";
import React from "react";
import { Pressable, StyleSheet, Text, View } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/context/SettingsContext";

interface Props {
  title?: string;
  leftIcon?: "qrcode-scan" | "menu" | null;
  rightIcon?: "globe" | "more" | "avatar" | null;
  onRightPress?: () => void;
  onLeftPress?: () => void;
  rightAvatar?: React.ReactNode;
}

export function AppHeader({
  title,
  leftIcon = "qrcode-scan",
  rightIcon = "globe",
  onRightPress,
  onLeftPress,
  rightAvatar,
}: Props) {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t, toggleLanguage } = useSettings();

  const handleRight = () => {
    if (onRightPress) return onRightPress();
    if (rightIcon === "globe") toggleLanguage();
  };

  return (
    <View
      style={[
        styles.wrap,
        {
          paddingTop: insets.top + 8,
          borderBottomColor: colors.glassStrokeSoft,
          backgroundColor: colors.royalDeep,
        },
      ]}
    >
      <View style={styles.row}>
        <Pressable
          onPress={onLeftPress}
          style={styles.iconBtn}
          hitSlop={10}
          disabled={!onLeftPress}
        >
          {leftIcon === "qrcode-scan" ? (
            <MaterialCommunityIcons
              name="qrcode-scan"
              size={26}
              color={colors.gold}
            />
          ) : leftIcon === "menu" ? (
            <Feather name="menu" size={24} color={colors.gold} />
          ) : (
            <View style={styles.iconBtn} />
          )}
        </Pressable>

        <Text style={[styles.title, { color: colors.gold }]}>
          {title ?? t("auraScan")}
        </Text>

        <Pressable onPress={handleRight} style={styles.iconBtn} hitSlop={10}>
          {rightAvatar ? (
            rightAvatar
          ) : rightIcon === "globe" ? (
            <View
              style={[
                styles.globeWrap,
                { borderColor: colors.gold, backgroundColor: colors.glassFill },
              ]}
            >
              <Feather name="globe" size={16} color={colors.gold} />
            </View>
          ) : rightIcon === "more" ? (
            <Feather name="more-vertical" size={22} color={colors.text} />
          ) : (
            <View style={styles.iconBtn} />
          )}
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    height: 40,
  },
  iconBtn: {
    width: 40,
    height: 40,
    alignItems: "center",
    justifyContent: "center",
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 18,
    letterSpacing: 4,
  },
  globeWrap: {
    width: 30,
    height: 30,
    borderRadius: 15,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
});
