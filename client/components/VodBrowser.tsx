import React, {
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import {
  ActivityIndicator,
  FlatList,
  Pressable,
  StyleSheet,
  View,
  useWindowDimensions,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import { ThemedText } from "@/components/ThemedText";
import { ThemedView } from "@/components/ThemedView";
import { SearchBar } from "@/components/SearchBar";
import { CategoryChip } from "@/components/CategoryChip";
import { useTheme } from "@/hooks/useTheme";
import { BorderRadius, Spacing } from "@/constants/theme";
import type { VodCategory } from "@/lib/xtream-vod";

export interface PosterItem {
  id: string;
  name: string;
  image?: string;
  year?: string;
  rating?: string;
}

interface VodBrowserProps<T extends PosterItem> {
  title: string;
  icon: React.ComponentProps<typeof Ionicons>["name"];
  /** Stable key used to remember the selected category between visits. */
  memoryKey: string;
  loadCategories: () => Promise<VodCategory[]>;
  loadItems: (categoryId: string) => Promise<T[]>;
  onSelect: (item: T) => void;
}

const POSTER_MIN_WIDTH = 108;
const lastCategory = new Map<string, string>();

function Poster({
  item,
  width,
  onPress,
}: {
  item: PosterItem;
  width: number;
  onPress: () => void;
}) {
  const { theme } = useTheme();
  const [focused, setFocused] = useState(false);
  const [failed, setFailed] = useState(false);
  const meta = [item.year, item.rating ? `★ ${item.rating}` : ""]
    .filter(Boolean)
    .join("  ");

  return (
    <Pressable
      onPress={onPress}
      onFocus={() => setFocused(true)}
      onBlur={() => setFocused(false)}
      accessibilityRole="button"
      accessibilityLabel={item.name}
      style={[styles.poster, { width }]}
    >
      <View
        style={[
          styles.posterImage,
          {
            height: width * 1.5,
            backgroundColor: theme.backgroundDefault,
            borderColor: focused ? theme.primary : "transparent",
          },
        ]}
      >
        {item.image && !failed ? (
          <Image
            source={{ uri: item.image }}
            style={StyleSheet.absoluteFill}
            contentFit="cover"
            recyclingKey={item.id}
            transition={150}
            onError={() => setFailed(true)}
          />
        ) : (
          <View style={styles.posterFallback}>
            <Ionicons
              name="film-outline"
              size={28}
              color={theme.textSecondary}
            />
            <ThemedText
              type="caption"
              numberOfLines={4}
              style={[
                styles.posterFallbackText,
                { color: theme.textSecondary },
              ]}
            >
              {item.name}
            </ThemedText>
          </View>
        )}
      </View>
      <ThemedText type="small" numberOfLines={2} style={styles.posterTitle}>
        {item.name}
      </ThemedText>
      {meta ? (
        <ThemedText
          type="caption"
          style={[styles.posterMeta, { color: theme.textSecondary }]}
        >
          {meta}
        </ThemedText>
      ) : null}
    </Pressable>
  );
}

export function VodBrowser<T extends PosterItem>({
  title,
  icon,
  memoryKey,
  loadCategories,
  loadItems,
  onSelect,
}: VodBrowserProps<T>) {
  const insets = useSafeAreaInsets();
  const { theme } = useTheme();
  const { width } = useWindowDimensions();

  const [categories, setCategories] = useState<VodCategory[] | null>(null);
  const [categoryId, setCategoryId] = useState<string | null>(
    lastCategory.get(memoryKey) ?? null,
  );
  const [items, setItems] = useState<T[] | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [query, setQuery] = useState("");
  const [catQuery, setCatQuery] = useState("");
  const [reloadKey, setReloadKey] = useState(0);
  const requestId = useRef(0);

  useEffect(() => {
    let cancelled = false;
    setError(null);
    loadCategories()
      .then((cats) => {
        if (cancelled) return;
        setCategories(cats);
        setCategoryId((cur) =>
          cur && cats.some((c) => c.id === cur) ? cur : (cats[0]?.id ?? null),
        );
      })
      .catch((e) => !cancelled && setError(e?.message ?? String(e)));
    return () => {
      cancelled = true;
    };
  }, [loadCategories, reloadKey]);

  useEffect(() => {
    if (!categoryId) return;
    lastCategory.set(memoryKey, categoryId);
    const id = ++requestId.current;
    setItems(null);
    setError(null);
    loadItems(categoryId)
      .then((list) => id === requestId.current && setItems(list))
      .catch(
        (e) => id === requestId.current && setError(e?.message ?? String(e)),
      );
  }, [categoryId, loadItems, memoryKey, reloadKey]);

  const visibleCategories = useMemo(() => {
    if (!categories) return [];
    const q = catQuery.trim().toLowerCase();
    return q
      ? categories.filter((c) => c.name.toLowerCase().includes(q))
      : categories;
  }, [categories, catQuery]);

  const visibleItems = useMemo(() => {
    if (!items) return [];
    const q = query.trim().toLowerCase();
    return q ? items.filter((i) => i.name.toLowerCase().includes(q)) : items;
  }, [items, query]);

  const gutter = Spacing.md;
  const usable = width - insets.left - insets.right - gutter * 2;
  const columns = Math.max(2, Math.floor(usable / (POSTER_MIN_WIDTH + gutter)));
  const posterWidth = Math.floor((usable - gutter * (columns - 1)) / columns);

  const retry = useCallback(() => setReloadKey((k) => k + 1), []);

  const renderBody = () => {
    if (error) {
      return (
        <View style={styles.center}>
          <Ionicons name="alert-circle" size={36} color={theme.error} />
          <ThemedText type="body" style={styles.centerText}>
            {error}
          </ThemedText>
          <Pressable
            onPress={retry}
            accessibilityRole="button"
            style={[styles.retry, { backgroundColor: theme.primary + "25" }]}
          >
            <ThemedText type="body" style={{ color: theme.primary }}>
              Try again
            </ThemedText>
          </Pressable>
        </View>
      );
    }
    if (!categories || !items) {
      return (
        <View style={styles.center}>
          <ActivityIndicator size="large" color={theme.primary} />
        </View>
      );
    }
    if (visibleItems.length === 0) {
      return (
        <View style={styles.center}>
          <ThemedText type="body" style={{ color: theme.textSecondary }}>
            {query ? "No matches in this category" : "This category is empty"}
          </ThemedText>
        </View>
      );
    }
    return (
      <FlashList<T>
        key={columns}
        data={visibleItems}
        numColumns={columns}
        keyExtractor={(item) => item.id}
        renderItem={({ item }) => (
          <View style={{ paddingBottom: gutter }}>
            <Poster
              item={item}
              width={posterWidth}
              onPress={() => onSelect(item)}
            />
          </View>
        )}
        contentContainerStyle={{
          paddingHorizontal: gutter + insets.left,
          paddingBottom: insets.bottom + Spacing.lg,
        }}
        keyboardShouldPersistTaps="handled"
      />
    );
  };

  return (
    <ThemedView style={styles.container}>
      <View
        style={[
          styles.header,
          {
            paddingTop: insets.top + Spacing.sm,
            paddingLeft: insets.left + gutter,
            paddingRight: insets.right + gutter,
          },
        ]}
      >
        <View style={styles.titleRow}>
          <Ionicons name={icon} size={22} color={theme.primary} />
          <ThemedText type="h3" style={styles.title}>
            {title}
          </ThemedText>
          {items ? (
            <ThemedText type="small" style={{ color: theme.textSecondary }}>
              {visibleItems.length}
            </ThemedText>
          ) : null}
        </View>
        <SearchBar
          value={query}
          onChangeText={setQuery}
          placeholder={`Search this category`}
          onClear={() => setQuery("")}
        />
        {categories && categories.length > 12 ? (
          <View style={styles.catSearch}>
            <SearchBar
              value={catQuery}
              onChangeText={setCatQuery}
              placeholder={`Filter ${categories.length} categories`}
              onClear={() => setCatQuery("")}
            />
          </View>
        ) : null}
      </View>

      {visibleCategories.length > 0 ? (
        <FlatList
          horizontal
          data={visibleCategories}
          keyExtractor={(c) => c.id}
          showsHorizontalScrollIndicator={false}
          style={styles.chips}
          contentContainerStyle={{
            paddingHorizontal: gutter + insets.left,
            gap: Spacing.sm,
          }}
          renderItem={({ item }) => (
            <CategoryChip
              label={item.name}
              isActive={item.id === categoryId}
              onPress={() => {
                setQuery("");
                setCategoryId(item.id);
              }}
            />
          )}
        />
      ) : null}

      <View style={styles.body}>{renderBody()}</View>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  container: { flex: 1 },
  header: { gap: Spacing.sm },
  titleRow: {
    flexDirection: "row",
    alignItems: "center",
    gap: Spacing.sm,
  },
  title: { flex: 1 },
  catSearch: { opacity: 0.9 },
  chips: { flexGrow: 0, marginVertical: Spacing.sm },
  body: { flex: 1 },
  center: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.xl,
    gap: Spacing.md,
  },
  centerText: { textAlign: "center" },
  retry: {
    paddingHorizontal: Spacing.xl,
    paddingVertical: Spacing.sm,
    borderRadius: BorderRadius.full,
  },
  poster: {},
  posterImage: {
    borderRadius: BorderRadius.sm,
    overflow: "hidden",
    borderWidth: 2,
  },
  posterFallback: {
    flex: 1,
    alignItems: "center",
    justifyContent: "center",
    padding: Spacing.sm,
    gap: Spacing.xs,
  },
  posterFallbackText: { textAlign: "center" },
  posterTitle: { marginTop: Spacing.xs, fontWeight: "600" },
  posterMeta: { marginTop: 2 },
});
