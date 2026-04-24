import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import { LinearGradient } from "expo-linear-gradient";
import React from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Switch,
  Text,
  View,
} from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { GlassCard } from "@/components/GlassCard";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useHistory } from "@/context/HistoryContext";
import { useSettings } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";

export default function SettingsScreen() {
  const colors = useColors();
  const { t, scannerFeedback, setScannerFeedback } = useSettings();
  const { items, clear } = useHistory();
  const itemCount = items.length;

  const notify = (msg: string) => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.alert(msg);
    } else {
      Alert.alert(msg);
    }
  };

  const doClear = async () => {
    await clear();
    notify(t("historyClearedToast"));
  };

  const confirmClear = () => {
    if (itemCount === 0) {
      notify(t("historyEmptyHint"));
      return;
    }
    const message = t("confirmClearMessage").replace("{count}", String(itemCount));
    if (Platform.OS === "web") {
      if (typeof window !== "undefined" && window.confirm(`${t("confirmClear")}\n\n${message}`)) {
        doClear();
      }
      return;
    }
    Alert.alert(t("confirmClear"), message, [
      { text: t("cancel"), style: "cancel" },
      { text: t("deleteAll"), style: "destructive", onPress: doClear },
    ]);
  };

  return (
    <ScreenBackground>
      <AppHeader
        title={t("prestigeScanner")}
        rightIcon={null}
        rightAvatar={
          <View style={[styles.avatar, { borderColor: colors.gold }]}>
            <Feather name="user" size={16} color={colors.gold} />
          </View>
        }
      />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile card */}
        <GlassCard>
          <View style={styles.profileWrap}>
            <View
              style={[
                styles.profileAvatar,
                {
                  borderColor: colors.gold,
                  shadowColor: colors.gold,
                  backgroundColor: colors.royalSurfaceHigh,
                },
              ]}
            >
              <Feather name="user" size={36} color={colors.gold} />
            </View>
            <Text style={[styles.profileName, { color: colors.text }]}>
              Alexander Sterling
            </Text>
            <Text style={[styles.profileEmail, { color: colors.textMuted }]}>
              a.sterling@auraholdings.com
            </Text>
            <View
              style={[
                styles.eliteChip,
                {
                  borderColor: colors.gold,
                  backgroundColor: colors.glassFill,
                },
              ]}
            >
              <MaterialCommunityIcons
                name="crown"
                size={14}
                color={colors.gold}
              />
              <Text style={[styles.eliteText, { color: colors.gold }]}>
                {t("eliteMember")}
              </Text>
            </View>
          </View>
        </GlassCard>

        <SectionTitle title="ACCOUNT" titleAr="الحساب" />
        <GlassCard padded={false}>
          <SettingsRow
            icon="user"
            label={t("editProfile")}
          />
          <Divider />
          <SettingsRow icon="shield" label={t("securityPassword")} />
        </GlassCard>

        <SectionTitle title="GENERAL" titleAr="عام" />
        <GlassCard padded={false}>
          <LanguageRow />
          <Divider />
          <SettingsRow
            icon="droplet"
            label={t("appTheme")}
            trailing={
              <Text
                style={{
                  color: colors.textMuted,
                  fontFamily: "Inter_500Medium",
                  fontSize: 13,
                }}
              >
                {t("dark")}
              </Text>
            }
            arrow
          />
          <Divider />
          <SettingsRow
            icon="zap"
            label={t("scannerFeedback")}
            trailing={
              <Switch
                value={scannerFeedback}
                onValueChange={setScannerFeedback}
                trackColor={{
                  false: colors.glassStrokeSoft,
                  true: colors.gold,
                }}
                thumbColor={
                  Platform.OS === "android"
                    ? colors.royalDeep
                    : undefined
                }
              />
            }
          />
        </GlassCard>

        <SectionTitle title="HISTORY & PRIVACY" titleAr="التاريخ والخصوصية" />
        <GlassCard padded={false}>
          <SettingsRow
            icon="trash-2"
            label={t("clearHistory")}
            danger
            onPress={confirmClear}
            trailing={
              <View
                style={[
                  styles.countPill,
                  {
                    borderColor:
                      itemCount > 0 ? colors.danger : colors.glassStrokeSoft,
                    backgroundColor: colors.glassFill,
                  },
                ]}
              >
                <Text
                  style={[
                    styles.countPillText,
                    {
                      color: itemCount > 0 ? colors.danger : colors.textSubtle,
                    },
                  ]}
                >
                  {itemCount} {t("itemsLabel")}
                </Text>
              </View>
            }
          />
          <Divider />
          <SettingsRow icon="shield" label={t("privacyPolicy")} arrow />
        </GlassCard>

        <SectionTitle title="SUPPORT" titleAr="الدعم" />
        <GlassCard padded={false}>
          <SettingsRow icon="help-circle" label={t("helpCenter")} arrow />
          <Divider />
          <SettingsRow
            icon="info"
            label={t("aboutApp")}
            trailing={
              <Text
                style={{
                  color: colors.textMuted,
                  fontFamily: "Inter_500Medium",
                  fontSize: 13,
                }}
              >
                v2.4.1
              </Text>
            }
          />
        </GlassCard>

        <View style={{ height: 30 }} />
      </ScrollView>
    </ScreenBackground>
  );
}

function SectionTitle({ title, titleAr }: { title: string; titleAr: string }) {
  const colors = useColors();
  return (
    <View style={styles.sectionTitleRow}>
      <Text style={[styles.sectionTitle, { color: colors.gold }]}>{title}</Text>
      <Text style={[styles.sectionTitleAr, { color: colors.textMuted }]}>
        {titleAr}
      </Text>
    </View>
  );
}

function Divider() {
  const colors = useColors();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.glassStrokeSoft,
        marginHorizontal: 16,
      }}
    />
  );
}

function SettingsRow({
  icon,
  label,
  trailing,
  arrow,
  danger,
  onPress,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  trailing?: React.ReactNode;
  arrow?: boolean;
  danger?: boolean;
  onPress?: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View
        style={[
          styles.rowIcon,
          {
            backgroundColor: colors.royalSurfaceHigh,
            borderColor: colors.glassStrokeSoft,
          },
        ]}
      >
        <Feather
          name={icon}
          size={16}
          color={danger ? colors.danger : colors.gold}
        />
      </View>
      <Text
        style={[
          styles.rowLabel,
          { color: danger ? colors.danger : colors.text },
        ]}
      >
        {label}
      </Text>
      <View style={{ marginLeft: "auto", flexDirection: "row", alignItems: "center", gap: 8 }}>
        {trailing}
        {(arrow || (!trailing && !danger)) && (
          <Feather name="chevron-right" size={18} color={colors.textSubtle} />
        )}
      </View>
    </Pressable>
  );
}

function LanguageRow() {
  const colors = useColors();
  const { t, toggleLanguage } = useSettings();
  return (
    <Pressable
      onPress={toggleLanguage}
      style={({ pressed }) => [styles.row, { opacity: pressed ? 0.75 : 1 }]}
    >
      <View
        style={[
          styles.rowIcon,
          {
            backgroundColor: colors.royalSurfaceHigh,
            borderColor: colors.glassStrokeSoft,
          },
        ]}
      >
        <Feather name="globe" size={16} color={colors.gold} />
      </View>
      <View>
        <Text style={[styles.rowLabel, { color: colors.text }]}>
          {t("language")}
        </Text>
        <Text
          style={{
            color: colors.textMuted,
            fontFamily: "Inter_500Medium",
            fontSize: 11,
            letterSpacing: 1,
            marginTop: 2,
          }}
        >
          {t("arabicEnglish")}
        </Text>
      </View>
      <Feather
        name="chevron-right"
        size={18}
        color={colors.textSubtle}
        style={{ marginLeft: "auto" }}
      />
    </Pressable>
  );
}

// Premium gradient (unused inline; kept simple via LinearGradient elsewhere)
export function _PremiumDecor() {
  const colors = useColors();
  return (
    <LinearGradient
      colors={[colors.gold, colors.goldDeep]}
      style={{ height: 1 }}
    />
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 16,
    paddingBottom: 30,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: 16,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  profileWrap: {
    alignItems: "center",
    paddingVertical: 6,
  },
  profileAvatar: {
    width: 88,
    height: 88,
    borderRadius: 44,
    borderWidth: 2,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.5,
    shadowRadius: 16,
    shadowOffset: { width: 0, height: 0 },
    marginBottom: 14,
  },
  profileName: {
    fontFamily: "Inter_700Bold",
    fontSize: 22,
  },
  profileEmail: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    marginTop: 4,
  },
  eliteChip: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    marginTop: 14,
    paddingHorizontal: 14,
    paddingVertical: 6,
    borderRadius: 999,
    borderWidth: 1,
  },
  eliteText: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1.5,
  },
  sectionTitleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    marginTop: 22,
    marginBottom: 10,
    paddingHorizontal: 4,
  },
  sectionTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.6,
  },
  sectionTitleAr: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
  },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 16,
    paddingVertical: 14,
  },
  rowIcon: {
    width: 36,
    height: 36,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  rowLabel: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  countPill: {
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 999,
    borderWidth: 1,
  },
  countPillText: {
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    letterSpacing: 0.8,
  },
});
