import React from "react";
import { View, Text, StyleSheet, TouchableOpacity } from "react-native";
import { useRouter } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import ScreenHeader from "../../components/common/ScreenHeader";
import EmptyState from "../../components/common/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { PrimaryButton } from "../../components/ui/Button";
import { useSupportTickets } from "../../hooks/useSupport";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatRelative } from "../../utils/formatDate";

export default function SupportScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const STATUS_CONFIG = React.useMemo(
    () => ({
      open: {
        label: "Open",
        color: colors.warning.text,
        bg: colors.warning.bg,
      },
      in_progress: {
        label: "In Progress",
        color: colors.info.text,
        bg: colors.info.bg,
      },
      resolved: {
        label: "Resolved",
        color: colors.success.text,
        bg: colors.success.bg,
      },
      closed: {
        label: "Closed",
        color: colors.textSecondary,
        bg: colors.backgroundAlt,
      },
    }),
    [colors],
  );
  const { data: tickets, isLoading, refetch } = useSupportTickets();

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Support & Help" showBack />

      {isLoading ? (
        <View style={{ padding: 16, gap: 12 }}>
          {[...Array(3)].map((_, i) => (
            <Skeleton key={i} height={80} borderRadius={12} />
          ))}
        </View>
      ) : (
        <FlashList
          data={tickets || []}
          keyExtractor={(item) => item._id}
          estimatedItemSize={100}
          onRefresh={refetch}
          refreshing={false}
          contentContainerStyle={{
            paddingHorizontal: 16,
            paddingTop: 8,
            paddingBottom: 100,
          }}
          showsVerticalScrollIndicator={false}
          ListHeaderComponent={
            <PrimaryButton
              title="+ New Support Ticket"
              onPress={() => router.push("/support/new")}
              style={{ marginBottom: 20 }}
            />
          }
          ListEmptyComponent={
            <EmptyState
              icon="help-circle-outline"
              title="No open tickets"
              subtitle="Create a ticket and our team will respond within 24 hours."
            />
          }
          renderItem={({ item }) => {
            const statusConfig =
              STATUS_CONFIG[item.status] || STATUS_CONFIG.open;

            const displayId = item.ticketNumber
              ? `#${item.ticketNumber}`
              : `#${item._id.slice(0, 8).toUpperCase()}`;

            return (
              <TouchableOpacity
                style={[styles.ticketCard, shadow.sm]}
                onPress={() => router.push(`/support/${item._id}`)}
                activeOpacity={0.9}
              >
                <View style={styles.ticketHeader}>
                  <Text style={styles.ticketId}>{displayId}</Text>
                  <View
                    style={[
                      styles.statusPill,
                      { backgroundColor: statusConfig.bg },
                    ]}
                  >
                    <Text
                      style={[styles.statusText, { color: statusConfig.color }]}
                    >
                      {statusConfig.label}
                    </Text>
                  </View>
                </View>
                <Text style={styles.ticketSubject} numberOfLines={1}>
                  {item.subject}
                </Text>
                <Text style={styles.ticketTime}>
                  {formatRelative(item.createdAt)}
                </Text>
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
    ticketCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 14,
      marginBottom: 10,
      borderWidth: 1,
      borderColor: colors.border,
    },
    ticketHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      alignItems: "center",
      marginBottom: 6,
    },
    ticketId: {
      fontFamily: fonts.mono,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
    statusPill: {
      paddingHorizontal: 10,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    statusText: { fontFamily: fonts.bodyMed, fontSize: 11 },
    ticketSubject: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 4,
    },
    ticketTime: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
  });
