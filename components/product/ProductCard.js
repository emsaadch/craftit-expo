import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import { useRouter } from "expo-router";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useWishlistStore } from "../../store/wishlistStore";
import { useWishlistToggle } from "../../hooks/useWishlist";
import { useTheme } from "../../hooks/useTheme";
import { formatPrice } from "../../utils/formatPrice";

/**
 * Product card for grids and carousels.
 * Shows product image, name, manufacturer, price, MOQ, wishlist heart.
 */
export default function ProductCard({ product, style }) {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isWishlisted = useWishlistStore((s) => s.has(product._id, "product"));
  const { mutate: toggleWishlist } = useWishlistToggle();

  const handlePress = () => router.push(`/product/${product._id}`);
  const handleManufacturerPress = (e) => {
    e.stopPropagation();
    if (product.manufacturer?._id) {
      router.push(`/manufacturer/${product.manufacturer._id}`);
    }
  };
  const handleWishlist = (e) => {
    e.stopPropagation();
    toggleWishlist({ itemId: product._id, itemType: "product" });
  };

  const imageUri = product.images?.[0] || product.imageUrl;

  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm, style]}
      onPress={handlePress}
      activeOpacity={0.9}
    >
      {/* Product Image */}
      <View style={styles.imageContainer}>
        {imageUri ? (
          <Image
            source={{ uri: imageUri }}
            style={styles.image}
            contentFit="cover"
            transition={200}
          />
        ) : product.model3dUrl ? (
          <View style={styles.placeholder3D}>
            <Ionicons name="cube-outline" size={48} color={colors.primary} />
            <Text style={styles.placeholder3DText}>3D Model Available</Text>
          </View>
        ) : (
          <View style={styles.placeholder3D}>
            <Ionicons name="image-outline" size={48} color={colors.textPlaceholder} />
          </View>
        )}

        {/* Wishlist button */}
        <TouchableOpacity
          style={styles.wishlistBtn}
          onPress={handleWishlist}
          hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
        >
          <View style={styles.wishlistBg}>
            <Ionicons
              name={isWishlisted ? "heart" : "heart-outline"}
              size={16}
              color={isWishlisted ? colors.error.text : colors.textSecondary}
            />
          </View>
        </TouchableOpacity>
        {/* Unverified badge */}
        {product.manufacturer?.verificationStatus === "unverified" && (
          <View style={styles.unverifiedBadge}>
            <Text style={styles.unverifiedText}>Unverified</Text>
          </View>
        )}
      </View>

      {/* Info */}
      <View style={styles.info}>
        <Text style={styles.name} numberOfLines={2}>
          {product.name}
        </Text>

        <TouchableOpacity onPress={handleManufacturerPress}>
          <Text style={styles.manufacturer} numberOfLines={1}>
            {product.manufacturer?.businessName || "Unknown Manufacturer"}
          </Text>
        </TouchableOpacity>

        <View style={styles.priceRow}>
          <Text style={styles.price}>{formatPrice(product.pricePerUnit)}</Text>
          {product.minimumOrderQuantity ? (
            <Text style={styles.moq}>MOQ: {product.minimumOrderQuantity}</Text>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      overflow: "hidden",
      flex: 1,
      margin: 6,
      borderWidth: 1,
      borderColor: colors.border,
    },
    imageContainer: {
      position: "relative",
      height: 150,
      backgroundColor: colors.backgroundAlt,
    },
    image: {
      width: "100%",
      height: "100%",
    },
    wishlistBtn: {
      position: "absolute",
      top: 8,
      right: 8,
    },
    wishlistBg: {
      width: 30,
      height: 30,
      borderRadius: 15,
      backgroundColor: "rgba(255,255,255,0.9)",
      alignItems: "center",
      justifyContent: "center",
    },
    unverifiedBadge: {
      position: "absolute",
      bottom: 8,
      left: 8,
      backgroundColor: colors.warning.bg,
      paddingHorizontal: 6,
      paddingVertical: 2,
      borderRadius: 4,
    },
    unverifiedText: {
      fontFamily: fonts.bodyMed,
      fontSize: 10,
      color: colors.warning.text,
    },
    info: {
      padding: 10,
    },
    name: {
      fontFamily: fonts.heading,
      fontSize: sizes.sm,
      color: colors.textPrimary,
      marginBottom: 4,
      lineHeight: sizes.sm * 1.4,
    },
    manufacturer: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.primary,
      marginBottom: 8,
    },
    priceRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    price: {
      fontFamily: fonts.display,
      fontSize: sizes.sm,
      color: colors.textPrimary,
    },
    moq: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.textSecondary,
    },
    placeholder3D: {
      flex: 1,
      justifyContent: "center",
      alignItems: "center",
      backgroundColor: colors.backgroundAlt,
    },
    placeholder3DText: {
      marginTop: 8,
      fontFamily: fonts.bodyMed,
      fontSize: sizes.xs,
      color: colors.primary,
    },
  });
