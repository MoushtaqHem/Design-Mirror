import {
  Cairo_400Regular,
  Cairo_500Medium,
  Cairo_600SemiBold,
  Cairo_700Bold,
} from "@expo-google-fonts/cairo";
import {
  Inter_400Regular,
  Inter_500Medium,
  Inter_600SemiBold,
  Inter_700Bold,
  useFonts,
} from "@expo-google-fonts/inter";
import AsyncStorage from "@react-native-async-storage/async-storage";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { Stack } from "expo-router";
import * as SplashScreen from "expo-splash-screen";
import { StatusBar } from "expo-status-bar";
import React, { useEffect, useState } from "react";
import { I18nManager, Platform, Text, TextInput } from "react-native";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { KeyboardProvider } from "react-native-keyboard-controller";
import { SafeAreaProvider } from "react-native-safe-area-context";

import { ErrorBoundary } from "@/components/ErrorBoundary";
import { HistoryProvider } from "@/context/HistoryContext";
import { SettingsProvider } from "@/context/SettingsContext";
import { mapStyle, setFontLang } from "@/utils/fontMap";

SplashScreen.preventAutoHideAsync().catch(() => {});

const queryClient = new QueryClient();

const SETTINGS_STORAGE_KEY = "@aura_scan/settings_v1";

// Patch Text + TextInput once so all components automatically use Cairo when
// language is Arabic, regardless of which Inter_* family they declared.
const TextAny = Text as any;
if (!TextAny.__auraPatched) {
  const originalRender = TextAny.render;
  TextAny.render = function patchedRender(props: any, ref: any) {
    const next = { ...props, style: mapStyle(props.style) };
    return originalRender.call(this, next, ref);
  };
  TextAny.__auraPatched = true;
}
const TextInputAny = TextInput as any;
if (!TextInputAny.__auraPatched) {
  const originalRender = TextInputAny.render;
  if (originalRender) {
    TextInputAny.render = function patchedRender(props: any, ref: any) {
      const next = { ...props, style: mapStyle(props.style) };
      return originalRender.call(this, next, ref);
    };
    TextInputAny.__auraPatched = true;
  }
}

function RootLayoutNav() {
  return (
    <Stack
      screenOptions={{
        headerShown: false,
        contentStyle: { backgroundColor: "#001233" },
        animation: "fade",
      }}
    >
      <Stack.Screen name="(tabs)" />
      <Stack.Screen name="result" options={{ presentation: "card" }} />
    </Stack>
  );
}

export default function RootLayout() {
  const [fontsLoaded, fontError] = useFonts({
    Inter_400Regular,
    Inter_500Medium,
    Inter_600SemiBold,
    Inter_700Bold,
    Cairo_400Regular,
    Cairo_500Medium,
    Cairo_600SemiBold,
    Cairo_700Bold,
  });

  // Read stored language synchronously-ish before rendering so RTL + font
  // direction are applied on the very first paint.
  const [langReady, setLangReady] = useState(false);
  useEffect(() => {
    (async () => {
      try {
        const raw = await AsyncStorage.getItem(SETTINGS_STORAGE_KEY);
        const parsed = raw ? (JSON.parse(raw) as { language?: "en" | "ar" }) : null;
        const lang = parsed?.language === "ar" ? "ar" : "en";
        setFontLang(lang);
        const shouldRTL = lang === "ar";
        if (Platform.OS === "web") {
          if (typeof document !== "undefined") {
            document.documentElement.setAttribute("dir", shouldRTL ? "rtl" : "ltr");
            document.documentElement.setAttribute("lang", lang);
          }
        }
        if (I18nManager.isRTL !== shouldRTL && Platform.OS !== "web") {
          try {
            I18nManager.allowRTL(shouldRTL);
            I18nManager.forceRTL(shouldRTL);
          } catch {
            /* ignore */
          }
        }
      } catch {
        /* ignore */
      } finally {
        setLangReady(true);
      }
    })();
  }, []);

  useEffect(() => {
    if ((fontsLoaded || fontError) && langReady) {
      SplashScreen.hideAsync().catch(() => {});
    }
  }, [fontsLoaded, fontError, langReady]);

  if ((!fontsLoaded && !fontError) || !langReady) return null;

  return (
    <SafeAreaProvider>
      <ErrorBoundary>
        <QueryClientProvider client={queryClient}>
          <SettingsProvider>
            <HistoryProvider>
              <GestureHandlerRootView style={{ flex: 1 }}>
                <KeyboardProvider>
                  <StatusBar style="light" />
                  <RootLayoutNav />
                </KeyboardProvider>
              </GestureHandlerRootView>
            </HistoryProvider>
          </SettingsProvider>
        </QueryClientProvider>
      </ErrorBoundary>
    </SafeAreaProvider>
  );
}
