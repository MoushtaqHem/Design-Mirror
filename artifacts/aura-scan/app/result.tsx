import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Clipboard from "expo-clipboard";
import * as Haptics from "expo-haptics";
import * as Linking from "expo-linking";
import { router, useLocalSearchParams } from "expo-router";
import React, { useMemo, useRef, useState } from "react";
import {
  Alert,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  View,
} from "react-native";
import QRCode from "react-native-qrcode-svg";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { GlassCard } from "@/components/GlassCard";
import { GoldButton } from "@/components/GoldButton";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useHistory } from "@/context/HistoryContext";
import { useSettings } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { detectQrType, parseVCard } from "@/utils/vcard";
import { parseWifi } from "@/utils/wifi";
import { saveContact } from "@/utils/saveContact";
import {
  exportVCardPdf,
  qrToBase64,
  saveQrAsJpg,
  saveQrAsPng,
} from "@/utils/export";

export default function ResultScreen() {
  const colors = useColors();
  const insets = useSafeAreaInsets();
  const { t } = useSettings();
  const { items } = useHistory();
  const { id } = useLocalSearchParams<{ id: string }>();
  const item = items.find((i) => i.id === id);

  const isGenerated = item?.kind === "generated";
  const type = useMemo(
    () => (item ? detectQrType(item.raw) : "text"),
    [item]
  );
  const vcard = useMemo(
    () => (type === "vcard" && item ? parseVCard(item.raw) : null),
    [type, item]
  );
  const wifi = useMemo(
    () => (type === "wifi" && item ? parseWifi(item.raw) : null),
    [type, item]
  );
  const [revealPassword, setRevealPassword] = useState(false);
  const [savingContact, setSavingContact] = useState(false);

  const notify = (title: string, body?: string) => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.alert(body ? `${title}\n\n${body}` : title);
    } else {
      Alert.alert(title, body);
    }
  };

  const handleSaveContact = async () => {
    if (!vcard) return;
    setSavingContact(true);
    try {
      const result = await saveContact(vcard);
      if (result.ok) {
        notify(
          result.mode === "added"
            ? t("contactSaved")
            : t("contactDownloaded")
        );
      } else if (result.reason === "permission") {
        notify(t("contactPermissionTitle"), t("contactPermissionBody"));
      } else {
        notify(t("contactSaveFailed"), result.message);
      }
    } finally {
      setSavingContact(false);
    }
  };

  const hiddenQrRef = useRef<{ toDataURL: (cb: (d: string) => void) => void } | null>(null);
  const [exporting, setExporting] = useState<null | "png" | "jpg" | "pdf">(null);

  // We can always export a QR + (optionally) a PDF as long as there is raw data.
  const canExport = !!item;

  const ensureBase64 = async (): Promise<string> => {
    // Wait briefly to make sure the hidden QR has rendered & ref attached.
    for (let i = 0; i < 30 && !hiddenQrRef.current; i++) {
      await new Promise((r) => setTimeout(r, 50));
    }
    return qrToBase64(hiddenQrRef.current);
  };

  const handleExport = async (kind: "png" | "jpg" | "pdf") => {
    if (!item) return;
    try {
      setExporting(kind);
      const png = await ensureBase64();
      const title = vcard
        ? `${vcard.firstName} ${vcard.lastName}`.trim() || item.title
        : item.title;
      if (kind === "png") await saveQrAsPng(png, title);
      else if (kind === "jpg") await saveQrAsJpg(png, title);
      else
        await exportVCardPdf({
          pngBase64: png,
          title,
          vcard,
          rawText: vcard ? undefined : item.raw,
        });
    } catch (e) {
      const msg = e instanceof Error ? e.message : String(e);
      if (Platform.OS === "web" && typeof window !== "undefined") {
        window.alert(`Export failed: ${msg}`);
      } else {
        Alert.alert("Export failed", msg);
      }
    } finally {
      setExporting(null);
    }
  };

  const copy = async (value: string) => {
    await Clipboard.setStringAsync(value);
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
  };

  const share = async () => {
    if (!item) return;
    try {
      await Share.share({ message: item.raw });
    } catch {
      // ignore
    }
  };

  const call = () => vcard?.mobile && Linking.openURL(`tel:${vcard.mobile}`);
  const email = () =>
    vcard?.email && Linking.openURL(`mailto:${vcard.email}`);
  const openWebsite = () =>
    vcard?.website &&
    Linking.openURL(
      vcard.website.startsWith("http") ? vcard.website : `https://${vcard.website}`
    );

  if (!item) {
    return (
      <ScreenBackground>
        <View style={[styles.empty, { paddingTop: insets.top + 60 }]}>
          <Text style={{ color: colors.text, fontFamily: "Inter_600SemiBold" }}>
            Not found
          </Text>
          <Pressable onPress={() => router.back()} style={{ marginTop: 14 }}>
            <Text style={{ color: colors.gold, fontFamily: "Inter_600SemiBold" }}>
              Go back
            </Text>
          </Pressable>
        </View>
      </ScreenBackground>
    );
  }

  return (
    <ScreenBackground>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + 8,
            borderBottomColor: colors.glassStrokeSoft,
          },
        ]}
      >
        <Pressable onPress={() => router.back()} hitSlop={10}>
          <Feather name="arrow-left" size={22} color={colors.text} />
        </Pressable>
        <Text style={[styles.headerTitle, { color: colors.gold }]}>
          {t("aurumScan")}
        </Text>
        <Pressable onPress={share} hitSlop={10}>
          <Feather name="more-vertical" size={22} color={colors.text} />
        </Pressable>
      </View>

      <ScrollView
        contentContainerStyle={[
          styles.content,
          { paddingBottom: insets.bottom + 120 },
        ]}
        showsVerticalScrollIndicator={false}
      >
        {/* Top card: QR (generated) or Avatar/identity (vcard scan) */}
        <GlassCard>
          {isGenerated && type === "vcard" ? (
            <View style={{ alignItems: "center" }}>
              <View
                style={[
                  styles.qrFrame,
                  {
                    backgroundColor: "#FFFFFF",
                    borderColor: colors.gold,
                    shadowColor: colors.gold,
                  },
                ]}
              >
                <QRCode
                  value={item.raw}
                  size={180}
                  color={colors.royalDeep}
                  backgroundColor="#FFFFFF"
                  logo={item.logoUri ? { uri: item.logoUri } : undefined}
                  logoSize={item.logoUri ? 44 : undefined}
                  logoBackgroundColor="#FFFFFF"
                  logoMargin={3}
                  logoBorderRadius={8}
                />
              </View>
              <Text style={[styles.cardName, { color: colors.text }]}>
                {vcard
                  ? `${vcard.firstName} ${vcard.lastName}`.trim()
                  : item.title}
              </Text>
              {vcard?.jobTitle ? (
                <Text style={[styles.cardJob, { color: colors.text }]}>
                  {vcard.jobTitle}
                </Text>
              ) : null}
              {vcard?.companyName ? (
                <Text style={[styles.cardCompany, { color: colors.gold }]}>
                  {vcard.companyName.toUpperCase()}
                </Text>
              ) : null}
            </View>
          ) : type === "vcard" && vcard ? (
            <View style={{ alignItems: "center" }}>
              <View
                style={[
                  styles.avatarRing,
                  {
                    borderColor: colors.gold,
                    shadowColor: colors.gold,
                    backgroundColor: colors.royalSurfaceHigh,
                  },
                ]}
              >
                <Feather name="user" size={56} color={colors.gold} />
              </View>
              <Text style={[styles.cardName, { color: colors.text }]}>
                {vcard.firstName}{"\n"}
                {vcard.lastName}
              </Text>
              {vcard.jobTitle ? (
                <Text style={[styles.cardJob, { color: colors.text }]}>
                  {vcard.jobTitle}
                </Text>
              ) : null}
              {vcard.companyName ? (
                <Text style={[styles.cardCompany, { color: colors.gold }]}>
                  {vcard.companyName.toUpperCase()}
                </Text>
              ) : null}

              <View style={styles.actionsCircleRow}>
                <CircleAction
                  icon="phone"
                  label={t("call")}
                  onPress={call}
                  disabled={!vcard.mobile}
                />
                <CircleAction
                  icon="mail"
                  label={t("email")}
                  onPress={email}
                  disabled={!vcard.email}
                />
                <CircleAction
                  icon="share-2"
                  label={t("share")}
                  onPress={share}
                />
              </View>
            </View>
          ) : (
            <View style={{ alignItems: "center" }}>
              <View
                style={[
                  styles.qrFrame,
                  {
                    backgroundColor: "#FFFFFF",
                    borderColor: colors.gold,
                    shadowColor: colors.gold,
                  },
                ]}
              >
                <QRCode
                  value={item.raw}
                  size={180}
                  color={colors.royalDeep}
                  backgroundColor="#FFFFFF"
                  logo={item.logoUri ? { uri: item.logoUri } : undefined}
                  logoSize={item.logoUri ? 44 : undefined}
                  logoBackgroundColor="#FFFFFF"
                  logoMargin={3}
                  logoBorderRadius={8}
                />
              </View>
              <Text
                style={[styles.cardName, { color: colors.text }]}
                numberOfLines={2}
              >
                {type === "wifi" && wifi ? wifi.ssid : item.title}
              </Text>
              <Text style={[styles.cardCompany, { color: colors.gold }]}>
                {type === "wifi" ? "Wi-Fi" : type.toUpperCase()}
              </Text>
            </View>
          )}
        </GlassCard>

        {/* Export actions */}
        {canExport && (
          <View style={styles.exportRow}>
            <ExportPill
              label="PNG"
              icon="image"
              loading={exporting === "png"}
              onPress={() => handleExport("png")}
            />
            <ExportPill
              label="JPG"
              icon="camera"
              loading={exporting === "jpg"}
              onPress={() => handleExport("jpg")}
            />
            <ExportPill
              label="PDF"
              icon="file-text"
              loading={exporting === "pdf"}
              onPress={() => handleExport("pdf")}
            />
          </View>
        )}

        {/* Detail card */}
        {type === "wifi" && wifi ? (
          <GlassCard style={{ marginTop: 16 }} padded={false}>
            <DetailRow
              icon="wifi"
              label={t("networkName")}
              value={wifi.ssid}
              onCopy={() => copy(wifi.ssid)}
            />
            <DetailDivider />
            <DetailRow
              icon="lock"
              label={t("password")}
              value={
                wifi.password
                  ? revealPassword
                    ? wifi.password
                    : "•".repeat(Math.min(wifi.password.length, 14))
                  : "—"
              }
              trailing={
                wifi.password ? (
                  <Pressable
                    onPress={() => setRevealPassword((p) => !p)}
                    hitSlop={10}
                  >
                    <Feather
                      name={revealPassword ? "eye-off" : "eye"}
                      size={16}
                      color={colors.gold}
                    />
                  </Pressable>
                ) : undefined
              }
              onCopy={
                wifi.password ? () => copy(wifi.password) : undefined
              }
            />
            <DetailDivider />
            <DetailRow
              icon="shield"
              label={t("encryption")}
              value={wifi.auth === "nopass" ? "None" : wifi.auth}
            />
            {wifi.hidden ? (
              <>
                <DetailDivider />
                <DetailRow
                  icon="eye-off"
                  label={t("hiddenNetwork")}
                  value={t("confirm")}
                />
              </>
            ) : null}
          </GlassCard>
        ) : type === "vcard" && vcard ? (
          <GlassCard style={{ marginTop: 16 }} padded={false}>
            <DetailRow
              icon="smartphone"
              label={t("mobile")}
              value={vcard.mobile}
              onCopy={() => vcard.mobile && copy(vcard.mobile)}
            />
            <DetailDivider />
            <DetailRow
              icon="briefcase"
              label={t("office")}
              value={vcard.officePhone}
              onCopy={() =>
                vcard.officePhone && copy(vcard.officePhone)
              }
            />
            <DetailDivider />
            <DetailRow
              icon="globe"
              label={t("website")}
              value={vcard.website}
              trailing={
                <Pressable onPress={openWebsite} hitSlop={10}>
                  <Feather
                    name="external-link"
                    size={16}
                    color={colors.gold}
                  />
                </Pressable>
              }
            />
            <DetailDivider />
            <DetailRow
              icon="map-pin"
              label={t("address")}
              value={vcard.address}
              trailing={
                <Feather name="map" size={16} color={colors.gold} />
              }
              multiline
            />
          </GlassCard>
        ) : (
          <GlassCard style={{ marginTop: 16 }}>
            <Text
              style={{
                color: colors.text,
                fontFamily: "Inter_500Medium",
                fontSize: 14,
                lineHeight: 22,
              }}
              selectable
            >
              {item.raw}
            </Text>
            <Pressable
              onPress={() => copy(item.raw)}
              style={[
                styles.copyBtn,
                {
                  borderColor: colors.gold,
                  backgroundColor: colors.glassFill,
                },
              ]}
            >
              <Feather name="copy" size={14} color={colors.gold} />
              <Text
                style={{
                  color: colors.gold,
                  fontFamily: "Inter_600SemiBold",
                  fontSize: 12,
                  letterSpacing: 1,
                }}
              >
                {t("copied").toUpperCase()}
              </Text>
            </Pressable>
          </GlassCard>
        )}
      </ScrollView>

      {/* Bottom save action for vCard scans */}
      {type === "vcard" && (
        <View
          style={[
            styles.bottomBar,
            {
              paddingBottom: insets.bottom + 12,
              backgroundColor: colors.royalDeep,
              borderTopColor: colors.glassStrokeSoft,
            },
          ]}
        >
          <GoldButton
            label={savingContact ? "…" : t("saveToContacts")}
            onPress={handleSaveContact}
            disabled={savingContact || !vcard}
            icon={
              <MaterialCommunityIcons
                name="account-plus"
                size={18}
                color={colors.royalDeep}
              />
            }
          />
        </View>
      )}

      {/* Hidden high-resolution QR used solely for export (not visible) */}
      {canExport && (
        <View
          pointerEvents="none"
          style={styles.hiddenQr}
          collapsable={false}
        >
          <QRCode
            value={item.raw}
            size={1024}
            color={colors.royalDeep}
            backgroundColor="#FFFFFF"
            quietZone={32}
            logo={item.logoUri ? { uri: item.logoUri } : undefined}
            logoSize={item.logoUri ? 240 : undefined}
            logoBackgroundColor="#FFFFFF"
            logoMargin={12}
            logoBorderRadius={36}
            getRef={(c) => {
              hiddenQrRef.current = c as unknown as {
                toDataURL: (cb: (d: string) => void) => void;
              };
            }}
          />
        </View>
      )}
    </ScreenBackground>
  );
}

function ExportPill({
  label,
  icon,
  onPress,
  loading,
}: {
  label: string;
  icon: React.ComponentProps<typeof Feather>["name"];
  onPress?: () => void;
  loading?: boolean;
}) {
  const colors = useColors();
  return (
    <Pressable
      onPress={onPress}
      disabled={loading}
      style={({ pressed }) => [
        styles.exportPill,
        {
          borderColor: colors.gold,
          backgroundColor: colors.glassFill,
          opacity: pressed || loading ? 0.7 : 1,
        },
      ]}
    >
      <Feather name={loading ? "loader" : icon} size={14} color={colors.gold} />
      <Text style={[styles.exportPillText, { color: colors.gold }]}>
        {label}
      </Text>
    </Pressable>
  );
}

function CircleAction({
  icon,
  label,
  onPress,
  disabled,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  onPress?: () => void;
  disabled?: boolean;
}) {
  const colors = useColors();
  return (
    <View style={{ alignItems: "center", opacity: disabled ? 0.4 : 1 }}>
      <Pressable
        disabled={disabled}
        onPress={onPress}
        style={({ pressed }) => [
          {
            width: 56,
            height: 56,
            borderRadius: 28,
            borderWidth: 1.5,
            borderColor: colors.gold,
            alignItems: "center",
            justifyContent: "center",
            backgroundColor: colors.glassFill,
            opacity: pressed ? 0.8 : 1,
          },
        ]}
      >
        <Feather name={icon} size={20} color={colors.gold} />
      </Pressable>
      <Text
        style={{
          marginTop: 8,
          color: colors.gold,
          fontFamily: "Inter_700Bold",
          fontSize: 11,
          letterSpacing: 1.4,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

function DetailRow({
  icon,
  label,
  value,
  onCopy,
  trailing,
  multiline,
}: {
  icon: React.ComponentProps<typeof Feather>["name"];
  label: string;
  value?: string;
  onCopy?: () => void;
  trailing?: React.ReactNode;
  multiline?: boolean;
}) {
  const colors = useColors();
  if (!value) return null;
  return (
    <View style={styles.detailRow}>
      <View
        style={[
          styles.detailIcon,
          {
            backgroundColor: colors.royalSurfaceHigh,
            borderColor: colors.glassStrokeSoft,
          },
        ]}
      >
        <Feather name={icon} size={16} color={colors.gold} />
      </View>
      <View style={{ flex: 1 }}>
        <Text style={[styles.detailLabel, { color: colors.gold }]}>
          {label}
        </Text>
        <Text
          style={[styles.detailValue, { color: colors.text }]}
          numberOfLines={multiline ? 4 : 1}
        >
          {value}
        </Text>
      </View>
      {trailing ?? (
        onCopy && (
          <Pressable onPress={onCopy} hitSlop={10}>
            <Feather name="copy" size={16} color={colors.textMuted} />
          </Pressable>
        )
      )}
    </View>
  );
}

function DetailDivider() {
  const colors = useColors();
  return (
    <View
      style={{
        height: StyleSheet.hairlineWidth,
        backgroundColor: colors.glassStrokeSoft,
        marginHorizontal: 18,
      }}
    />
  );
}

const styles = StyleSheet.create({
  header: {
    paddingHorizontal: 20,
    paddingBottom: 14,
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    borderBottomWidth: StyleSheet.hairlineWidth,
  },
  headerTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    letterSpacing: 3,
  },
  content: {
    padding: 20,
  },
  empty: {
    flex: 1,
    alignItems: "center",
    paddingHorizontal: 20,
  },
  qrFrame: {
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
    shadowOpacity: 0.4,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 0 },
    marginBottom: 18,
  },
  avatarRing: {
    width: 120,
    height: 120,
    borderRadius: 60,
    borderWidth: 3,
    alignItems: "center",
    justifyContent: "center",
    marginTop: 10,
    marginBottom: 18,
    shadowOpacity: 0.5,
    shadowRadius: 18,
    shadowOffset: { width: 0, height: 0 },
  },
  cardName: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    textAlign: "center",
    lineHeight: 30,
  },
  cardJob: {
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    marginTop: 8,
  },
  cardCompany: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 2,
    marginTop: 4,
    marginBottom: 8,
  },
  actionsCircleRow: {
    flexDirection: "row",
    gap: 24,
    marginTop: 18,
  },
  detailRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 14,
    paddingHorizontal: 18,
    paddingVertical: 14,
  },
  detailIcon: {
    width: 38,
    height: 38,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  detailLabel: {
    fontFamily: "Inter_700Bold",
    fontSize: 10,
    letterSpacing: 1.4,
  },
  detailValue: {
    fontFamily: "Inter_500Medium",
    fontSize: 14,
    marginTop: 2,
  },
  copyBtn: {
    marginTop: 14,
    alignSelf: "flex-start",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  bottomBar: {
    position: "absolute",
    bottom: 0,
    left: 0,
    right: 0,
    paddingHorizontal: 20,
    paddingTop: 14,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  exportRow: {
    marginTop: 16,
    flexDirection: "row",
    justifyContent: "center",
    gap: 10,
  },
  exportPill: {
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  exportPillText: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.6,
  },
  hiddenQr: {
    position: "absolute",
    left: -10000,
    top: -10000,
    opacity: 0,
    width: 1024,
    height: 1024,
  },
});
