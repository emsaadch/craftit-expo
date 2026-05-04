import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  TextInput,
  Platform,
  KeyboardAvoidingView,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ProductCard from "../components/product/ProductCard";
import EmptyState from "../components/common/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useProductList } from "../hooks/useProducts";
import { fonts, sizes, radius } from "../constants/theme";
import { useTheme } from "../hooks/useTheme";

export default function SearchScreen() {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [query, setQuery] = useState("");
  const [submittedQuery, setSubmittedQuery] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");

  const filters = {};
  if (submittedQuery) filters.search = submittedQuery;
  if (selectedCategory) filters.category = selectedCategory;

  const { data, isLoading, fetchNextPage, hasNextPage } =
    useProductList(filters);
  const products = data?.pages?.flatMap((p) => p.products) ?? [];

  const categories = useMemo(() => {
    const serverCategories = data?.pages?.[0]?.meta?.categories;
    if (!Array.isArray(serverCategories)) return [];
    return serverCategories.filter(Boolean);
  }, [data]);

  useEffect(() => {
    if (!selectedCategory) return;
    if (categories.length === 0) return;
    if (!categories.includes(selectedCategory)) {
      setSelectedCategory("");
    }
  }, [categories, selectedCategory]);

  return (
    <KeyboardAvoidingView
      style={[styles.screen, { paddingTop: insets.top }]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      {/* Search input */}
      <View style={styles.searchHeader}>
        <TouchableOpacity onPress={() => router.back()} style={styles.backBtn}>
          <Ionicons name="arrow-back" size={24} color={colors.textPrimary} />
        </TouchableOpacity>
        <View style={styles.searchInputContainer}>
          <Ionicons
            name="search-outline"
            size={16}
            color={colors.textPlaceholder}
          />
          <TextInput
            style={styles.searchInput}
            placeholder="Search products..."
            placeholderTextColor={colors.textPlaceholder}
            value={query}
            onChangeText={setQuery}
            onSubmitEditing={() => setSubmittedQuery(query)}
            returnKeyType="search"
            autoFocus
          />
          {query ? (
            <TouchableOpacity
              onPress={() => {
                setQuery("");
                setSubmittedQuery("");
              }}
            >
              <Ionicons
                name="close-circle"
                size={16}
                color={colors.textPlaceholder}
              />
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* Category filter — fixed height so it never collapses when keyboard opens */}
      <View style={styles.categoriesWrapper}>
        <FlatList
          data={categories}
          horizontal
          keyExtractor={(c) => c}
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            gap: 8,
            paddingBottom: 10,
          }}
          renderItem={({ item }) => (
            <TouchableOpacity
              style={[
                styles.chip,
                selectedCategory === item && styles.chipActive,
              ]}
              onPress={() =>
                setSelectedCategory(selectedCategory === item ? "" : item)
              }
            >
              <Text
                style={[
                  styles.chipText,
                  selectedCategory === item && styles.chipTextActive,
                ]}
              >
                {item}
              </Text>
            </TouchableOpacity>
          )}
        />
      </View>

      {/* Results — flex:1 so it fills the remaining space */}
      <View style={styles.resultsContainer}>
        {isLoading ? (
          <View style={styles.skeletonGrid}>
            {[...Array(4)].map((_, i) => (
              <Skeleton
                key={i}
                height={200}
                borderRadius={12}
                style={{ flex: 1, margin: 8 }}
              />
            ))}
          </View>
        ) : (
          <FlatList
            data={products}
            numColumns={2}
            keyExtractor={(item) => item._id}
            renderItem={({ item }) => <ProductCard product={item} />}
            onEndReached={() => hasNextPage && fetchNextPage()}
            onEndReachedThreshold={0.3}
            contentContainerStyle={{ paddingHorizontal: 8, paddingBottom: 20 }}
            showsVerticalScrollIndicator={false}
            // Ensures tapping category chips while keyboard is open works
            keyboardShouldPersistTaps="handled"
            ListEmptyComponent={
              submittedQuery || selectedCategory ? (
                <EmptyState
                  icon="search-outline"
                  title="No results"
                  subtitle={`No products found for "${submittedQuery || selectedCategory}"`}
                />
              ) : (
                <EmptyState
                  icon="search-outline"
                  title="Search CraftIt"
                  subtitle="Find products by name, category, or keyword"
                />
              )
            }
          />
        )}
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    searchHeader: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 10,
      gap: 10,
    },
    backBtn: { padding: 4 },
    searchInputContainer: {
      flex: 1,
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
      gap: 8,
    },
    searchInput: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textPrimary,
    },
    // Fixed-height wrapper — category row never collapses when keyboard appears
    categoriesWrapper: {
      height: 44,
      flexShrink: 0,
    },
    chip: {
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    chipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    chipText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    chipTextActive: { color: "#ffffff" },
    // Takes all remaining space below categories
    resultsContainer: {
      flex: 1,
    },
    skeletonGrid: { flexDirection: "row", flexWrap: "wrap", padding: 8 },
  });
