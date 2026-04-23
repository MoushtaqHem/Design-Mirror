import { Feather } from "@expo/vector-icons";
import { router } from "expo-router";
import React, { useState } from "react";
import { ScrollView, StyleSheet, Text, View } from "react-native";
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
});
