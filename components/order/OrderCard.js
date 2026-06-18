import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import OrderStatusBadge from "./OrderStatusBadge";
import { formatAbsolute } from "../../utils/formatDate";
import { formatPrice } from "../../utils/formatPrice";

export default function OrderCard({ order, style }) {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const shortId =
    order.orderNumber || order._id?.slice(-8).toUpperCase() || "—";
  const imageUri = order.product?.images?.[0] || order.product?.imageUrl || order.product?.model3D?.thumbnailUrl;

  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm, style]}
      onPress={() => router.push(`/order/${order._id}`)}
      activeOpacity={0.9}
    >
      <View style={styles.row}>
        {/* Thumbnail */}
        <Image
          source={imageUri ? { uri: imageUri } : null}
          style={styles.thumbnail}
          contentFit="cover"
        />

        {/* Info */}
        <View style={styles.info}>
          <View style={styles.headerRow}>
            <Text style={styles.orderId} numberOfLines={1}>
              #{shortId}
            </Text>
            <OrderStatusBadge
              status={order.status}
              size="sm"
              style={styles.statusBadge}
            />
          </View>

          <Text style={styles.productName} numberOfLines={1}>
            {order.product?.name || "Product"}
          </Text>

          <Text style={styles.manufacturer} numberOfLines={1}>
            {order.manufacturer?.businessName || ""}
          </Text>

          <View style={styles.footerRow}>
            <Text style={styles.date}>{formatAbsolute(order.createdAt)}</Text>
            <Text style={styles.price}>{formatPrice(order.totalAmount)}</Text>
          </View>
        </View>
      </View>

      {/* Track link for shipped orders */}
      {order.status === "shipped" && (
        <TouchableOpacity
          style={styles.trackLink}
          onPress={() => router.push(`/order/${order._id}`)}
        >
          <Ionicons name="navigate-outline" size={14} color={colors.primary} />
          <Text style={styles.trackText}>Track Shipment</Text>
        </TouchableOpacity>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 12,
      marginHorizontal: 16,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    row: {
      flexDirection: "row",
      alignItems: "flex-start",
    },
    thumbnail: {
      width: 64,
      height: 64,
      borderRadius: radius.sm,
      backgroundColor: colors.backgroundAlt,
      marginRight: 12,
    },
    info: {
      flex: 1,
    },
    headerRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 4,
      gap: 8,
    },
    orderId: {
      fontFamily: fonts.mono,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      flex: 1,
      marginRight: 4,
    },
    statusBadge: {
      maxWidth: "60%",
      alignSelf: "flex-start",
    },
    productName: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 2,
    },
    manufacturer: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      marginBottom: 6,
    },
    footerRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
    },
    date: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
    price: {
      fontFamily: fonts.display,
      fontSize: sizes.base,
      color: colors.textPrimary,
    },
    trackLink: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      marginTop: 10,
      paddingTop: 10,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    trackText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.primary,
    },
  });
