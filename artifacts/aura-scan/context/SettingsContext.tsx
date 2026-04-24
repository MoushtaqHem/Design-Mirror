import AsyncStorage from "@react-native-async-storage/async-storage";
import * as Updates from "expo-updates";
import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from "react";
import { Alert, I18nManager, Platform } from "react-native";

import { setFontLang } from "@/utils/fontMap";

export type Language = "en" | "ar";

interface SettingsState {
  language: Language;
  scannerFeedback: boolean;
}

interface SettingsContextValue extends SettingsState {
  setLanguage: (lang: Language) => Promise<void>;
  toggleLanguage: () => Promise<void>;
  setScannerFeedback: (v: boolean) => void;
  t: (key: TranslationKey) => string;
  isRTL: boolean;
}

const STORAGE_KEY = "@aura_scan/settings_v1";

const translations = {
  en: {
    scan: "Scan",
    generate: "Generate",
    history: "History",
    settings: "Settings",
    premium: "Premium",
    readyToScan: "READY TO SCAN",
    gallery: "GALLERY",
    flash: "FLASH",
    help: "HELP",
    createVcard: "Create vCard",
    createVcardSubtitle: "Generate a highly secure digital business card.",
    personalInformation: "Personal Information",
    firstName: "First Name",
    lastName: "Last Name",
    jobTitle: "Job Title",
    contactDetails: "Contact Details",
    mobileNumber: "Mobile Number",
    officePhone: "Office Phone",
    emailAddress: "Email Address",
    companyInformation: "Company Information",
    companyName: "Company Name",
    website: "Website",
    address: "Address",
    poBox: "P.O. Box",
    optional: "Optional",
    generateQr: "Generate QR",
    searchSavedItems: "Search saved items...",
    scanned: "Scanned",
    generated: "Generated",
    today: "Today",
    call: "CALL",
    email: "EMAIL",
    share: "SHARE",
    mobile: "MOBILE",
    office: "OFFICE",
    saveToContacts: "SAVE TO CONTACTS",
    account: "ACCOUNT",
    accountAr: "الحساب",
    editProfile: "Edit Profile",
    securityPassword: "Security & Password",
    general: "GENERAL",
    generalAr: "عام",
    language: "Language",
    arabicEnglish: "ARABIC / ENGLISH",
    appTheme: "App Theme",
    dark: "Dark",
    scannerFeedback: "Scanner Feedback",
    historyPrivacy: "HISTORY & PRIVACY",
    historyPrivacyAr: "التاريخ والخصوصية",
    clearHistory: "Clear History",
    privacyPolicy: "Privacy Policy",
    support: "SUPPORT",
    supportAr: "الدعم",
    helpCenter: "Help Center",
    aboutApp: "About App",
    eliteMember: "ELITE MEMBER",
    enterFirstName: "Enter first name",
    enterLastName: "Enter last name",
    jobTitlePlaceholder: "e.g. Chief Executive Officer",
    companyNamePlaceholder: "Aura Systems Inc.",
    websitePlaceholder: "https://www.example.com",
    addressPlaceholder: "Street, City, Country",
    auraScan: "AURA SCAN",
    aurumScan: "AURUM SCAN",
    prestigeScanner: "PRESTIGE SCANNER",
    cameraPermission: "Camera access is required to scan codes",
    grantPermission: "Grant Permission",
    cameraNotSupported: "Camera not supported in web preview",
    pointAtQr: "Point camera at a QR code",
    requiredField: "This field is required",
    invalidEmail: "Invalid email address",
    invalidPhone: "Invalid phone number",
    invalidUrl: "Invalid website URL",
    confirmClear: "Clear all history?",
    confirmClearMessage:
      "This will permanently delete all {count} items (scanned and generated). This action cannot be undone.",
    deleteAll: "Delete all",
    confirm: "Confirm",
    cancel: "Cancel",
    historyClearedToast: "History cleared",
    historyEmptyHint: "Already empty",
    itemsLabel: "items",
    copied: "Copied",
    noScannedYet: "No scanned codes yet",
    noGeneratedYet: "No generated codes yet",
    scannedSuccess: "Code scanned",
    generatedSuccess: "QR code generated",
    languageChanged: "Language changed",
    restartRequired: "The app needs to restart to apply the new layout direction.",
    restartNow: "Restart now",
    later: "Later",
    noQrInImage: "No QR code found in the selected image",
    galleryError: "Could not read the selected image",
    centerLogo: "Center Logo",
    centerLogoSubtitle: "Embed your brand at the centre of the QR (optional).",
    addLogo: "Add Logo",
    changeLogo: "Change",
    removeLogo: "Remove",
    logoTooLarge: "Logo image is too large",
    qrType: "QR Type",
    vcardType: "vCard",
    wifiType: "Wi-Fi",
    createWifi: "Create Wi-Fi QR",
    createWifiSubtitle: "Share your network instantly. Guests scan to connect.",
    networkDetails: "Network Details",
    networkName: "Network Name (SSID)",
    networkNamePlaceholder: "e.g. AURA-Guest",
    password: "Password",
    passwordPlaceholder: "Enter Wi-Fi password",
    encryption: "Encryption",
    hiddenNetwork: "Hidden Network",
    hiddenNetworkSubtitle: "Enable if your network does not broadcast its SSID.",
    showPassword: "Show",
    hidePassword: "Hide",
    connectWifi: "Connect to Network",
    copyPassword: "Copy Password",
    contactSaved: "Contact saved to your address book",
    contactDownloaded: "Contact card downloaded (.vcf)",
    contactPermissionTitle: "Contacts permission needed",
    contactPermissionBody:
      "Allow AURA SCAN to access your contacts so we can save this card.",
    contactSaveFailed: "Could not save contact",
    ok: "OK",
    fromUrl: "Link",
    scanFromUrl: "Scan QR from URL",
    scanFromUrlSubtitle:
      "Paste an image URL and we'll decode the QR remotely.",
    pasteUrlPlaceholder: "https://example.com/qr.png",
    fetch: "Fetch",
    invalidImageUrl: "Please enter a valid http(s) image URL",
    fetchFailed: "Could not download the image",
    decoding: "Decoding...",
    filter: "Filter",
    sort: "Sort",
    all: "All",
    newest: "Newest",
    oldest: "Oldest",
    azTitle: "Title A → Z",
    zaTitle: "Title Z → A",
    typeFilter: "Filter by type",
    sortBy: "Sort by",
    typeUrl: "Link",
    typeVcard: "vCard",
    typeWifi: "Wi-Fi",
    typeText: "Text",
    typeEmail: "Email",
    typePhone: "Phone",
    resultsCount: "results",
    clearFilters: "Clear",
    export: "Export",
    exportHistory: "Export history",
    exportHistorySubtitle: "Download all items as a backup file",
    exportAsJson: "Export as JSON",
    exportAsCsv: "Export as CSV",
    nothingToExport: "Nothing to export yet",
    exportFailed: "Export failed",
    exportSuccess: "Exported successfully",
    import: "Import",
    importHistory: "Import backup",
    importSubtitle: "Choose a JSON file you exported before",
    chooseFile: "Choose file",
    importInvalid: "The file is not a valid AURA SCAN backup",
    importEmpty: "No items found in the file",
    importFailed: "Import failed",
    importSummary: "Added {added}, skipped {skipped} duplicates",
  },
  ar: {
    scan: "مسح",
    generate: "إنشاء",
    history: "السجل",
    settings: "الإعدادات",
    premium: "بريميوم",
    readyToScan: "جاهز للمسح",
    gallery: "المعرض",
    flash: "الفلاش",
    help: "مساعدة",
    createVcard: "إنشاء بطاقة عمل",
    createVcardSubtitle: "أنشئ بطاقة أعمال رقمية آمنة للغاية.",
    personalInformation: "المعلومات الشخصية",
    firstName: "الاسم الأول",
    lastName: "اسم العائلة",
    jobTitle: "المسمى الوظيفي",
    contactDetails: "تفاصيل الاتصال",
    mobileNumber: "رقم الجوال",
    officePhone: "هاتف العمل",
    emailAddress: "البريد الإلكتروني",
    companyInformation: "معلومات الشركة",
    companyName: "اسم الشركة",
    website: "الموقع الإلكتروني",
    address: "العنوان",
    poBox: "صندوق بريد",
    optional: "اختياري",
    generateQr: "إنشاء الرمز",
    searchSavedItems: "ابحث في العناصر المحفوظة...",
    scanned: "ممسوحة",
    generated: "منشأة",
    today: "اليوم",
    call: "اتصال",
    email: "بريد",
    share: "مشاركة",
    mobile: "جوال",
    office: "مكتب",
    saveToContacts: "حفظ في جهات الاتصال",
    account: "ACCOUNT",
    accountAr: "الحساب",
    editProfile: "تعديل الملف الشخصي",
    securityPassword: "الأمان وكلمة المرور",
    general: "GENERAL",
    generalAr: "عام",
    language: "اللغة",
    arabicEnglish: "عربي / إنجليزي",
    appTheme: "مظهر التطبيق",
    dark: "داكن",
    scannerFeedback: "تنبيه المسح",
    historyPrivacy: "HISTORY & PRIVACY",
    historyPrivacyAr: "التاريخ والخصوصية",
    clearHistory: "مسح السجل",
    privacyPolicy: "سياسة الخصوصية",
    support: "SUPPORT",
    supportAr: "الدعم",
    helpCenter: "مركز المساعدة",
    aboutApp: "حول التطبيق",
    eliteMember: "عضو مميز",
    enterFirstName: "أدخل الاسم الأول",
    enterLastName: "أدخل اسم العائلة",
    jobTitlePlaceholder: "مثال: المدير التنفيذي",
    companyNamePlaceholder: "شركة أورا",
    websitePlaceholder: "https://www.example.com",
    addressPlaceholder: "الشارع، المدينة، الدولة",
    auraScan: "AURA SCAN",
    aurumScan: "AURUM SCAN",
    prestigeScanner: "PRESTIGE SCANNER",
    cameraPermission: "صلاحية الكاميرا مطلوبة لمسح الرموز",
    grantPermission: "منح الصلاحية",
    cameraNotSupported: "الكاميرا غير مدعومة في معاينة الويب",
    pointAtQr: "وجّه الكاميرا نحو الرمز",
    requiredField: "هذا الحقل مطلوب",
    invalidEmail: "بريد إلكتروني غير صالح",
    invalidPhone: "رقم هاتف غير صالح",
    invalidUrl: "رابط غير صالح",
    confirmClear: "مسح كل السجل؟",
    confirmClearMessage:
      "سيتم حذف جميع العناصر الـ {count} نهائياً (المسحوبة والمُنشأة). لا يمكن التراجع.",
    deleteAll: "حذف الكل",
    confirm: "تأكيد",
    cancel: "إلغاء",
    historyClearedToast: "تم مسح السجل",
    historyEmptyHint: "السجل فارغ بالفعل",
    itemsLabel: "عنصر",
    copied: "تم النسخ",
    noScannedYet: "لا توجد رموز ممسوحة بعد",
    noGeneratedYet: "لا توجد رموز منشأة بعد",
    scannedSuccess: "تم مسح الرمز",
    generatedSuccess: "تم إنشاء الرمز",
    languageChanged: "تم تغيير اللغة",
    restartRequired: "يحتاج التطبيق إلى إعادة التشغيل لتطبيق اتجاه العرض الجديد.",
    restartNow: "إعادة التشغيل الآن",
    later: "لاحقاً",
    noQrInImage: "لم يتم العثور على رمز QR في الصورة المختارة",
    galleryError: "تعذرت قراءة الصورة المختارة",
    centerLogo: "شعار في المنتصف",
    centerLogoSubtitle: "أضف شعار علامتك التجارية في وسط رمز QR (اختياري).",
    addLogo: "إضافة شعار",
    changeLogo: "تغيير",
    removeLogo: "إزالة",
    logoTooLarge: "حجم الشعار كبير جداً",
    qrType: "نوع الرمز",
    vcardType: "بطاقة",
    wifiType: "واي فاي",
    createWifi: "إنشاء رمز واي فاي",
    createWifiSubtitle: "شارك شبكتك فوراً. يمسح الضيوف الرمز للاتصال.",
    networkDetails: "بيانات الشبكة",
    networkName: "اسم الشبكة (SSID)",
    networkNamePlaceholder: "مثال: AURA-Guest",
    password: "كلمة المرور",
    passwordPlaceholder: "أدخل كلمة مرور الشبكة",
    encryption: "نوع التشفير",
    hiddenNetwork: "شبكة مخفية",
    hiddenNetworkSubtitle: "فعّل إذا كانت شبكتك لا تبثّ اسمها.",
    showPassword: "إظهار",
    hidePassword: "إخفاء",
    connectWifi: "الاتصال بالشبكة",
    copyPassword: "نسخ كلمة المرور",
    contactSaved: "تم حفظ جهة الاتصال في دفترك",
    contactDownloaded: "تم تنزيل بطاقة الاتصال (.vcf)",
    contactPermissionTitle: "صلاحية جهات الاتصال مطلوبة",
    contactPermissionBody:
      "اسمح لتطبيق AURA SCAN بالوصول إلى جهات الاتصال لحفظ هذه البطاقة.",
    contactSaveFailed: "تعذّر حفظ جهة الاتصال",
    ok: "حسناً",
    fromUrl: "رابط",
    scanFromUrl: "مسح QR من رابط",
    scanFromUrlSubtitle: "ألصق رابط صورة وسنقوم بفك تشفير الرمز عن بُعد.",
    pasteUrlPlaceholder: "https://example.com/qr.png",
    fetch: "جلب",
    invalidImageUrl: "أدخل رابط صورة صالح يبدأ بـ http(s)",
    fetchFailed: "تعذر تنزيل الصورة",
    decoding: "جارٍ فك التشفير...",
    filter: "تصفية",
    sort: "ترتيب",
    all: "الكل",
    newest: "الأحدث",
    oldest: "الأقدم",
    azTitle: "العنوان أ → ي",
    zaTitle: "العنوان ي → أ",
    typeFilter: "تصفية حسب النوع",
    sortBy: "ترتيب حسب",
    typeUrl: "رابط",
    typeVcard: "بطاقة",
    typeWifi: "واي فاي",
    typeText: "نص",
    typeEmail: "بريد",
    typePhone: "هاتف",
    resultsCount: "نتيجة",
    clearFilters: "مسح",
    export: "تصدير",
    exportHistory: "تصدير السجل",
    exportHistorySubtitle: "حمّل جميع العناصر كملف نسخة احتياطية",
    exportAsJson: "تصدير كملف JSON",
    exportAsCsv: "تصدير كملف CSV",
    nothingToExport: "لا توجد عناصر للتصدير بعد",
    exportFailed: "فشل التصدير",
    exportSuccess: "تم التصدير بنجاح",
    import: "استيراد",
    importHistory: "استيراد نسخة احتياطية",
    importSubtitle: "اختر ملف JSON قمت بتصديره مسبقاً",
    chooseFile: "اختر ملف",
    importInvalid: "الملف ليس نسخة احتياطية صالحة من AURA SCAN",
    importEmpty: "لا توجد عناصر في الملف",
    importFailed: "فشل الاستيراد",
    importSummary: "تمت إضافة {added}، وتم تجاهل {skipped} مكرراً",
  },
} as const;

export type TranslationKey = keyof typeof translations.en;

const SettingsContext = createContext<SettingsContextValue | null>(null);

async function reloadApp() {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined") window.location.reload();
    return;
  }
  try {
    await Updates.reloadAsync();
  } catch {
    /* dev clients without expo-updates runtime — ignore */
  }
}

export function SettingsProvider({ children }: { children: React.ReactNode }) {
  const [language, setLanguageState] = useState<Language>("en");
  const [scannerFeedback, setScannerFeedbackState] = useState(true);
  const [hydrated, setHydrated] = useState(false);

  useEffect(() => {
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as SettingsState;
            if (parsed.language) {
              setLanguageState(parsed.language);
              setFontLang(parsed.language);
            }
            if (typeof parsed.scannerFeedback === "boolean") {
              setScannerFeedbackState(parsed.scannerFeedback);
            }
          } catch {
            /* ignore */
          }
        }
      })
      .finally(() => setHydrated(true));
  }, []);

  const persist = useCallback(async (next: SettingsState) => {
    try {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(next));
    } catch {
      /* ignore */
    }
  }, []);

  const setLanguage = useCallback(
    async (lang: Language) => {
      const previous = language;
      setLanguageState(lang);
      setFontLang(lang);
      await persist({ language: lang, scannerFeedback });

      const shouldRTL = lang === "ar";
      if (Platform.OS === "web") {
        if (typeof document !== "undefined") {
          document.documentElement.setAttribute(
            "dir",
            shouldRTL ? "rtl" : "ltr"
          );
          document.documentElement.setAttribute("lang", lang);
        }
        if (previous !== lang && typeof window !== "undefined") {
          // Reload web preview to flip layout direction cleanly.
          setTimeout(() => window.location.reload(), 50);
        }
        return;
      }

      if (I18nManager.isRTL !== shouldRTL) {
        try {
          I18nManager.allowRTL(shouldRTL);
          I18nManager.forceRTL(shouldRTL);
        } catch {
          /* ignore */
        }
        const lp = translations[lang];
        Alert.alert(lp.languageChanged, lp.restartRequired, [
          { text: lp.later, style: "cancel" },
          {
            text: lp.restartNow,
            onPress: () => {
              reloadApp();
            },
          },
        ]);
      }
    },
    [language, persist, scannerFeedback]
  );

  const toggleLanguage = useCallback(async () => {
    await setLanguage(language === "en" ? "ar" : "en");
  }, [language, setLanguage]);

  const setScannerFeedback = useCallback(
    (v: boolean) => {
      setScannerFeedbackState(v);
      persist({ language, scannerFeedback: v });
    },
    [language, persist]
  );

  const t = useCallback(
    (key: TranslationKey) =>
      (translations[language][key] as string | undefined) ?? key,
    [language]
  );

  const value = useMemo<SettingsContextValue>(
    () => ({
      language,
      scannerFeedback,
      setLanguage,
      toggleLanguage,
      setScannerFeedback,
      t,
      isRTL: language === "ar",
    }),
    [
      language,
      scannerFeedback,
      setLanguage,
      toggleLanguage,
      setScannerFeedback,
      t,
    ]
  );

  if (!hydrated) return null;

  return (
    <SettingsContext.Provider value={value}>
      {children}
    </SettingsContext.Provider>
  );
}

export function useSettings() {
  const ctx = useContext(SettingsContext);
  if (!ctx) throw new Error("useSettings must be used within SettingsProvider");
  return ctx;
}
