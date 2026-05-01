import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";

import ScreenHeader from "../../components/common/ScreenHeader";
import EmptyState from "../../components/common/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useInfiniteGroupBuys } from "../../hooks/useGroupBuys";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatPrice } from "../../utils/formatPrice";
import { formatCountdown } from "../../utils/formatDate";

const SORT_OPTIONS = [
  { id: "newest", label: "Newest" },
  { id: "ending_soon", label: "Ending Soon" },
  { id: "participants", label: "Most Joined" },
  { id: "discount", label: "Best Discount" },
];

function GroupBuyCard({ item, onPress, styles, colors }) {
  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm]}
      onPress={() => onPress(item)}
      activeOpacity={0.9}
    >
      <View style={styles.cardTopRow}>
        <Text style={styles.cardTitle} numberOfLines={2}>
          {item.title}
        </Text>
        <View style={styles.openPill}>
          <Text style={styles.openPillText}>
            {item.status === "open" ? "Open" : item.status}
          </Text>
        </View>
      </View>

      {item.description ? (
        <Text style={styles.cardDescription} numberOfLines={2}>
          {item.description}
        </Text>
      ) : null}

      <View style={styles.metaRow}>
        <Text style={styles.fromPrice}>
          from {formatPrice(item.tiers?.[0]?.pricePerUnit || 0)}
        </Text>
        <Text style={styles.countdown}>{formatCountdown(item.endDate)}</Text>
      </View>

      <View style={styles.metaRow}>
        <View style={styles.participantsRow}>
          <Ionicons name="people-outline" size={14} color={colors.secondary} />
          <Text style={styles.participantsText}>
            {item.currentParticipants || 0} joined
          </Text>
        </View>
        {item.manufacturer?.businessName ? (
          <Text style={styles.manufacturer} numberOfLines={1}>
            {item.manufacturer.businessName}
          </Text>
        ) : null}
      </View>
    </TouchableOpacity>
  );
}

export default function GroupBuyListScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [sortBy, setSortBy] = useState("newest");

  const {
    data,
    isLoading,
    refetch,
    fetchNextPage,
    hasNextPage,
    isFetchingNextPage,
  } = useInfiniteGroupBuys({ sort: sortBy });

  const groupBuys = useMemo(() => {
    const items = data?.pages?.flatMap((page) => page.groupBuys) ?? [];

    const getPrice = (item) => item?.tiers?.[0]?.pricePerUnit || 0;
    const getDate = (value) => new Date(value || 0).getTime();

    return [...items].sort((a, b) => {
      if (sortBy === "ending_soon")
        return getDate(a.endDate) - getDate(b.endDate);
      if (sortBy === "participants")
        return (b.currentParticipants || 0) - (a.currentParticipants || 0);
      if (sortBy === "discount") return getPrice(a) - getPrice(b);
      return getDate(b.createdAt) - getDate(a.createdAt);
    });
  }, [data, sortBy]);

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Group Buys" showBack />

      <FlatList
        data={SORT_OPTIONS}
        horizontal
        keyExtractor={(item) => item.id}
        style={styles.filtersList}
        contentContainerStyle={styles.filtersContainer}
        showsHorizontalScrollIndicator={false}
        renderItem={({ item }) => (
          <TouchableOpacity
            style={[
              styles.filterChip,
              sortBy === item.id && styles.filterChipActive,
            ]}
            onPress={() => setSortBy(item.id)}
          >
            <Text
              style={[
                styles.filterText,
                sortBy === item.id && styles.filterTextActive,
              ]}
            >
              {item.label}
            </Text>
          </TouchableOpacity>
        )}
      />

      {isLoading ? (
        <View style={styles.skeletonWrap}>
          {[...Array(4)].map((_, index) => (
            <Skeleton
              key={index}
              height={140}
              borderRadius={14}
              style={{ marginHorizontal: 16, marginBottom: 12 }}
            />
          ))}
        </View>
      ) : (
        <FlatList
          data={groupBuys}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => (
            <GroupBuyCard
              item={item}
              styles={styles}
              colors={colors}
              onPress={(selected) => router.push(`/group-buy/${selected._id}`)}
            />
          )}
          contentContainerStyle={styles.listContent}
          onRefresh={refetch}
          refreshing={false}
          onEndReached={() => {
            if (hasNextPage && !isFetchingNextPage) {
              fetchNextPage();
            }
          }}
          onEndReachedThreshold={0.25}
          ListFooterComponent={
            isFetchingNextPage ? (
              <Skeleton
                height={90}
                borderRadius={14}
                style={{ marginHorizontal: 16, marginBottom: 12 }}
              />
            ) : null
          }
          ListEmptyComponent={
            <EmptyState
              icon="people-outline"
              title="No active group buys"
              subtitle="Check back soon for new campaigns."
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.background,
    },
    filtersContainer: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      gap: 8,
      alignItems: "center",
    },
    filtersList: {
      flexGrow: 0,
      minHeight: 56,
      maxHeight: 56,
    },
    filterChip: {
      paddingHorizontal: 14,
      paddingVertical: 8,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    filterChipActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    filterText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    filterTextActive: {
      color: "#ffffff",
    },
    skeletonWrap: {
      paddingTop: 4,
    },
    listContent: {
      paddingHorizontal: 16,
      paddingBottom: 20,
      paddingTop: 6,
    },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      marginBottom: 12,
    },
    cardTopRow: {
      flexDirection: "row",
      alignItems: "flex-start",
      justifyContent: "space-between",
      gap: 10,
      marginBottom: 6,
    },
    cardTitle: {
      flex: 1,
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      color: colors.textPrimary,
      lineHeight: sizes.lg * 1.3,
    },
    openPill: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
      backgroundColor: colors.success.bg,
    },
    openPillText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.xs,
      color: colors.success.text,
      textTransform: "capitalize",
    },
    cardDescription: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textBody,
      marginBottom: 10,
      lineHeight: sizes.sm * 1.5,
    },
    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6,
      gap: 10,
    },
    fromPrice: {
      fontFamily: fonts.display,
      fontSize: sizes.base,
      color: colors.primary,
    },
    countdown: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.warning.text,
    },
    participantsRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    participantsText: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    manufacturer: {
      flex: 1,
      textAlign: "right",
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
  });
