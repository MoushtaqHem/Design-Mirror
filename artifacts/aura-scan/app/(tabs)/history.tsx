import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  FlatList,
  Platform,
  Pressable,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { AppHeader } from "@/components/AppHeader";
import { ScreenBackground } from "@/components/ScreenBackground";
import { useHistory, type HistoryItem } from "@/context/HistoryContext";
import { useSettings } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { formatHistoryDate } from "@/utils/vcard";

type Tab = "scanned" | "generated";

const ICONS: Record<HistoryItem["type"], React.ComponentProps<typeof Feather>["name"] | "wifi"> = {
  url: "link",
  vcard: "user",
  wifi: "wifi",
  text: "type",
  email: "mail",
  phone: "phone",
};

export default function HistoryScreen() {
  const colors = useColors();
  const { t } = useSettings();
  const { items, remove } = useHistory();
  const [tab, setTab] = useState<Tab>("scanned");
  const [query, setQuery] = useState("");

  const filtered = useMemo(() => {
    return items
      .filter((i) => i.kind === tab)
      .filter((i) =>
        query.trim()
          ? (i.title + " " + i.raw)
              .toLowerCase()
              .includes(query.trim().toLowerCase())
          : true
      );
  }, [items, tab, query]);

  const handleShare = async (item: HistoryItem) => {
    try {
      await Share.share({ message: item.raw });
    } catch {
      // ignore
    }
  };

  const handleDelete = async (item: HistoryItem) => {
    if (Platform.OS !== "web") {
      Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => {});
    }
    await remove(item.id);
  };

  const renderItem = ({ item }: { item: HistoryItem }) => {
    const iconName = ICONS[item.type];
    return (
      <Pressable
        onPress={() => router.push({ pathname: "/result", params: { id: item.id } })}
        style={({ pressed }) => [
          styles.row,
          {
            backgroundColor: colors.royalSurface,
            borderColor: colors.glassStrokeSoft,
            opacity: pressed ? 0.85 : 1,
          },
        ]}
      >
        <View
          style={[
            styles.iconCircle,
            {
              backgroundColor: colors.royalSurfaceHigh,
              borderColor: colors.glassStrokeSoft,
            },
          ]}
        >
          {iconName === "wifi" ? (
            <MaterialCommunityIcons name="wifi" size={18} color={colors.gold} />
          ) : (
            <Feather name={iconName as never} size={18} color={colors.gold} />
          )}
        </View>
        <View style={styles.body}>
          <Text
            style={[styles.title, { color: colors.text }]}
            numberOfLines={1}
            ellipsizeMode="tail"
          >
            {item.title}
          </Text>
          <View style={styles.metaRow}>
            <View
              style={[
                styles.typeChip,
                {
                  borderColor: colors.gold,
                  backgroundColor: colors.glassFill,
                },
              ]}
            >
              <Text style={[styles.typeChipText, { color: colors.gold }]}>
                {item.type.toUpperCase()}
              </Text>
            </View>
            <Text style={[styles.meta, { color: colors.textMuted }]}>
              {formatHistoryDate(item.createdAt, t("today"))}
            </Text>
          </View>
        </View>
        <Pressable
          onPress={() => handleShare(item)}
          hitSlop={10}
          style={styles.actionBtn}
        >
          <Feather name="share-2" size={18} color={colors.textMuted} />
        </Pressable>
        <Pressable
          onPress={() => handleDelete(item)}
          hitSlop={10}
          style={styles.actionBtn}
        >
          <Feather name="trash-2" size={18} color={colors.textMuted} />
        </Pressable>
      </Pressable>
    );
  };

  return (
    <ScreenBackground>
      <AppHeader />
      <View style={styles.container}>
        <Text style={[styles.heading, { color: colors.text }]}>
          {t("history")}
        </Text>

        <View
          style={[
            styles.searchWrap,
            {
              backgroundColor: colors.royalSurface,
              borderColor: colors.glassStrokeSoft,
            },
          ]}
        >
          <Feather name="search" size={16} color={colors.textSubtle} />
          <TextInput
            placeholder={t("searchSavedItems")}
            placeholderTextColor={colors.textSubtle}
            value={query}
            onChangeText={setQuery}
            style={[styles.searchInput, { color: colors.text }]}
          />
        </View>

        <View style={styles.tabsRow}>
          <TabBtn
            label={t("scanned")}
            active={tab === "scanned"}
            onPress={() => setTab("scanned")}
          />
          <TabBtn
            label={t("generated")}
            active={tab === "generated"}
            onPress={() => setTab("generated")}
          />
        </View>

        <FlatList
          data={filtered}
          keyExtractor={(i) => i.id}
          renderItem={renderItem}
          ItemSeparatorComponent={() => <View style={{ height: 12 }} />}
          contentContainerStyle={{ paddingTop: 16, paddingBottom: 40 }}
          showsVerticalScrollIndicator={false}
          ListEmptyComponent={
            <View style={styles.empty}>
              <Feather name="inbox" size={36} color={colors.textSubtle} />
              <Text style={[styles.emptyText, { color: colors.textMuted }]}>
                {tab === "scanned" ? t("noScannedYet") : t("noGeneratedYet")}
              </Text>
            </View>
          }
        />
      </View>
    </ScreenBackground>
  );
}

function TabBtn({
  label,
  active,
  onPress,
}: {
  label: string;
  active: boolean;
  onPress: () => void;
}) {
  const colors = useColors();
  return (
    <Pressable onPress={onPress} style={styles.tabBtn}>
      <Text
        style={[
          styles.tabLabel,
          { color: active ? colors.gold : colors.textMuted },
        ]}
      >
        {label}
      </Text>
      {active ? (
        <View
          style={[
            styles.tabUnderline,
            { backgroundColor: colors.gold, shadowColor: colors.gold },
          ]}
        />
      ) : (
        <View style={styles.tabUnderlineEmpty} />
      )}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1, paddingHorizontal: 20, paddingTop: 14 },
  heading: {
    fontFamily: "Inter_700Bold",
    fontSize: 36,
    marginTop: 8,
    marginBottom: 20,
  },
  searchWrap: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
    paddingHorizontal: 16,
    height: 46,
    borderRadius: 999,
    borderWidth: 1,
  },
  searchInput: {
    flex: 1,
    fontFamily: "Inter_400Regular",
    fontSize: 14,
    padding: 0,
  },
  tabsRow: {
    flexDirection: "row",
    gap: 24,
    marginTop: 18,
    paddingHorizontal: 4,
  },
  tabBtn: { alignItems: "center", gap: 6 },
  tabLabel: { fontFamily: "Inter_600SemiBold", fontSize: 14 },
  tabUnderline: {
    height: 2,
    width: 64,
    borderRadius: 2,
    shadowOpacity: 0.6,
    shadowRadius: 6,
    shadowOffset: { width: 0, height: 0 },
  },
  tabUnderlineEmpty: { height: 2, width: 64 },
  row: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  iconCircle: {
    width: 44,
    height: 44,
    borderRadius: 22,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  body: { flex: 1, gap: 6 },
  title: { fontFamily: "Inter_700Bold", fontSize: 15 },
  metaRow: { flexDirection: "row", alignItems: "center", gap: 10 },
  typeChip: {
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 999,
    borderWidth: 1,
  },
  typeChipText: {
    fontFamily: "Inter_700Bold",
    fontSize: 9,
    letterSpacing: 1,
  },
  meta: { fontFamily: "Inter_400Regular", fontSize: 11 },
  actionBtn: {
    padding: 6,
  },
  empty: {
    alignItems: "center",
    justifyContent: "center",
    paddingTop: 80,
    gap: 12,
  },
  emptyText: {
    fontFamily: "Inter_500Medium",
    fontSize: 13,
  },
});
