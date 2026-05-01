import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatRelative } from "../../utils/formatDate";

/**
 * Single notification list item.
 * @param {Object} notification
 * @param {function} onPress
 */
export default function NotificationItem({ notification, onPress }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const typeIcons = useMemo(
    () => ({
      order_placed: { name: "receipt-outline", color: colors.info.text },
      order_accepted: {
        name: "checkmark-circle-outline",
        color: colors.success.text,
      },
      order_rejected: {
        name: "close-circle-outline",
        color: colors.error.text,
      },
      order_shipped: { name: "navigate-outline", color: colors.info.text },
      order_completed: { name: "trophy-outline", color: colors.success.text },
      order_cancelled: { name: "ban-outline", color: colors.textSecondary },
      new_message: {
        name: "chatbubble-ellipses-outline",
        color: colors.primary,
      },
      payment_received: { name: "card-outline", color: colors.success.text },
      payment_refunded: {
        name: "return-down-back-outline",
        color: colors.warning.text,
      },
      dispute_resolved: {
        name: "shield-checkmark-outline",
        color: colors.success.text,
      },
      group_buy_completed: { name: "people-outline", color: colors.secondary },
      group_buy_cancelled: {
        name: "people-outline",
        color: colors.textSecondary,
      },
    }),
    [colors],
  );

  const iconConfig = typeIcons[notification.type] || {
    name: "notifications-outline",
    color: colors.primary,
  };

  return (
    <TouchableOpacity
      style={[styles.item, !notification.read && styles.unreadItem]}
      onPress={() => onPress(notification)}
      activeOpacity={0.85}
    >
      {/* Icon */}
      <View
        style={[
          styles.iconCircle,
          { backgroundColor: iconConfig.color + "15" },
        ]}
      >
        <Ionicons name={iconConfig.name} size={20} color={iconConfig.color} />
      </View>

      {/* Content */}
      <View style={styles.content}>
        <Text
          style={[styles.title, !notification.read && styles.titleUnread]}
          numberOfLines={2}
        >
          {notification.title}
        </Text>
        {notification.body ? (
          <Text style={styles.body} numberOfLines={2}>
            {notification.body}
          </Text>
        ) : null}
        <Text style={styles.time}>
          {formatRelative(notification.createdAt)}
        </Text>
      </View>

      {/* Unread dot */}
      {!notification.read && <View style={styles.unreadDot} />}
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    item: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
      backgroundColor: colors.surface,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    unreadItem: {
      backgroundColor: colors.primary + "05",
    },
    iconCircle: {
      width: 42,
      height: 42,
      borderRadius: 21,
      alignItems: "center",
      justifyContent: "center",
      flexShrink: 0,
    },
    content: {
      flex: 1,
    },
    title: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textBody,
      marginBottom: 2,
      lineHeight: sizes.base * 1.4,
    },
    titleUnread: {
      fontFamily: fonts.bodyBold,
      color: colors.textPrimary,
    },
    body: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      marginBottom: 4,
      lineHeight: sizes.sm * 1.5,
    },
    time: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textPlaceholder,
    },
    unreadDot: {
      width: 8,
      height: 8,
      borderRadius: 4,
      backgroundColor: colors.primary,
      marginTop: 6,
      flexShrink: 0,
    },
  });
