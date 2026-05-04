import React, { useCallback } from "react";
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  SectionList,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import NotificationItem from "../../components/notification/NotificationItem";
import EmptyState from "../../components/common/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import {
  useNotifications,
  useMarkNotificationRead,
  useMarkAllNotificationsRead,
} from "../../hooks/useNotifications";
import { useAuthStore } from "../../store/authStore";
import { getDateGroupLabel } from "../../utils/formatDate";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { showToast } from "../../components/ui/Toast";

/**
 * Map a notification to a mobile route.
 *
 * Strategy (in order of priority):
 * 1. Use relatedType + referenceId for a direct deep link.
 * 2. Parse the `link` field (web path) and map to mobile equivalents.
 * 3. Return a list-level fallback so we never navigate to a broken detail page.
 * 4. Return null if there is genuinely nothing to navigate to.
 */
const getNavRoute = (notification) => {
  const ref = notification.referenceId || notification.relatedId;
  const type = notification.type;
  const relatedType = notification.relatedType;
  const link = notification.link || "";

  // ── 1. Direct deep-link using relatedType + referenceId ─────────────────
  if (ref) {
    // Order-related — check ObjectId validity FIRST for a direct deep-link,
    // fall back to the list page only when ref is missing or invalid
    if (
      relatedType === "order" ||
      [
        "order_placed",
        "order_accepted",
        "order_rejected",
        "order_in_production",
        "order_shipped",
        "order_completed",
        "order_cancelled",
        "payment_received",
        "payment_refunded",
        "dispute_opened",
        "dispute_resolved",
      ].includes(type)
    ) {
      if (/^[a-fA-F0-9]{24}$/.test(String(ref))) return `/order/${ref}`;
      return `/(tabs)/orders`;
    }

    // New message → order chat
    if (type === "new_message" && /^[a-fA-F0-9]{24}$/.test(String(ref))) {
      return `/order/${ref}/chat`;
    }

    // RFQ / bid
    if (
      relatedType === "rfq" ||
      ["rfq_created", "rfq_closed", "rfq_expired"].includes(type)
    ) {
      if (/^[a-fA-F0-9]{24}$/.test(String(ref))) return `/rfq/${ref}`;
      return `/(tabs)/orders`; // RFQ tab — handled by segment state in orders screen
    }

    if (
      relatedType === "bid" ||
      ["bid_received", "bid_accepted", "bid_rejected", "bid_updated"].includes(
        type,
      )
    ) {
      if (/^[a-fA-F0-9]{24}$/.test(String(ref))) return `/rfq/bid/${ref}`;
      return `/(tabs)/orders`;
    }

    // Group buy
    if (
      relatedType === "group_buy" ||
      [
        "group_buy_joined",
        "group_buy_tier_reached",
        "group_buy_completed",
        "group_buy_cancelled",
      ].includes(type)
    ) {
      if (/^[a-fA-F0-9]{24}$/.test(String(ref))) return `/group-buy/${ref}`;
      return `/(tabs)/orders`;
    }

    // Support ticket
    if (
      relatedType === "support_ticket" ||
      [
        "support_ticket_created",
        "support_ticket_replied",
        "support_ticket_updated",
      ].includes(type)
    ) {
      if (/^[a-fA-F0-9]{24}$/.test(String(ref))) return `/support/${ref}`;
      return `/support`;
    }
  }

  // ── 2. Parse `link` web path and map to mobile ───────────────────────────
  if (link) {
    // Extract the last path segment as a potential ID
    const segments = link.replace(/^\//, "").split("/");

    if (link.includes("/orders") || link.includes("/order")) {
      // Try to extract order ID from the link path
      const possibleId = segments.find((s) => /^[a-fA-F0-9]{24}$/.test(s));
      return possibleId ? `/order/${possibleId}` : `/(tabs)/orders`;
    }
    if (link.includes("/rfq")) {
      const possibleId = segments.find((s) => /^[a-fA-F0-9]{24}$/.test(s));
      return possibleId ? `/rfq/${possibleId}` : `/(tabs)/orders`;
    }
    if (link.includes("/group-buy") || link.includes("/group_buy")) {
      const possibleId = segments.find((s) => /^[a-fA-F0-9]{24}$/.test(s));
      return possibleId ? `/group-buy/${possibleId}` : `/(tabs)/orders`;
    }
    if (link.includes("/support")) {
      const possibleId = segments.find((s) => /^[a-fA-F0-9]{24}$/.test(s));
      return possibleId ? `/support/${possibleId}` : `/support`;
    }
    if (link.includes("/message") || link.includes("/chat")) {
      return `/(tabs)/messages`;
    }
    if (link.includes("/notification")) {
      return `/(tabs)/notifications`;
    }
  }

  // ── 3. Type-level list fallbacks (no ref, no parseable link) ────────────
  const listFallback = {
    order_placed: `/(tabs)/orders`,
    order_accepted: `/(tabs)/orders`,
    order_rejected: `/(tabs)/orders`,
    order_in_production: `/(tabs)/orders`,
    order_shipped: `/(tabs)/orders`,
    order_completed: `/(tabs)/orders`,
    order_cancelled: `/(tabs)/orders`,
    new_message: `/(tabs)/messages`,
    payment_received: `/(tabs)/orders`,
    payment_refunded: `/(tabs)/orders`,
    dispute_opened: `/(tabs)/orders`,
    dispute_resolved: `/(tabs)/orders`,
    bid_received: `/(tabs)/orders`,
    bid_accepted: `/(tabs)/orders`,
    bid_rejected: `/(tabs)/orders`,
    bid_updated: `/(tabs)/orders`,
    rfq_created: `/(tabs)/orders`,
    rfq_closed: `/(tabs)/orders`,
    rfq_expired: `/(tabs)/orders`,
    group_buy_joined: `/(tabs)/orders`,
    group_buy_tier_reached: `/(tabs)/orders`,
    group_buy_completed: `/(tabs)/orders`,
    group_buy_cancelled: `/(tabs)/orders`,
    support_ticket_created: `/support`,
    support_ticket_replied: `/support`,
    support_ticket_updated: `/support`,
  };

  return listFallback[type] ?? null;
};

// Order-type notifications that navigate to order detail (when valid ref present)
const ORDER_DETAIL_TYPES = new Set([
  "order_placed",
  "order_accepted",
  "order_rejected",
  "order_in_production",
  "order_shipped",
  "order_completed",
  "order_cancelled",
  "payment_received",
  "payment_refunded",
  "dispute_opened",
  "dispute_resolved",
]);

/**
 * Re-compute the route with correct deep-link for order types when ref is valid.
 */
function getDeepNavRoute(notification) {
  const ref = notification.referenceId || notification.relatedId;
  const type = notification.type;

  if (ref && /^[a-fA-F0-9]{24}$/.test(String(ref))) {
    if (ORDER_DETAIL_TYPES.has(type)) return `/order/${ref}`;
    if (type === "new_message") return `/order/${ref}/chat`;
  }

  return getNavRoute(notification);
}

function groupNotificationsByDate(notifications) {
  const groups = {};
  for (const n of notifications) {
    const label = getDateGroupLabel(n.createdAt);
    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  }
  return Object.entries(groups).map(([title, data]) => ({ title, data }));
}

const STALE_MS = 60 * 1000;

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const { data, isLoading, refetch, dataUpdatedAt } = useNotifications();
  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: markAllRead } = useMarkAllNotificationsRead();

  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return;
      const ageMs = Date.now() - (dataUpdatedAt || 0);
      if (ageMs > STALE_MS) {
        refetch();
      }
    }, [isAuthenticated, refetch, dataUpdatedAt]),
  );

  const notifications = data?.notifications || [];
  const sections = groupNotificationsByDate(notifications);

  const handlePress = (notification) => {
    if (!notification.read) markRead(notification._id);

    const route = getDeepNavRoute(notification);
    if (route) {
      router.push(route);
    } else {
      showToast("No linked page available for this notification.", "info");
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>Notifications</Text>
        {notifications.some((n) => !n.read) && (
          <TouchableOpacity onPress={() => markAllRead()}>
            <Text style={styles.markAllText}>Mark all read</Text>
          </TouchableOpacity>
        )}
      </View>

      {isLoading && !data ? (
        <View style={{ paddingTop: 8 }}>
          {[...Array(6)].map((_, i) => (
            <Skeleton
              key={i}
              height={70}
              style={{
                marginHorizontal: 16,
                marginBottom: 10,
                borderRadius: 12,
              }}
            />
          ))}
        </View>
      ) : (
        <SectionList
          sections={sections}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <NotificationItem notification={item} onPress={handlePress} />
          )}
          renderSectionHeader={({ section: { title } }) => (
            <View style={styles.sectionHeader}>
              <Text style={styles.sectionLabel}>{title}</Text>
            </View>
          )}
          onRefresh={isAuthenticated ? refetch : undefined}
          refreshing={false}
          contentContainerStyle={{ paddingBottom: 20 }}
          ListEmptyComponent={
            <EmptyState
              icon="notifications-outline"
              title="No notifications"
              subtitle="You'll see order updates and messages here."
            />
          }
          showsVerticalScrollIndicator={false}
          stickySectionHeadersEnabled={false}
        />
      )}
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
      paddingVertical: 14,
    },
    title: {
      fontFamily: fonts.display,
      fontSize: sizes["3xl"],
      color: colors.textPrimary,
    },
    markAllText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.primary,
    },
    sectionHeader: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      backgroundColor: colors.backgroundAlt,
    },
    sectionLabel: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      textTransform: "uppercase",
      letterSpacing: 0.8,
    },
  });
