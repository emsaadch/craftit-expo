import React, { useCallback } from "react";
import { View, StyleSheet } from "react-native";
import { FlashList } from "@shopify/flash-list";
import ProductCard from "./ProductCard";
import { ProductCardSkeleton } from "../ui/Skeleton";

/**
 * 2-column FlashList grid wrapper for products.
 * @param {Array} products - Array of product objects
 * @param {boolean} loading - Show skeletons
 * @param {function} onEndReached - Load more callback
 * @param {boolean} isFetchingNextPage
 * @param {object} ListHeaderComponent
 * @param {function} onRefresh
 * @param {boolean} refreshing
 */
export default function ProductGrid({
  products = [],
  loading,
  onEndReached,
  isFetchingNextPage,
  ListHeaderComponent,
  onRefresh,
  refreshing,
}) {
  const keyExtractor = useCallback((item) => item._id, []);
  const renderProductItem = useCallback(
    ({ item }) => <ProductGridItem product={item} />,
    [],
  );

  if (loading && products.length === 0) {
    return (
      <View style={styles.skeletonGrid}>
        {[...Array(6)].map((_, i) => (
          <View key={i} style={styles.skeletonItem}>
            <ProductCardSkeleton />
          </View>
        ))}
      </View>
    );
  }

  return (
    <FlashList
      data={products}
      numColumns={2}
      renderItem={renderProductItem}
      keyExtractor={keyExtractor}
      estimatedItemSize={250}
      onEndReached={onEndReached}
      onEndReachedThreshold={0.3}
      ListHeaderComponent={ListHeaderComponent}
      onRefresh={onRefresh}
      refreshing={refreshing || false}
      contentContainerStyle={styles.container}
      showsVerticalScrollIndicator={false}
    />
  );
}

const ProductGridItem = React.memo(function ProductGridItem({ product }) {
  return <ProductCard product={product} />;
});

const styles = StyleSheet.create({
  container: {
    paddingHorizontal: 8,
    paddingBottom: 20,
  },
  skeletonGrid: {
    flexDirection: "row",
    flexWrap: "wrap",
    paddingHorizontal: 8,
  },
  skeletonItem: {
    width: "50%",
    padding: 6,
  },
});
