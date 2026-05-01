import React, { useState, useCallback, useMemo, useEffect } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  FlatList,
} from "react-native";
import { useRouter } from "expo-router";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";

import ProductCard from "../../components/product/ProductCard";
import ProductGrid from "../../components/product/ProductGrid";
import {
  useProductList,
  useSuggestedProducts,
  useRecentlyViewed,
} from "../../hooks/useProducts";
import { useWishlist } from "../../hooks/useWishlist";
import { fonts, sizes, radius } from "../../constants/theme";
import { useGroupBuys } from "../../hooks/useGroupBuys";
import { useThemeStore } from "../../store/themeStore";
import { useTheme } from "../../hooks/useTheme";
import { formatPrice } from "../../utils/formatPrice";
import { formatCountdown } from "../../utils/formatDate";

const DEFAULT_CATEGORIES = [
  { id: "", label: "All" },
  { id: "Electronics", label: "Electronics" },
  { id: "Mechanical", label: "Mechanical" },
  { id: "Textile", label: "Textile" },
  { id: "Plastics", label: "Plastics" },
  { id: "Metal", label: "Metal" },
  { id: "Wood", label: "Wood" },
  { id: "Packaging", label: "Packaging" },
];

export default function ExploreScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const mode = useThemeStore((s) => s.mode);
  const toggleMode = useThemeStore((s) => s.toggleMode);
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const [selectedCategory, setSelectedCategory] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const [isThemeSwitching, setIsThemeSwitching] = useState(false);
  const [availableCategories, setAvailableCategories] =
    useState(DEFAULT_CATEGORIES);

  const filters = selectedCategory ? { category: selectedCategory } : {};

  const {
    data,
    isLoading,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
    refetch,
  } = useProductList(filters);

  const { data: suggested } = useSuggestedProducts();
  const { data: recentlyViewed } = useRecentlyViewed();
  const { data: groupBuys } = useGroupBuys({ limit: 5 });

  // Hydrate wishlist once
  useWishlist();

  const products = data?.pages?.flatMap((p) => p.products) ?? [];

  const serverCategories = useMemo(() => {
    const list = data?.pages?.[0]?.meta?.categories;
    if (!Array.isArray(list) || list.length === 0) return null;

    return [
      { id: "", label: "All" },
      ...list
        .filter(Boolean)
        .map((category) => ({ id: category, label: category })),
    ];
  }, [data]);

  useEffect(() => {
    if (serverCategories) {
      setAvailableCategories(serverCategories);
    }
  }, [serverCategories]);

  const showSkeleton = isLoading && products.length === 0;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const handleOpenSearch = useCallback(() => {
    router.push("/search");
  }, [router]);

  const handleOpenGroupBuys = useCallback(() => {
    router.push("/group-buy");
  }, [router]);

  const renderSuggestedItem = useCallback(
    ({ item }) => (
      <View style={styles.productPreviewWrap}>
        <ProductCard product={item} />
      </View>
    ),
    [styles.productPreviewWrap],
  );

  const renderRecentlyViewedItem = useCallback(
    ({ item }) => (
      <View style={styles.productPreviewWrap}>
        <ProductCard product={item} />
      </View>
    ),
    [styles.productPreviewWrap],
  );

  const renderGroupBuyItem = useCallback(
    ({ item }) => (
      <TouchableOpacity
        style={styles.groupBuyCard}
        onPress={() => router.push(`/group-buy/${item._id}`)}
        activeOpacity={0.9}
      >
        <Text style={styles.gbTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <Text style={styles.gbFrom}>
          from {formatPrice(item.tiers?.[0]?.pricePerUnit || 0)}
        </Text>
        <Text style={styles.gbCountdown}>{formatCountdown(item.endDate)}</Text>
        <View style={styles.gbParticipants}>
          <Ionicons name="people-outline" size={12} color={colors.secondary} />
          <Text style={styles.gbParticipantsText}>
            {item.currentParticipants || 0} joined
          </Text>
        </View>
      </TouchableOpacity>
    ),
    [colors.secondary, router, styles],
  );

  const handleCategoryPress = useCallback((id) => {
    setSelectedCategory((prev) => (prev === id ? "" : id));
  }, []);

  const renderCategoryChip = useCallback(
    ({ item }) => (
      <TouchableOpacity
        style={[
          styles.categoryChip,
          selectedCategory === item.id && styles.categoryChipActive,
        ]}
        onPress={() => handleCategoryPress(item.id)}
      >
        <Text
          style={[
            styles.categoryChipText,
            selectedCategory === item.id && styles.categoryChipTextActive,
          ]}
        >
          {item.label}
        </Text>
      </TouchableOpacity>
    ),
    [handleCategoryPress, selectedCategory, styles],
  );

  const handleProductsEndReached = useCallback(() => {
    if (hasNextPage) {
      fetchNextPage();
    }
  }, [fetchNextPage, hasNextPage]);

  const handleThemeToggle = useCallback(async () => {
    if (isThemeSwitching) return;
    setIsThemeSwitching(true);
    try {
      await toggleMode();
    } catch (_error) {
      // Ignore and keep current theme if toggling fails.
    } finally {
      setIsThemeSwitching(false);
    }
  }, [isThemeSwitching, toggleMode]);

  const listHeader = useMemo(
    () => (
      <View>
        {!selectedCategory && suggested?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Suggested for You</Text>
            <FlatList
              data={suggested}
              horizontal
              keyExtractor={(item) => item._id}
              renderItem={renderSuggestedItem}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalContentPadded}
            />
          </View>
        )}

        {!selectedCategory && recentlyViewed?.length > 0 && (
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Recently Viewed</Text>
            <FlatList
              data={recentlyViewed}
              horizontal
              keyExtractor={(item) => item._id}
              renderItem={renderRecentlyViewedItem}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.horizontalContentPadded}
            />
          </View>
        )}

        {!selectedCategory && groupBuys?.length > 0 && (
          <View style={styles.section}>
            <View style={styles.sectionTitleRow}>
              <Text
                style={[
                  styles.sectionTitle,
                  { marginHorizontal: 0, marginBottom: 0 },
                ]}
              >
                Active Group Buys
              </Text>
              <TouchableOpacity onPress={handleOpenGroupBuys}>
                <Text style={styles.seeAllText}>See all</Text>
              </TouchableOpacity>
            </View>
            <FlatList
              data={groupBuys}
              horizontal
              keyExtractor={(item) => item._id}
              renderItem={renderGroupBuyItem}
              showsHorizontalScrollIndicator={false}
              contentContainerStyle={styles.groupBuyContent}
            />
          </View>
        )}

        <Text style={[styles.sectionTitle, styles.productsTitle]}>
          {selectedCategory ? `${selectedCategory} Products` : "All Products"}
        </Text>
      </View>
    ),
    [
      colors.secondary,
      groupBuys,
      handleOpenGroupBuys,
      recentlyViewed,
      renderGroupBuyItem,
      renderRecentlyViewedItem,
      renderSuggestedItem,
      selectedCategory,
      styles,
      suggested,
    ],
  );

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.logo}>CraftIt</Text>
        <TouchableOpacity
          style={styles.themeToggle}
          onPress={handleThemeToggle}
          disabled={isThemeSwitching}
          activeOpacity={0.8}
          accessibilityRole="button"
          accessibilityLabel={
            mode === "dark" ? "Switch to light mode" : "Switch to dark mode"
          }
        >
          <Ionicons
            name={mode === "dark" ? "sunny-outline" : "moon-outline"}
            size={18}
            color={colors.textPrimary}
          />
        </TouchableOpacity>
      </View>

      <TouchableOpacity
        style={styles.searchBar}
        onPress={handleOpenSearch}
        activeOpacity={0.8}
      >
        <Ionicons
          name="search-outline"
          size={18}
          color={colors.textPlaceholder}
        />
        <Text style={styles.searchPlaceholder}>
          Search products, manufacturers...
        </Text>
      </TouchableOpacity>

      <FlatList
        data={availableCategories}
        horizontal
        keyExtractor={(c) => c.id}
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.categoriesContainer}
        renderItem={renderCategoryChip}
        style={styles.categoriesList}
      />

      <ProductGrid
        products={products}
        loading={showSkeleton}
        onEndReached={handleProductsEndReached}
        isFetchingNextPage={isFetchingNextPage}
        ListHeaderComponent={listHeader}
        onRefresh={onRefresh}
        refreshing={refreshing}
      />
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 12,
    },
    themeToggle: {
      width: 36,
      height: 36,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
    },
    logo: {
      fontFamily: fonts.display,
      fontSize: sizes["2xl"],
      color: colors.primary,
      letterSpacing: -0.5,
    },
    searchBar: {
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 16,
      marginBottom: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 11,
      gap: 8,
    },
    searchPlaceholder: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textPlaceholder,
    },
    categoriesList: { flexGrow: 0, marginBottom: 8 },
    categoriesContainer: { paddingHorizontal: 16, gap: 8 },
    categoryChip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    categoryChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    categoryChipText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    categoryChipTextActive: { color: "#ffffff" },
    section: { marginBottom: 20 },
    sectionTitleRow: {
      marginHorizontal: 16,
      marginBottom: 12,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      color: colors.textPrimary,
      marginBottom: 12,
      marginHorizontal: 16,
    },
    productsTitle: {
      marginHorizontal: 16,
      marginBottom: 0,
      marginTop: 8,
    },
    horizontalContentPadded: { paddingHorizontal: 16 },
    productPreviewWrap: { width: 160 },
    groupBuyContent: { paddingHorizontal: 16, gap: 12 },
    seeAllText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.primary,
    },
    groupBuyCard: {
      width: 180,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.secondary + "30",
      gap: 4,
    },
    gbTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.sm,
      color: colors.textPrimary,
    },
    gbFrom: {
      fontFamily: fonts.display,
      fontSize: sizes.sm,
      color: colors.primary,
    },
    gbCountdown: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.warning.text,
    },
    gbParticipants: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 4,
    },
    gbParticipantsText: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.secondary,
    },
  });
