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

// Navigation map per notification type
const getNavRoute = (notification) => {
  const ref = notification.referenceId;
  const map = {
    order_placed: `/order/${ref}`,
    order_accepted: `/order/${ref}`,
    order_rejected: `/order/${ref}`,
    order_shipped: `/order/${ref}`,
    order_completed: `/order/${ref}`,
    order_cancelled: `/order/${ref}`,
    new_message: `/order/${ref}/chat`,
    payment_received: `/order/${ref}`,
    payment_refunded: `/order/${ref}`,
    dispute_resolved: `/order/${ref}`,
    group_buy_completed: `/order/${ref}`,
    group_buy_cancelled: null,
  };
  return map[notification.type] ?? null;
};

function groupNotificationsByDate(notifications) {
  const groups = {};
  for (const n of notifications) {
    const label = getDateGroupLabel(n.createdAt);
    if (!groups[label]) groups[label] = [];
    groups[label].push(n);
  }
  return Object.entries(groups).map(([title, data]) => ({ title, data }));
}

export default function NotificationsScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const { data, isLoading, refetch } = useNotifications();
  const { mutate: markRead } = useMarkNotificationRead();
  const { mutate: markAllRead } = useMarkAllNotificationsRead();

  // Re-fetch on focus to keep badge count accurate
  useFocusEffect(
    useCallback(() => {
      if (isAuthenticated) {
        refetch();
      }
    }, [isAuthenticated, refetch]),
  );

  const notifications = data?.notifications || [];
  const sections = groupNotificationsByDate(notifications);

  const handlePress = (notification) => {
    if (!notification.read) markRead(notification._id);
    const route = getNavRoute(notification);
    if (route) {
      router.push(route);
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

      {isLoading ? (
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
