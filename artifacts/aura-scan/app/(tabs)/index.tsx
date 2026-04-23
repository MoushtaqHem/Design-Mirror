import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  Animated,
  Easing,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/context/SettingsContext";
import { useHistory } from "@/context/HistoryContext";
import { detectQrType, summarizeQr } from "@/utils/vcard";

export default function ScanScreen() {
  const colors = useColors();
  const { t, scannerFeedback } = useSettings();
  const { add } = useHistory();
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState(false);
  const [scanned, setScanned] = useState(false);
  const lineAnim = useRef(new Animated.Value(0)).current;

  React.useEffect(() => {
    Animated.loop(
      Animated.sequence([
        Animated.timing(lineAnim, {
          toValue: 1,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
        Animated.timing(lineAnim, {
          toValue: 0,
          duration: 2200,
          easing: Easing.inOut(Easing.ease),
          useNativeDriver: true,
        }),
      ])
    ).start();
  }, [lineAnim]);

  const handleScanned = useCallback(
    async (raw: string) => {
      if (scanned) return;
      setScanned(true);
      if (scannerFeedback && Platform.OS !== "web") {
        Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success).catch(
          () => {}
        );
      }
      const type = detectQrType(raw);
      const { title } = summarizeQr(raw);
      const item = await add({
        kind: "scanned",
        type: type === "text" ? "text" : (type as never),
        title,
        raw,
      });
      router.push({ pathname: "/result", params: { id: item.id } });
      setTimeout(() => setScanned(false), 1200);
    },
    [scanned, scannerFeedback, add]
  );

  const onCameraScan = (result: BarcodeScanningResult) => {
    if (result?.data) handleScanned(result.data);
  };

  const pickFromGallery = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
      });
      if (!res.canceled && res.assets[0]?.uri) {
        // Demo: use placeholder data when picking — full image decode requires native module
        handleScanned("https://auraluxury.example/from-gallery");
      }
    } catch {
      // ignore
    }
  };

  const lineTranslate = lineAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-90, 90],
  });

  const renderCamera = () => {
    if (Platform.OS === "web") {
      return (
        <View style={styles.cameraStub}>
          <Feather name="camera-off" size={36} color={colors.textSubtle} />
          <Text style={[styles.stubText, { color: colors.textMuted }]}>
            {t("cameraNotSupported")}
          </Text>
          <Pressable
            onPress={() =>
              handleScanned(
                "BEGIN:VCARD\nVERSION:3.0\nFN:Alexander Sterling\nN:Sterling;Alexander;;;\nTITLE:Managing Director\nORG:Vanguard Holdings Ltd.\nTEL;TYPE=CELL:+15550198234\nTEL;TYPE=WORK,VOICE:+15550198000\nEMAIL:alex@vanguardholdings.com\nURL:www.vanguardholdings.com\nADR;TYPE=WORK:;;100 Executive Plaza, Suite 400;New York;NY;10001;USA\nEND:VCARD"
              )
            }
            style={[styles.demoBtn, { borderColor: colors.gold }]}
          >
            <Text style={{ color: colors.gold, fontFamily: "Inter_600SemiBold" }}>
              Demo scan
            </Text>
          </Pressable>
        </View>
      );
    }

    if (!permission) {
      return <View style={styles.cameraStub} />;
    }

    if (!permission.granted) {
      return (
        <View style={styles.cameraStub}>
          <Feather name="camera-off" size={36} color={colors.textSubtle} />
          <Text style={[styles.stubText, { color: colors.textMuted }]}>
            {t("cameraPermission")}
          </Text>
          <Pressable
            onPress={requestPermission}
            style={[styles.demoBtn, { borderColor: colors.gold }]}
          >
            <Text style={{ color: colors.gold, fontFamily: "Inter_600SemiBold" }}>
              {t("grantPermission")}
            </Text>
          </Pressable>
        </View>
      );
    }

    return (
      <CameraView
        style={StyleSheet.absoluteFill}
        facing="back"
        enableTorch={flash}
        onBarcodeScanned={onCameraScan}
        barcodeScannerSettings={{
          barcodeTypes: ["qr", "ean13", "ean8", "code128", "code39", "pdf417"],
        }}
      />
    );
  };

  return (
    <ScreenBackground>
      <AppHeader />
      <View style={styles.container}>
        <View
          style={[
            styles.readyChip,
            {
              borderColor: colors.gold,
              backgroundColor: colors.glassFill,
            },
          ]}
        >
          <View style={[styles.dot, { backgroundColor: colors.gold }]} />
          <Text style={[styles.readyText, { color: colors.gold }]}>
            {t("readyToScan")}
          </Text>
        </View>

        <View style={styles.frameWrap}>
          <View style={styles.cameraBox}>{renderCamera()}</View>

          {/* Corner brackets */}
          <Bracket position="tl" color={colors.gold} />
          <Bracket position="tr" color={colors.gold} />
          <Bracket position="bl" color={colors.gold} />
          <Bracket position="br" color={colors.gold} />

          {/* Animated scanning line */}
          <Animated.View
            pointerEvents="none"
            style={[
              styles.scanLine,
              {
                transform: [{ translateY: lineTranslate }],
                shadowColor: colors.gold,
              },
            ]}
          >
            <View
              style={[styles.scanLineCore, { backgroundColor: colors.gold }]}
            />
          </Animated.View>
        </View>

        <View style={styles.actionsRow}>
          <ActionButton
            label={t("gallery")}
            icon={<Feather name="image" size={20} color={colors.text} />}
            onPress={pickFromGallery}
            color={colors.text}
            background={colors.glassFill}
            borderColor={colors.glassStrokeSoft}
          />
          <ActionButton
            label={t("flash")}
            icon={
              <MaterialCommunityIcons
                name="flashlight"
                size={26}
                color={colors.royalDeep}
              />
            }
            onPress={() => setFlash((v) => !v)}
            color={colors.gold}
            background={colors.gold}
            borderColor={colors.gold}
            big
          />
          <ActionButton
            label={t("help")}
            icon={
              <Feather name="help-circle" size={20} color={colors.text} />
            }
            color={colors.text}
            background={colors.glassFill}
            borderColor={colors.glassStrokeSoft}
          />
        </View>
      </View>
    </ScreenBackground>
  );
}

function Bracket({
  position,
  color,
}: {
  position: "tl" | "tr" | "bl" | "br";
  color: string;
}) {
  const size = 38;
  const thickness = 4;
  const base: any = {
    position: "absolute",
    width: size,
    height: size,
  };
  if (position === "tl") {
    base.top = -2;
    base.left = -2;
    base.borderTopWidth = thickness;
    base.borderLeftWidth = thickness;
    base.borderTopLeftRadius = 18;
  }
  if (position === "tr") {
    base.top = -2;
    base.right = -2;
    base.borderTopWidth = thickness;
    base.borderRightWidth = thickness;
    base.borderTopRightRadius = 18;
  }
  if (position === "bl") {
    base.bottom = -2;
    base.left = -2;
    base.borderBottomWidth = thickness;
    base.borderLeftWidth = thickness;
    base.borderBottomLeftRadius = 18;
  }
  if (position === "br") {
    base.bottom = -2;
    base.right = -2;
    base.borderBottomWidth = thickness;
    base.borderRightWidth = thickness;
    base.borderBottomRightRadius = 18;
  }
  base.borderColor = color;
  return <View style={base} />;
}

function ActionButton({
  label,
  icon,
  onPress,
  color,
  background,
  borderColor,
  big,
}: {
  label: string;
  icon: React.ReactNode;
  onPress?: () => void;
  color: string;
  background: string;
  borderColor: string;
  big?: boolean;
}) {
  const size = big ? 76 : 56;
  return (
    <View style={{ alignItems: "center" }}>
      <Pressable
        onPress={onPress}
        style={({ pressed }) => [
          {
            width: size,
            height: size,
            borderRadius: size / 2,
            backgroundColor: background,
            borderWidth: 1,
            borderColor,
            alignItems: "center",
            justifyContent: "center",
            opacity: pressed ? 0.8 : 1,
          },
          big && {
            shadowColor: background,
            shadowOpacity: 0.6,
            shadowRadius: 18,
            shadowOffset: { width: 0, height: 0 },
            elevation: 10,
          },
        ]}
      >
        {icon}
      </Pressable>
      <Text
        style={{
          color,
          fontFamily: "Inter_600SemiBold",
          fontSize: 11,
          letterSpacing: 1.4,
          marginTop: 8,
        }}
      >
        {label}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    paddingHorizontal: 24,
    paddingTop: 24,
  },
  readyChip: {
    alignSelf: "center",
    flexDirection: "row",
    alignItems: "center",
    gap: 8,
    paddingHorizontal: 18,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
    marginBottom: 28,
  },
  dot: {
    width: 8,
    height: 8,
    borderRadius: 4,
  },
  readyText: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.6,
  },
  frameWrap: {
    aspectRatio: 1,
    width: "100%",
    alignSelf: "center",
    marginBottom: 36,
  },
  cameraBox: {
    ...StyleSheet.absoluteFillObject,
    borderRadius: 20,
    overflow: "hidden",
    backgroundColor: "rgba(0,0,0,0.25)",
  },
  cameraStub: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    gap: 12,
    padding: 20,
  },
  stubText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
    textAlign: "center",
  },
  demoBtn: {
    marginTop: 6,
    paddingHorizontal: 16,
    paddingVertical: 10,
    borderRadius: 999,
    borderWidth: 1,
  },
  scanLine: {
    position: "absolute",
    top: "50%",
    left: 8,
    right: 8,
    height: 12,
    alignItems: "center",
    justifyContent: "center",
    shadowOpacity: 0.9,
    shadowRadius: 20,
    shadowOffset: { width: 0, height: 0 },
  },
  scanLineCore: {
    height: 2,
    width: "85%",
    borderRadius: 1,
  },
  actionsRow: {
    flexDirection: "row",
    justifyContent: "space-around",
    alignItems: "flex-end",
    marginTop: "auto",
    marginBottom: 16,
  },
});
