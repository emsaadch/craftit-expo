import React, { useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ScreenHeader from "../../components/common/ScreenHeader";
import LoadingOverlay from "../../components/common/LoadingOverlay";
import ErrorView from "../../components/common/ErrorView";
import VerificationBadge from "../../components/manufacturer/VerificationBadge";
import ProductCard from "../../components/product/ProductCard";
import Avatar from "../../components/ui/Avatar";
import { useManufacturer } from "../../hooks/useManufacturers";
import { useProductList } from "../../hooks/useProducts";
import { useWishlistStore } from "../../store/wishlistStore";
import { useWishlistToggle } from "../../hooks/useWishlist";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

export default function ManufacturerProfileScreen() {
  const { id } = useLocalSearchParams();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const {
    data: manufacturer,
    isLoading,
    isError,
    refetch,
  } = useManufacturer(id);
  const { data: productData } = useProductList({
    manufacturerId: id,
    limit: 20,
  });
  const isWishlisted = useWishlistStore((s) => s.has(id, "manufacturer"));
  const { mutate: toggleWishlist } = useWishlistToggle();
  const products = productData?.pages?.flatMap((p) => p.products) ?? [];

  if (isLoading) return <LoadingOverlay message="Loading manufacturer..." />;
  if (isError) return <ErrorView onRetry={refetch} />;
  if (!manufacturer) return null;

  const m = manufacturer;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Manufacturer Profile" showBack />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
      >
        {/* Header */}
        <View style={styles.profileHeader}>
          <Avatar uri={m.profileImage} name={m.businessName} size="xl" />
          <Text style={styles.businessName}>{m.businessName}</Text>
          <VerificationBadge
            status={m.verificationStatus}
            style={{ marginTop: 6 }}
          />
          <TouchableOpacity
            style={[
              styles.wishlistBtn,
              isWishlisted && styles.wishlistBtnActive,
            ]}
            onPress={() =>
              toggleWishlist({ itemId: id, itemType: "manufacturer" })
            }
            activeOpacity={0.85}
          >
            <Ionicons
              name={isWishlisted ? "heart" : "heart-outline"}
              size={16}
              color={isWishlisted ? colors.error.text : colors.textSecondary}
            />
            <Text style={styles.wishlistText}>
              {isWishlisted ? "Wishlisted" : "Add to wishlist"}
            </Text>
          </TouchableOpacity>
          {m.location?.city && (
            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={14}
                color={colors.textSecondary}
              />
              <Text style={styles.location}>
                {m.location.city}, {m.location.country}
              </Text>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Stats row */}
          <View style={[styles.statsCard, shadow.sm]}>
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{m.completedOrders || 0}</Text>
              <Text style={styles.statLabel}>Orders</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>
                {m.averageRating?.toFixed(1) || "—"}
              </Text>
              <Text style={styles.statLabel}>Rating</Text>
            </View>
            <View style={styles.statDivider} />
            <View style={styles.statItem}>
              <Text style={styles.statValue}>{m.responseTime || "< 24h"}</Text>
              <Text style={styles.statLabel}>Response</Text>
            </View>
          </View>

          {/* About */}
          {m.description && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>About</Text>
              <Text style={styles.bodyText}>{m.description}</Text>
            </View>
          )}

          {/* Capabilities */}
          {m.capabilities?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Capabilities</Text>
              <View style={styles.capsRow}>
                {m.capabilities.map((cap, i) => (
                  <View key={i} style={styles.capChip}>
                    <Text style={styles.capChipText}>{cap}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Products */}
          {products.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>
                Products ({products.length})
              </Text>
              <FlatList
                data={products}
                numColumns={2}
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => <ProductCard product={item} />}
                scrollEnabled={false}
              />
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    profileHeader: {
      alignItems: "center",
      paddingVertical: 28,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    businessName: {
      fontFamily: fonts.display,
      fontSize: sizes["2xl"],
      color: colors.textPrimary,
      marginTop: 14,
    },
    wishlistBtn: {
      marginTop: 10,
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      paddingHorizontal: 12,
      paddingVertical: 7,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.full,
      backgroundColor: colors.backgroundAlt,
    },
    wishlistBtnActive: {
      borderColor: colors.error.text + "55",
      backgroundColor: colors.error.bg,
    },
    wishlistText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textPrimary,
    },
    locationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 6,
    },
    location: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    content: { padding: 16 },
    statsCard: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      marginBottom: 20,
      overflow: "hidden",
      borderWidth: 1,
      borderColor: colors.border,
    },
    statItem: { flex: 1, alignItems: "center", paddingVertical: 16 },
    statValue: {
      fontFamily: fonts.display,
      fontSize: sizes.xl,
      color: colors.textPrimary,
      marginBottom: 2,
    },
    statLabel: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
    statDivider: { width: 1, backgroundColor: colors.border },
    section: { marginBottom: 24 },
    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.xl,
      color: colors.textPrimary,
      marginBottom: 12,
    },
    bodyText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.7,
    },
    capsRow: { flexDirection: "row", flexWrap: "wrap", gap: 8 },
    capChip: {
      backgroundColor: colors.primary + "10",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: radius.full,
    },
    capChipText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.primary,
    },
  });
