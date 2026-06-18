import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useRouter } from "expo-router";
import Avatar from "../ui/Avatar";
import OrderStatusBadge from "../order/OrderStatusBadge";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatRelative } from "../../utils/formatDate";

/**
 * Conversation card for the Messages inbox list.
 * Shows: manufacturer avatar, name, order number, last message preview, timestamp, unread count.
 */
export default function ConversationCard({ conversation, style }) {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { order, manufacturer, lastMessage, unreadCount } = conversation;
  const shortManufacturerName = manufacturer?.businessName
    ? manufacturer.businessName.split(" ").slice(0, 2).join(" ")
    : "Manufacturer";
  const displayOrderNumber =
    order?.orderNumber ||
    (order?._id ? order._id.slice(0, 8).toUpperCase() : "-");

  const handlePress = () => {
    router.push({
      pathname: `/order/${order._id}/chat`,
      params: { contextType: conversation.contextType }
    });
  };

  return (
    <TouchableOpacity
      style={[
        styles.card,
        unreadCount > 0 && styles.unreadCard,
        shadow.sm,
        style,
      ]}
      onPress={handlePress}
      activeOpacity={0.9}
    >
      <Avatar
        uri={manufacturer?.profileImage}
        name={manufacturer?.businessName}
        size="lg"
        style={{ marginRight: 12 }}
      />

      <View style={styles.content}>
        <View style={styles.topRow}>
          <Text
            style={[styles.name, unreadCount > 0 && styles.nameBold]}
            numberOfLines={1}
          >
            {shortManufacturerName}
          </Text>
          <Text style={styles.time}>
            {lastMessage?.createdAt
              ? formatRelative(lastMessage.createdAt)
              : ""}
          </Text>
        </View>

        <Text style={styles.orderNum} numberOfLines={1}>
          Order #{displayOrderNumber}
        </Text>

        <View style={styles.bottomRow}>
          <Text
            style={[styles.preview, unreadCount > 0 && styles.previewBold]}
            numberOfLines={1}
          >
            {lastMessage?.content || "No messages yet"}
          </Text>

          <View style={styles.rightIcons}>
            <OrderStatusBadge status={order?.status} size="sm" />
            {unreadCount > 0 && (
              <View style={styles.badge}>
                <Text style={styles.badgeText}>
                  {unreadCount > 99 ? "99+" : unreadCount}
                </Text>
              </View>
            )}
          </View>
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 14,
      marginHorizontal: 16,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
      alignItems: "center",
    },
    unreadCard: {
      borderColor: colors.primary + "30",
      backgroundColor: colors.primary + "04",
    },
    content: {
      flex: 1,
    },
    topRow: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 2,
    },
    name: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textPrimary,
      flex: 1,
    },
    nameBold: {
      fontFamily: fonts.bodyBold,
    },
    time: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      marginLeft: 8,
    },
    orderNum: {
      fontFamily: fonts.mono,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      marginBottom: 4,
    },
    bottomRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    preview: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      flex: 1,
      marginRight: 8,
    },
    previewBold: {
      fontFamily: fonts.bodyMed,
      color: colors.textBody,
    },
    rightIcons: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    badge: {
      backgroundColor: colors.primary,
      borderRadius: radius.full,
      minWidth: 18,
      height: 18,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 4,
    },
    badgeText: {
      fontFamily: fonts.bodyBold,
      fontSize: 10,
      color: "#ffffff",
    },
  });
