import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import {
  Camera,
  CameraView,
  useCameraPermissions,
  type BarcodeScanningResult,
} from "expo-camera";
import * as Haptics from "expo-haptics";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useCallback, useRef, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  Animated,
  Easing,
  Modal,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useColors } from "@/hooks/useColors";
import { useSettings } from "@/context/SettingsContext";
import { useHistory } from "@/context/HistoryContext";
import { detectQrType, summarizeQr } from "@/utils/vcard";
import { scanQrFromUrl } from "@/utils/scanFromUrl";

export default function ScanScreen() {
  const colors = useColors();
  const { t, scannerFeedback } = useSettings();
  const { add } = useHistory();
  const [permission, requestPermission] = useCameraPermissions();
  const [flash, setFlash] = useState(false);
  const [scanned, setScanned] = useState(false);
  const [urlModal, setUrlModal] = useState(false);
  const [urlValue, setUrlValue] = useState("");
  const [urlError, setUrlError] = useState<string | null>(null);
  const [urlBusy, setUrlBusy] = useState(false);
  const lineAnim = useRef(new Animated.Value(0)).current;

  const submitUrl = async () => {
    setUrlError(null);
    setUrlBusy(true);
    const result = await scanQrFromUrl(urlValue);
    setUrlBusy(false);
    if (result.ok) {
      setUrlModal(false);
      setUrlValue("");
      handleScanned(result.data);
    } else if (result.reason === "invalid") {
      setUrlError(t("invalidImageUrl"));
    } else if (result.reason === "noQr") {
      setUrlError(t("noQrInImage"));
    } else {
      setUrlError(`${t("fetchFailed")}${result.message ? ` (${result.message})` : ""}`);
    }
  };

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
      if (res.canceled || !res.assets[0]?.uri) return;
      const uri = res.assets[0].uri;

      if (Platform.OS === "web") {
        // Decode QR from image on web using a 2D canvas + jsQR.
        try {
          const { default: jsQR } = await import("jsqr");
          const data = await decodeImageOnWeb(uri);
          const code = data ? jsQR(data.data, data.width, data.height) : null;
          if (code?.data) {
            handleScanned(code.data);
          } else {
            window.alert(t("noQrInImage"));
          }
        } catch {
          window.alert(t("galleryError"));
        }
        return;
      }

      try {
        const results = await Camera.scanFromURLAsync(uri, ["qr"]);
        const first = results?.[0]?.data;
        if (first) {
          handleScanned(first);
        } else {
          Alert.alert(t("noQrInImage"));
        }
      } catch {
        Alert.alert(t("galleryError"));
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
            label={t("fromUrl")}
            icon={<Feather name="link" size={20} color={colors.text} />}
            onPress={() => {
              setUrlError(null);
              setUrlModal(true);
            }}
            color={colors.text}
            background={colors.glassFill}
            borderColor={colors.glassStrokeSoft}
          />
        </View>
      </View>

      <Modal
        visible={urlModal}
        animationType="fade"
        transparent
        onRequestClose={() => setUrlModal(false)}
      >
        <View style={styles.modalBackdrop}>
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.royalDeep,
                borderColor: colors.gold,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View
                style={{ flexDirection: "row", alignItems: "center", gap: 10 }}
              >
                <Feather name="link" size={18} color={colors.gold} />
                <Text style={[styles.modalTitle, { color: colors.gold }]}>
                  {t("scanFromUrl")}
                </Text>
              </View>
              <Pressable onPress={() => setUrlModal(false)} hitSlop={10}>
                <Feather name="x" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>
              {t("scanFromUrlSubtitle")}
            </Text>
            <TextInput
              value={urlValue}
              onChangeText={setUrlValue}
              placeholder={t("pasteUrlPlaceholder")}
              placeholderTextColor={colors.textSubtle}
              autoCapitalize="none"
              autoCorrect={false}
              keyboardType="url"
              editable={!urlBusy}
              style={[
                styles.modalInput,
                {
                  color: colors.text,
                  borderColor: urlError ? "#FF6F6F" : colors.glassStrokeSoft,
                  backgroundColor: colors.glassFill,
                },
              ]}
            />
            {urlError ? (
              <Text style={styles.modalError}>{urlError}</Text>
            ) : null}
            <Pressable
              onPress={submitUrl}
              disabled={urlBusy || !urlValue.trim()}
              style={[
                styles.modalCta,
                {
                  backgroundColor: colors.gold,
                  opacity: urlBusy || !urlValue.trim() ? 0.6 : 1,
                },
              ]}
            >
              {urlBusy ? (
                <ActivityIndicator color={colors.royalDeep} />
              ) : (
                <>
                  <Feather
                    name="download"
                    size={16}
                    color={colors.royalDeep}
                  />
                  <Text style={[styles.modalCtaText, { color: colors.royalDeep }]}>
                    {t("fetch")}
                  </Text>
                </>
              )}
            </Pressable>
          </View>
        </View>
      </Modal>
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
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,9,30,0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
  },
  modalCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    gap: 14,
  },
  modalHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
  },
  modalTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 14,
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
  modalSub: {
    fontFamily: "Inter_400Regular",
    fontSize: 12,
    lineHeight: 18,
    marginTop: -8,
  },
  modalInput: {
    borderWidth: 1,
    borderRadius: 14,
    paddingHorizontal: 14,
    paddingVertical: 12,
    fontFamily: "Inter_500Medium",
    fontSize: 14,
  },
  modalError: {
    color: "#FF8A8A",
    fontFamily: "Inter_500Medium",
    fontSize: 12,
    marginTop: -6,
  },
  modalCta: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 14,
    borderRadius: 999,
    marginTop: 4,
  },
  modalCtaText: {
    fontFamily: "Inter_700Bold",
    fontSize: 13,
    letterSpacing: 1.6,
    textTransform: "uppercase",
  },
});

async function decodeImageOnWeb(
  uri: string
): Promise<{ data: Uint8ClampedArray; width: number; height: number } | null> {
  if (typeof document === "undefined") return null;
  const img = new Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("image load failed"));
    img.src = uri;
  });
  const maxSide = 1024;
  const scale = Math.min(1, maxSide / Math.max(img.width, img.height));
  const w = Math.max(1, Math.round(img.width * scale));
  const h = Math.max(1, Math.round(img.height * scale));
  const canvas = document.createElement("canvas");
  canvas.width = w;
  canvas.height = h;
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.drawImage(img, 0, 0, w, h);
  return ctx.getImageData(0, 0, w, h);
}
