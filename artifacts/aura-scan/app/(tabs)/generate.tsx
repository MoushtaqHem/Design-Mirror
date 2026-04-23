import { Feather } from "@expo/vector-icons";
import * as FileSystem from "expo-file-system/legacy";
import * as ImageManipulator from "expo-image-manipulator";
import * as ImagePicker from "expo-image-picker";
import { router } from "expo-router";
import React, { useState } from "react";
import {
  Image,
  Platform,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  View,
} from "react-native";
import { KeyboardAwareScrollView } from "react-native-keyboard-controller";

import { AppHeader } from "@/components/AppHeader";
import { FormField } from "@/components/FormField";
import { GlassCard } from "@/components/GlassCard";
import { GoldButton } from "@/components/GoldButton";
import { ScreenBackground } from "@/components/ScreenBackground";
import { SectionHeader } from "@/components/SectionHeader";
import { useHistory } from "@/context/HistoryContext";
import { useSettings } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { buildVCard, type VCardData } from "@/utils/vcard";

const initial: VCardData = {
  firstName: "",
  lastName: "",
  jobTitle: "",
  mobile: "",
  officePhone: "",
  email: "",
  companyName: "",
  website: "",
  address: "",
  poBox: "",
};

export default function GenerateScreen() {
  const colors = useColors();
  const { t } = useSettings();
  const { add } = useHistory();
  const [form, setForm] = useState<VCardData>(initial);
  const [errors, setErrors] = useState<Partial<Record<keyof VCardData, string>>>(
    {}
  );
  const [logoUri, setLogoUri] = useState<string | undefined>(undefined);

  const pickLogo = async () => {
    try {
      const res = await ImagePicker.launchImageLibraryAsync({
        mediaTypes: ImagePicker.MediaTypeOptions.Images,
        quality: 1,
        allowsEditing: true,
        aspect: [1, 1],
      });
      if (res.canceled || !res.assets[0]?.uri) return;
      const uri = res.assets[0].uri;

      // Normalise + resize to 256px square + convert to base64 data URI so the
      // logo travels with history, displays in QR, and is embedded in PDF/PNG.
      let dataUri: string;
      if (Platform.OS === "web") {
        dataUri = await resizeWebImageToDataUri(uri, 256);
      } else {
        const out = await ImageManipulator.manipulateAsync(
          uri,
          [{ resize: { width: 256, height: 256 } }],
          {
            compress: 0.9,
            format: ImageManipulator.SaveFormat.PNG,
            base64: true,
          }
        );
        if (out.base64) {
          dataUri = `data:image/png;base64,${out.base64}`;
        } else {
          const b64 = await FileSystem.readAsStringAsync(out.uri, {
            encoding: FileSystem.EncodingType.Base64,
          });
          dataUri = `data:image/png;base64,${b64}`;
        }
      }
      setLogoUri(dataUri);
    } catch {
      // ignore
    }
  };

  const removeLogo = () => setLogoUri(undefined);

  const update = (k: keyof VCardData) => (v: string) =>
    setForm((p) => ({ ...p, [k]: v }));

  const validate = (): boolean => {
    const e: Partial<Record<keyof VCardData, string>> = {};
    if (!form.firstName.trim()) e.firstName = t("requiredField");
    if (!form.lastName.trim()) e.lastName = t("requiredField");
    if (form.email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(form.email))
      e.email = t("invalidEmail");
    if (form.mobile && !/^[+\d\s()-]{6,}$/.test(form.mobile))
      e.mobile = t("invalidPhone");
    if (form.website && !/^https?:\/\/.+\..+/.test(form.website))
      e.website = t("invalidUrl");
    setErrors(e);
    return Object.keys(e).length === 0;
  };

  const onGenerate = async () => {
    if (!validate()) return;
    const raw = buildVCard(form);
    const item = await add({
      kind: "generated",
      type: "vcard",
      title: `${form.firstName} ${form.lastName}`.trim(),
      raw,
      logoUri,
    });
    router.push({ pathname: "/result", params: { id: item.id } });
  };

  const ScrollComp: any =
    KeyboardAwareScrollView ?? ScrollView;

  return (
    <ScreenBackground>
      <AppHeader />
      <ScrollComp
        bottomOffset={80}
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.content}
      >
        <Text style={[styles.title, { color: colors.text }]}>
          {t("createVcard")}
        </Text>
        <Text style={[styles.subtitle, { color: colors.textMuted }]}>
          {t("createVcardSubtitle")}
        </Text>

        <GlassCard style={{ marginTop: 18 }}>
          <SectionHeader icon="user" title={t("personalInformation")} />
          <FormField
            label={t("firstName")}
            labelAr="الاسم الأول"
            placeholder={t("enterFirstName")}
            value={form.firstName}
            onChangeText={update("firstName")}
            error={errors.firstName}
          />
          <FormField
            label={t("lastName")}
            labelAr="اسم العائلة"
            placeholder={t("enterLastName")}
            value={form.lastName}
            onChangeText={update("lastName")}
            error={errors.lastName}
          />
          <FormField
            label={t("jobTitle")}
            labelAr="المسمى الوظيفي"
            placeholder={t("jobTitlePlaceholder")}
            value={form.jobTitle}
            onChangeText={update("jobTitle")}
          />
        </GlassCard>

        <GlassCard style={{ marginTop: 16 }}>
          <SectionHeader icon="phone" title={t("contactDetails")} />
          <FormField
            label={t("mobileNumber")}
            labelAr="رقم الجوال"
            placeholder="+1 (555) 000-0000"
            value={form.mobile}
            keyboardType="phone-pad"
            onChangeText={update("mobile")}
            error={errors.mobile}
          />
          <FormField
            label={t("officePhone")}
            labelAr="هاتف العمل"
            placeholder="+1 (555) 000-0000"
            value={form.officePhone}
            keyboardType="phone-pad"
            onChangeText={update("officePhone")}
          />
          <FormField
            label={t("emailAddress")}
            labelAr="البريد الإلكتروني"
            placeholder="name@company.com"
            value={form.email}
            keyboardType="email-address"
            autoCapitalize="none"
            onChangeText={update("email")}
            error={errors.email}
          />
        </GlassCard>

        <GlassCard style={{ marginTop: 16 }}>
          <SectionHeader icon="briefcase" title={t("companyInformation")} />
          <FormField
            label={t("companyName")}
            labelAr="اسم الشركة"
            placeholder={t("companyNamePlaceholder")}
            value={form.companyName}
            onChangeText={update("companyName")}
          />
          <FormField
            label={t("website")}
            labelAr="الموقع الإلكتروني"
            placeholder={t("websitePlaceholder")}
            value={form.website}
            autoCapitalize="none"
            onChangeText={update("website")}
            error={errors.website}
          />
          <FormField
            label={t("address")}
            labelAr="العنوان"
            placeholder={t("addressPlaceholder")}
            value={form.address}
            onChangeText={update("address")}
          />
          <FormField
            label={t("poBox")}
            labelAr="صندوق بريد"
            placeholder={t("optional")}
            value={form.poBox}
            onChangeText={update("poBox")}
          />
        </GlassCard>

        <GlassCard style={{ marginTop: 16 }}>
          <SectionHeader icon="image" title={t("centerLogo")} />
          <Text
            style={{
              color: colors.textMuted,
              fontFamily: "Inter_400Regular",
              fontSize: 12,
              marginBottom: 14,
              marginTop: -4,
            }}
          >
            {t("centerLogoSubtitle")}
          </Text>
          <View style={styles.logoRow}>
            <Pressable
              onPress={pickLogo}
              style={[
                styles.logoSlot,
                {
                  borderColor: colors.gold,
                  backgroundColor: colors.glassFill,
                },
              ]}
            >
              {logoUri ? (
                <Image
                  source={{ uri: logoUri }}
                  style={styles.logoImg}
                  resizeMode="cover"
                />
              ) : (
                <Feather name="upload" size={22} color={colors.gold} />
              )}
            </Pressable>
            <View style={{ flex: 1, gap: 8 }}>
              <Pressable
                onPress={pickLogo}
                style={[
                  styles.logoBtn,
                  { borderColor: colors.gold, backgroundColor: colors.glassFill },
                ]}
              >
                <Feather name="image" size={14} color={colors.gold} />
                <Text style={[styles.logoBtnText, { color: colors.gold }]}>
                  {logoUri ? t("changeLogo") : t("addLogo")}
                </Text>
              </Pressable>
              {logoUri ? (
                <Pressable
                  onPress={removeLogo}
                  style={[
                    styles.logoBtn,
                    {
                      borderColor: colors.glassStrokeSoft,
                      backgroundColor: "transparent",
                    },
                  ]}
                >
                  <Feather name="x" size={14} color={colors.textMuted} />
                  <Text
                    style={[styles.logoBtnText, { color: colors.textMuted }]}
                  >
                    {t("removeLogo")}
                  </Text>
                </Pressable>
              ) : null}
            </View>
          </View>
        </GlassCard>

        <View style={{ marginTop: 24 }}>
          <GoldButton
            label={t("generateQr")}
            onPress={onGenerate}
            icon={
              <Feather name="grid" size={18} color={colors.royalDeep} />
            }
          />
        </View>
      </ScrollComp>
    </ScreenBackground>
  );
}

const styles = StyleSheet.create({
  content: {
    paddingHorizontal: 20,
    paddingTop: 18,
    paddingBottom: 40,
  },
  title: {
    fontFamily: "Inter_700Bold",
    fontSize: 26,
    textAlign: "center",
  },
  subtitle: {
    fontFamily: "Inter_400Regular",
    fontSize: 13,
    textAlign: "center",
    marginTop: 6,
  },
  logoRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 16,
  },
  logoSlot: {
    width: 84,
    height: 84,
    borderRadius: 18,
    borderWidth: 1.5,
    borderStyle: "dashed",
    alignItems: "center",
    justifyContent: "center",
    overflow: "hidden",
  },
  logoImg: {
    width: "100%",
    height: "100%",
  },
  logoBtn: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "center",
    gap: 8,
    paddingVertical: 10,
    paddingHorizontal: 14,
    borderRadius: 999,
    borderWidth: 1,
  },
  logoBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 12,
    letterSpacing: 1.4,
  },
});

async function resizeWebImageToDataUri(
  uri: string,
  size: number
): Promise<string> {
  if (typeof document === "undefined") return uri;
  const img = new window.Image();
  img.crossOrigin = "anonymous";
  await new Promise<void>((resolve, reject) => {
    img.onload = () => resolve();
    img.onerror = () => reject(new Error("logo decode"));
    img.src = uri;
  });
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  if (!ctx) return uri;
  // Cover-fit crop into square
  const scale = Math.max(size / img.width, size / img.height);
  const w = img.width * scale;
  const h = img.height * scale;
  ctx.fillStyle = "#FFFFFF";
  ctx.fillRect(0, 0, size, size);
  ctx.drawImage(img, (size - w) / 2, (size - h) / 2, w, h);
  return canvas.toDataURL("image/png");
}
