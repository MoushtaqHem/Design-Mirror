import { Feather, MaterialCommunityIcons } from "@expo/vector-icons";
import * as Haptics from "expo-haptics";
import { router } from "expo-router";
import React, { useMemo, useState } from "react";
import {
  ActivityIndicator,
  Alert,
  FlatList,
  Modal,
  Platform,
  Pressable,
  ScrollView,
  Share,
  StyleSheet,
  Text,
  TextInput,
  View,
} from "react-native";

import { exportHistory, type ExportFormat } from "@/utils/exportHistory";
import { pickAndParseHistoryFile } from "@/utils/importHistory";

import { AppHeader } from "@/components/AppHeader";
import { ScreenBackground } from "@/components/ScreenBackground";
import {
  useHistory,
  type HistoryItem,
  type HistoryType,
} from "@/context/HistoryContext";
import { useSettings, type TranslationKey } from "@/context/SettingsContext";
import { useColors } from "@/hooks/useColors";
import { formatHistoryDate } from "@/utils/vcard";

type Tab = "scanned" | "generated";
type SortKey = "newest" | "oldest" | "az" | "za";
type TypeFilter = "all" | HistoryType;

const ICONS: Record<
  HistoryItem["type"],
  React.ComponentProps<typeof Feather>["name"] | "wifi"
> = {
  url: "link",
  vcard: "user",
  wifi: "wifi",
  text: "type",
  email: "mail",
  phone: "phone",
};

const TYPE_LABELS: Record<TypeFilter, TranslationKey> = {
  all: "all",
  url: "typeUrl",
  vcard: "typeVcard",
  wifi: "typeWifi",
  text: "typeText",
  email: "typeEmail",
  phone: "typePhone",
};

const TYPE_OPTIONS: TypeFilter[] = [
  "all",
  "url",
  "vcard",
  "wifi",
  "email",
  "phone",
  "text",
];

const SORT_LABELS: Record<SortKey, TranslationKey> = {
  newest: "newest",
  oldest: "oldest",
  az: "azTitle",
  za: "zaTitle",
};

const SORT_OPTIONS: SortKey[] = ["newest", "oldest", "az", "za"];

export default function HistoryScreen() {
  const colors = useColors();
  const { t } = useSettings();
  const { items, remove, importMany } = useHistory();
  const [tab, setTab] = useState<Tab>("scanned");
  const [query, setQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState<TypeFilter>("all");
  const [sort, setSort] = useState<SortKey>("newest");
  const [showControls, setShowControls] = useState(false);
  const [exportOpen, setExportOpen] = useState(false);
  const [exportBusy, setExportBusy] = useState<ExportFormat | null>(null);
  const [importBusy, setImportBusy] = useState(false);

  const handleImport = async () => {
    if (importBusy) return;
    setImportBusy(true);
    const result = await pickAndParseHistoryFile();
    if (!result.ok) {
      setImportBusy(false);
      if (result.reason === "cancelled") return;
      if (result.reason === "invalidJson") notify(t("importInvalid"));
      else if (result.reason === "noItems") notify(t("importEmpty"));
      else notify(`${t("importFailed")}${result.message ? ` (${result.message})` : ""}`);
      return;
    }
    const summary = await importMany(result.items);
    setImportBusy(false);
    notify(
      t("importSummary")
        .replace("{added}", String(summary.added))
        .replace("{skipped}", String(summary.skipped))
    );
  };

  const notify = (msg: string) => {
    if (Platform.OS === "web" && typeof window !== "undefined") {
      window.alert(msg);
    } else {
      Alert.alert(msg);
    }
  };

  const handleExport = async (format: ExportFormat) => {
    if (exportBusy) return;
    setExportBusy(format);
    const result = await exportHistory(items, format);
    setExportBusy(null);
    if (result.ok) {
      setExportOpen(false);
      notify(t("exportSuccess"));
    } else if (result.reason === "empty") {
      notify(t("nothingToExport"));
    } else if (result.reason !== "cancelled") {
      notify(`${t("exportFailed")}${result.message ? ` (${result.message})` : ""}`);
    }
  };

  const filtered = useMemo(() => {
    const base = items
      .filter((i) => i.kind === tab)
      .filter((i) => (typeFilter === "all" ? true : i.type === typeFilter))
      .filter((i) =>
        query.trim()
          ? (i.title + " " + i.raw)
              .toLowerCase()
              .includes(query.trim().toLowerCase())
          : true
      );
    const sorted = [...base];
    switch (sort) {
      case "newest":
        sorted.sort((a, b) => b.createdAt - a.createdAt);
        break;
      case "oldest":
        sorted.sort((a, b) => a.createdAt - b.createdAt);
        break;
      case "az":
        sorted.sort((a, b) =>
          a.title.localeCompare(b.title, undefined, { sensitivity: "base" })
        );
        break;
      case "za":
        sorted.sort((a, b) =>
          b.title.localeCompare(a.title, undefined, { sensitivity: "base" })
        );
        break;
    }
    return sorted;
  }, [items, tab, typeFilter, sort, query]);

  const filtersActive =
    typeFilter !== "all" || sort !== "newest" || query.trim().length > 0;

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

  const clearFilters = () => {
    setTypeFilter("all");
    setSort("newest");
    setQuery("");
  };

  const renderItem = ({ item }: { item: HistoryItem }) => {
    const iconName = ICONS[item.type];
    return (
      <Pressable
        onPress={() =>
          router.push({ pathname: "/result", params: { id: item.id } })
        }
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
        <View style={styles.headingRow}>
          <Text style={[styles.heading, { color: colors.text }]}>
            {t("history")}
          </Text>
          <View style={styles.headingActions}>
            <Pressable
              onPress={handleImport}
              disabled={importBusy}
              style={[
                styles.exportBtn,
                {
                  backgroundColor: colors.glassFill,
                  borderColor: colors.gold,
                  opacity: importBusy ? 0.6 : 1,
                },
              ]}
              hitSlop={8}
            >
              {importBusy ? (
                <ActivityIndicator size="small" color={colors.gold} />
              ) : (
                <Feather name="upload" size={14} color={colors.gold} />
              )}
              <Text style={[styles.exportBtnText, { color: colors.gold }]}>
                {t("import")}
              </Text>
            </Pressable>
            <Pressable
              onPress={() => {
                if (items.length === 0) {
                  notify(t("nothingToExport"));
                  return;
                }
                setExportOpen(true);
              }}
              style={[
                styles.exportBtn,
                {
                  backgroundColor: colors.glassFill,
                  borderColor: colors.gold,
                },
              ]}
              hitSlop={8}
            >
              <Feather name="download" size={14} color={colors.gold} />
              <Text style={[styles.exportBtnText, { color: colors.gold }]}>
                {t("export")}
              </Text>
            </Pressable>
          </View>
        </View>

        <View style={styles.searchRow}>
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
            {query.length > 0 ? (
              <Pressable onPress={() => setQuery("")} hitSlop={8}>
                <Feather name="x" size={14} color={colors.textSubtle} />
              </Pressable>
            ) : null}
          </View>
          <Pressable
            onPress={() => setShowControls((s) => !s)}
            style={[
              styles.filterToggle,
              {
                backgroundColor: showControls
                  ? colors.gold
                  : colors.royalSurface,
                borderColor: filtersActive ? colors.gold : colors.glassStrokeSoft,
              },
            ]}
          >
            <Feather
              name="sliders"
              size={16}
              color={showControls ? colors.royalDeep : colors.gold}
            />
            {filtersActive && !showControls ? (
              <View
                style={[styles.dotBadge, { backgroundColor: colors.gold }]}
              />
            ) : null}
          </Pressable>
        </View>

        {showControls ? (
          <View
            style={[
              styles.controlsCard,
              {
                backgroundColor: colors.royalSurface,
                borderColor: colors.glassStrokeSoft,
              },
            ]}
          >
            <View style={styles.controlsHeader}>
              <Text style={[styles.controlsTitle, { color: colors.text }]}>
                {t("typeFilter")}
              </Text>
              {filtersActive ? (
                <Pressable onPress={clearFilters} hitSlop={8}>
                  <Text style={[styles.clearLink, { color: colors.gold }]}>
                    {t("clearFilters")}
                  </Text>
                </Pressable>
              ) : null}
            </View>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScroll}
            >
              {TYPE_OPTIONS.map((opt) => {
                const active = typeFilter === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setTypeFilter(opt)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? "rgba(242,202,80,0.16)"
                          : "transparent",
                        borderColor: active
                          ? colors.gold
                          : colors.glassStrokeSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.gold : colors.textMuted },
                      ]}
                    >
                      {t(TYPE_LABELS[opt])}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>

            <Text
              style={[
                styles.controlsTitle,
                { color: colors.text, marginTop: 14 },
              ]}
            >
              {t("sortBy")}
            </Text>
            <ScrollView
              horizontal
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.chipScroll}
            >
              {SORT_OPTIONS.map((opt) => {
                const active = sort === opt;
                return (
                  <Pressable
                    key={opt}
                    onPress={() => setSort(opt)}
                    style={[
                      styles.chip,
                      {
                        backgroundColor: active
                          ? "rgba(242,202,80,0.16)"
                          : "transparent",
                        borderColor: active
                          ? colors.gold
                          : colors.glassStrokeSoft,
                      },
                    ]}
                  >
                    <Text
                      style={[
                        styles.chipText,
                        { color: active ? colors.gold : colors.textMuted },
                      ]}
                    >
                      {t(SORT_LABELS[opt])}
                    </Text>
                  </Pressable>
                );
              })}
            </ScrollView>
          </View>
        ) : null}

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
          <View style={{ flex: 1 }} />
          <Text style={[styles.countText, { color: colors.textMuted }]}>
            {filtered.length} {t("resultsCount")}
          </Text>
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

      <Modal
        visible={exportOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setExportOpen(false)}
      >
        <Pressable
          style={styles.modalBackdrop}
          onPress={() => !exportBusy && setExportOpen(false)}
        >
          <Pressable
            onPress={(e) => e.stopPropagation()}
            style={[
              styles.exportCard,
              {
                backgroundColor: colors.royalDeep,
                borderColor: colors.gold,
              },
            ]}
          >
            <View style={styles.modalHeader}>
              <View style={{ flexDirection: "row", alignItems: "center", gap: 10 }}>
                <Feather name="download" size={18} color={colors.gold} />
                <Text style={[styles.modalTitle, { color: colors.gold }]}>
                  {t("exportHistory")}
                </Text>
              </View>
              <Pressable onPress={() => setExportOpen(false)} hitSlop={10}>
                <Feather name="x" size={20} color={colors.textMuted} />
              </Pressable>
            </View>
            <Text style={[styles.modalSub, { color: colors.textMuted }]}>
              {t("exportHistorySubtitle")} ({items.length})
            </Text>

            <Pressable
              onPress={() => handleExport("json")}
              disabled={!!exportBusy}
              style={[
                styles.exportRow,
                {
                  backgroundColor: colors.glassFill,
                  borderColor: colors.glassStrokeSoft,
                  opacity: exportBusy && exportBusy !== "json" ? 0.5 : 1,
                },
              ]}
            >
              <Feather name="code" size={18} color={colors.gold} />
              <Text style={[styles.exportRowText, { color: colors.text }]}>
                {t("exportAsJson")}
              </Text>
              {exportBusy === "json" ? (
                <ActivityIndicator color={colors.gold} />
              ) : (
                <Feather name="chevron-right" size={18} color={colors.textMuted} />
              )}
            </Pressable>

            <Pressable
              onPress={() => handleExport("csv")}
              disabled={!!exportBusy}
              style={[
                styles.exportRow,
                {
                  backgroundColor: colors.glassFill,
                  borderColor: colors.glassStrokeSoft,
                  opacity: exportBusy && exportBusy !== "csv" ? 0.5 : 1,
                },
              ]}
            >
              <Feather name="grid" size={18} color={colors.gold} />
              <Text style={[styles.exportRowText, { color: colors.text }]}>
                {t("exportAsCsv")}
              </Text>
              {exportBusy === "csv" ? (
                <ActivityIndicator color={colors.gold} />
              ) : (
                <Feather name="chevron-right" size={18} color={colors.textMuted} />
              )}
            </Pressable>
          </Pressable>
        </Pressable>
      </Modal>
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
  headingRow: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginTop: 8,
    marginBottom: 20,
  },
  heading: {
    fontFamily: "Inter_700Bold",
    fontSize: 36,
  },
  headingActions: {
    flexDirection: "row",
    gap: 8,
  },
  exportBtn: {
    flexDirection: "row",
    alignItems: "center",
    gap: 6,
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  exportBtnText: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: "uppercase",
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: "rgba(0,9,30,0.78)",
    alignItems: "center",
    justifyContent: "center",
    padding: 24,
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
  },
  exportCard: {
    width: "100%",
    maxWidth: 420,
    borderRadius: 22,
    borderWidth: 1,
    padding: 22,
    gap: 14,
  },
  exportRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 12,
    paddingHorizontal: 16,
    paddingVertical: 14,
    borderRadius: 14,
    borderWidth: 1,
  },
  exportRowText: {
    flex: 1,
    fontFamily: "Inter_600SemiBold",
    fontSize: 14,
  },
  searchRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: 10,
  },
  searchWrap: {
    flex: 1,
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
  filterToggle: {
    width: 46,
    height: 46,
    borderRadius: 23,
    borderWidth: 1,
    alignItems: "center",
    justifyContent: "center",
  },
  dotBadge: {
    position: "absolute",
    top: 8,
    right: 8,
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  controlsCard: {
    marginTop: 12,
    padding: 14,
    borderRadius: 16,
    borderWidth: 1,
  },
  controlsHeader: {
    flexDirection: "row",
    alignItems: "center",
    justifyContent: "space-between",
    marginBottom: 8,
  },
  controlsTitle: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1.4,
    textTransform: "uppercase",
    marginBottom: 8,
  },
  clearLink: {
    fontFamily: "Inter_700Bold",
    fontSize: 11,
    letterSpacing: 1.2,
    textTransform: "uppercase",
  },
  chipScroll: {
    gap: 8,
    paddingVertical: 2,
    paddingRight: 4,
  },
  chip: {
    paddingHorizontal: 14,
    paddingVertical: 8,
    borderRadius: 999,
    borderWidth: 1,
  },
  chipText: {
    fontFamily: "Inter_600SemiBold",
    fontSize: 12,
    letterSpacing: 0.6,
  },
  tabsRow: {
    flexDirection: "row",
    alignItems: "center",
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
  countText: {
    fontFamily: "Inter_500Medium",
    fontSize: 11,
    letterSpacing: 0.6,
  },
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
