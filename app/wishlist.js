import React, { useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  SectionList,
} from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import ScreenHeader from "../components/common/ScreenHeader";
import EmptyState from "../components/common/EmptyState";
import Skeleton from "../components/ui/Skeleton";
import { useWishlist, useWishlistToggle } from "../hooks/useWishlist";
import { fonts, sizes, radius, shadow } from "../constants/theme";
import { useTheme } from "../hooks/useTheme";
import { formatPrice } from "../utils/formatPrice";

export default function WishlistScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const { data: wishlistItems, isLoading, refetch } = useWishlist();
  const { mutate: toggleWishlist } = useWishlistToggle();
  const [refreshing, setRefreshing] = React.useState(false);
  const [activeTab, setActiveTab] = React.useState("product");

  const products = (wishlistItems || []).filter(
    (item) => item.itemType === "product",
  );
  const manufacturers = (wishlistItems || []).filter(
    (item) => item.itemType === "manufacturer",
  );
  const isEmpty = products.length === 0 && manufacturers.length === 0;

  const activeItems = activeTab === "product" ? products : manufacturers;

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="My Wishlist" showBack />

      {isLoading ? (
        <View style={{ padding: 16, gap: 12 }}>
          {[...Array(5)].map((_, i) => (
            <Skeleton key={i} height={80} borderRadius={12} />
          ))}
        </View>
      ) : isEmpty ? (
        <EmptyState
          icon="heart-outline"
          title="Your wishlist is empty"
          subtitle="Save products and manufacturers to quickly find them later."
          ctaLabel="Explore Products"
          onCta={() => router.replace("/(tabs)")}
        />
      ) : (
        <SectionList
          sections={[
            {
              title: activeTab === "product" ? "Products" : "Manufacturers",
              itemType: activeTab,
              data: activeItems,
            },
          ]}
          keyExtractor={(item, index) => `${activeTab}-${item._id}-${index}`}
          onRefresh={onRefresh}
          refreshing={refreshing}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingBottom: 20,
            paddingTop: 8,
          }}
          stickySectionHeadersEnabled={false}
          showsVerticalScrollIndicator={false}
          renderSectionHeader={({ section }) => (
            <View>
              <View style={styles.tabRow}>
                <TouchableOpacity
                  style={[
                    styles.tabBtn,
                    activeTab === "product" && styles.tabBtnActive,
                  ]}
                  onPress={() => setActiveTab("product")}
                >
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === "product" && styles.tabTextActive,
                    ]}
                  >
                    Products ({products.length})
                  </Text>
                </TouchableOpacity>
                <TouchableOpacity
                  style={[
                    styles.tabBtn,
                    activeTab === "manufacturer" && styles.tabBtnActive,
                  ]}
                  onPress={() => setActiveTab("manufacturer")}
                >
                  <Text
                    style={[
                      styles.tabText,
                      activeTab === "manufacturer" && styles.tabTextActive,
                    ]}
                  >
                    Manufacturers ({manufacturers.length})
                  </Text>
                </TouchableOpacity>
              </View>
              <Text style={styles.sectionTitle}>{section.title}</Text>
            </View>
          )}
          renderSectionFooter={({ section }) =>
            section.data.length === 0 ? (
              <Text style={styles.sectionEmpty}>
                No wishlisted {section.itemType}s yet.
              </Text>
            ) : null
          }
          renderItem={({ item, section }) => {
            const isProduct = section.itemType === "product";

            // FIX: expo-image crashes when source={{ uri: undefined }}.
            // Only pass a source object when the URI is a non-empty string.
            const rawUri = isProduct
              ? item.images?.[0] || item.imageUrl || item.model3D?.thumbnailUrl
              : item.profilePicture ||
                item.profileImage ||
                item.logoUrl ||
                item.imageUrl;
            const imageSource =
              typeof rawUri === "string" && rawUri.length > 0
                ? { uri: rawUri }
                : null;

            return (
              <TouchableOpacity
                style={[styles.item, shadow.sm]}
                onPress={() =>
                  router.push(
                    isProduct
                      ? `/product/${item._id}`
                      : `/manufacturer/${item._id}`,
                  )
                }
                activeOpacity={0.9}
              >
                {/* Image — show placeholder icon when no valid URI */}
                {imageSource ? (
                  <Image
                    source={imageSource}
                    style={styles.thumb}
                    contentFit="cover"
                  />
                ) : (
                  <View style={[styles.thumb, styles.thumbPlaceholder]}>
                    <Ionicons
                      name={isProduct ? "image-outline" : "business-outline"}
                      size={28}
                      color={colors.textPlaceholder}
                    />
                  </View>
                )}

                <View style={styles.info}>
                  <Text style={styles.name} numberOfLines={2}>
                    {isProduct
                      ? item.name
                      : item.businessName || item.name || "Manufacturer"}
                  </Text>
                  {isProduct ? (
                    <Text style={styles.price}>
                      {formatPrice(item.pricePerUnit)}
                    </Text>
                  ) : (
                    <Text style={styles.meta} numberOfLines={1}>
                      {item.location?.city
                        ? `${item.location.city}, ${item.location.country || ""}`
                        : "View profile"}
                    </Text>
                  )}
                </View>

                <TouchableOpacity
                  onPress={() =>
                    toggleWishlist({
                      itemId: item._id,
                      itemType: section.itemType,
                    })
                  }
                  hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
                >
                  <Ionicons name="heart" size={22} color={colors.error.text} />
                </TouchableOpacity>
              </TouchableOpacity>
            );
          }}
        />
      )}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    item: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 10,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
      gap: 12,
    },
    thumb: {
      width: 60,
      height: 60,
      borderRadius: radius.sm,
      backgroundColor: colors.backgroundAlt,
    },
    thumbPlaceholder: {
      alignItems: "center",
      justifyContent: "center",
    },
    info: { flex: 1 },
    name: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 4,
    },
    price: {
      fontFamily: fonts.display,
      fontSize: sizes.base,
      color: colors.primary,
    },
    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      color: colors.textPrimary,
      marginBottom: 10,
    },
    tabRow: {
      flexDirection: "row",
      gap: 8,
      marginBottom: 12,
    },
    tabBtn: {
      flex: 1,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      paddingVertical: 8,
      alignItems: "center",
    },
    tabBtnActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    tabText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    tabTextActive: {
      color: "#ffffff",
    },
    sectionEmpty: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      marginBottom: 12,
    },
    meta: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
  });
