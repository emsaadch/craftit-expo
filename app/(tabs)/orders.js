import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  PanResponder,
  ActivityIndicator,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import OrderCard from "../../components/order/OrderCard";
import EmptyState from "../../components/common/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useOrders } from "../../hooks/useOrders";
import { useMyRFQs } from "../../hooks/useRFQs";
import { useMyGroupBuys } from "../../hooks/useGroupBuys";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatAbsolute, formatCountdown } from "../../utils/formatDate";
import { formatPrice } from "../../utils/formatPrice";
import { useAuthStore } from "../../store/authStore";

// ─── Order filters ───────────────────────────────────────────────────────────
const ORDER_FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "pending_acceptance", label: "Awaiting" },
  { id: "in_production", label: "Production" },
  { id: "shipped", label: "Shipped" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "disputed", label: "Disputed" },
];
const FILTER_IDS = ORDER_FILTERS.map((f) => f.id);
const ACTIVE_ORDER_STATUSES = [
  "pending_acceptance",
  "accepted",
  "in_production",
];

function filterOrders(orders, filter) {
  if (!orders) return [];
  switch (filter) {
    case "active":
      return orders.filter((o) => ACTIVE_ORDER_STATUSES.includes(o.status));
    case "completed":
      return orders.filter((o) => o.status === "completed");
    case "cancelled":
      return orders.filter((o) => o.status === "cancelled");
    case "disputed":
      return orders.filter((o) => o.status === "disputed");
    case "pending_acceptance":
      return orders.filter((o) => o.status === "pending_acceptance");
    case "in_production":
      return orders.filter((o) => o.status === "in_production");
    case "shipped":
      return orders.filter((o) => o.status === "shipped");
    default:
      return orders;
  }
}

// Stale-while-revalidate threshold — kept in sync with staleTime in hooks
const ORDERS_STALE_MS = 10 * 60 * 1000;
const RFQS_STALE_MS = 10 * 60 * 1000;
const GB_STALE_MS = 10 * 60 * 1000;

// ─── RFQ status badge colours ─────────────────────────────────────────────────
function rfqStatusStyle(status, colors) {
  switch (status) {
    case "active":
      return { bg: colors.success.bg, text: colors.success.text };
    case "closed":
    case "bid_accepted":
      return { bg: colors.primary + "18", text: colors.primary };
    case "cancelled":
      return { bg: colors.error.bg, text: colors.error.text };
    default:
      return { bg: colors.backgroundAlt, text: colors.textSecondary };
  }
}

// ─── RFQ card ─────────────────────────────────────────────────────────────────
function RFQCard({ rfq, onPress, styles, colors }) {
  const sc = rfqStatusStyle(rfq.status, colors);
  const label =
    rfq.status === "bid_accepted"
      ? "Bid Accepted"
      : rfq.status.charAt(0).toUpperCase() + rfq.status.slice(1);

  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.cardNumber} numberOfLines={1}>
          {rfq.rfqNumber}
        </Text>
        <View style={[styles.badge, { backgroundColor: sc.bg }]}>
          <Text style={[styles.badgeText, { color: sc.text }]}>{label}</Text>
        </View>
      </View>

      <Text style={styles.cardTitle} numberOfLines={2}>
        {rfq.title}
      </Text>

      <View style={styles.cardMeta}>
        <View style={styles.metaItem}>
          <Ionicons
            name="document-text-outline"
            size={13}
            color={colors.textSecondary}
          />
          <Text style={styles.metaText}>
            {rfq.bidsCount} {rfq.bidsCount === 1 ? "bid" : "bids"}
          </Text>
        </View>
        {rfq.endDate && (
          <View style={styles.metaItem}>
            <Ionicons
              name="time-outline"
              size={13}
              color={colors.textSecondary}
            />
            <Text style={styles.metaText}>
              {rfq.status === "active"
                ? formatCountdown(rfq.endDate)
                : formatAbsolute(rfq.endDate)}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─── Group Buy card (my joined) ───────────────────────────────────────────────
function MyGroupBuyCard({ gb, onPress, styles, colors }) {
  const isOpen = gb.status === "open";

  // Quantity-based tier progress (not participant count)
  const currentQty = gb.currentQuantity ?? 0;
  const activeTierIndex = gb.currentTierIndex ?? -1;
  const activeTier = activeTierIndex >= 0 ? gb.tiers?.[activeTierIndex] : null;

  // Find the next locked tier — first tier whose minQuantity exceeds currentQty
  const nextTier = gb.tiers?.find((t) => currentQty < (t.minQuantity ?? 0));
  const allTiersUnlocked =
    !nextTier && (gb.tiers?.length ?? 0) > 0 && activeTierIndex >= 0;

  // Progress bar value (0–1) toward the next tier threshold
  const progressTarget =
    nextTier?.minQuantity ?? gb.tiers?.[gb.tiers.length - 1]?.minQuantity ?? 1;
  const progress = Math.min(
    1,
    progressTarget > 0 ? currentQty / progressTarget : 1,
  );

  // Human-readable progress label
  let progressLabel;
  if (allTiersUnlocked) {
    progressLabel = "Max tier reached 🎉";
  } else if (nextTier) {
    const unitsToNext = (nextTier.minQuantity ?? 0) - currentQty;
    const tierNum = (gb.tiers?.indexOf(nextTier) ?? 0) + 1;
    progressLabel = `${unitsToNext} units to Tier ${tierNum}`;
  } else {
    progressLabel = `${currentQty} units ordered`;
  }

  // Active price label
  const activePrice = activeTier?.pricePerUnit ?? gb.basePrice;
  const priceLine = activeTier
    ? `Tier ${activeTierIndex + 1} price: ${formatPrice(activePrice)}/unit`
    : `Base price: ${formatPrice(activePrice)}/unit`;

  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.cardHeader}>
        <Text
          style={[
            styles.cardTitle,
            {
              flex: 1,
              marginRight: 8,
              fontFamily: fonts.heading,
              fontSize: sizes.base,
              color: colors.textPrimary,
            },
          ]}
          numberOfLines={1}
        >
          {gb.title}
        </Text>
        <View
          style={[
            styles.badge,
            {
              backgroundColor: isOpen
                ? colors.success.bg
                : colors.backgroundAlt,
            },
          ]}
        >
          <Text
            style={[
              styles.badgeText,
              {
                color: isOpen ? colors.success.text : colors.textSecondary,
              },
            ]}
          >
            {isOpen ? "Open" : gb.status}
          </Text>
        </View>
      </View>

      {/* Current price / tier status */}
      <Text style={[styles.metaText, { marginBottom: 6 }]}>{priceLine}</Text>

      {/* Tier progress bar */}
      <View style={styles.gbProgress}>
        <View style={styles.gbProgressBar}>
          <View
            style={[styles.gbProgressFill, { width: `${progress * 100}%` }]}
          />
        </View>
        <Text style={styles.gbProgressText}>{progressLabel}</Text>
      </View>

      <View style={styles.cardMeta}>
        {gb.myParticipation?.quantity && (
          <View style={styles.metaItem}>
            <Ionicons
              name="cube-outline"
              size={13}
              color={colors.textSecondary}
            />
            <Text style={styles.metaText}>
              My qty: {gb.myParticipation.quantity}
            </Text>
          </View>
        )}
        {gb.endDate && (
          <View style={styles.metaItem}>
            <Ionicons
              name="time-outline"
              size={13}
              color={colors.textSecondary}
            />
            <Text style={styles.metaText}>
              {isOpen
                ? formatCountdown(gb.endDate)
                : formatAbsolute(gb.endDate)}
            </Text>
          </View>
        )}
      </View>
    </TouchableOpacity>
  );
}

// ─── Skeleton list ────────────────────────────────────────────────────────────
function SkeletonList() {
  return (
    <View style={{ paddingTop: 8 }}>
      {[...Array(4)].map((_, i) => (
        <Skeleton
          key={i}
          height={90}
          borderRadius={16}
          style={{ marginHorizontal: 16, marginBottom: 12 }}
        />
      ))}
    </View>
  );
}

// ─── Main screen ──────────────────────────────────────────────────────────────
const TABS = [
  { id: "orders", label: "Orders" },
  { id: "rfqs", label: "RFQs" },
  { id: "groupbuys", label: "Group Buys" },
];

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);

  const [activeTab, setActiveTab] = useState("orders");
  const [activeFilter, setActiveFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);

  // Track whether each tab has been visited at least once.
  // Once visited, the query stays enabled so navigating away and back
  // does not unmount/remount the query — React Query handles caching.
  const [rfqsVisited, setRfqsVisited] = useState(false);
  const [gbVisited, setGbVisited] = useState(false);

  const handleTabPress = (tabId) => {
    setActiveTab(tabId);
    if (tabId === "rfqs") setRfqsVisited(true);
    if (tabId === "groupbuys") setGbVisited(true);
  };

  const filterScrollRef = React.useRef(null);
  const pillLayoutsRef = React.useRef({});

  // Queries
  const {
    data: orders,
    isLoading: ordersLoading,
    refetch: refetchOrders,
    dataUpdatedAt: ordersUpdatedAt,
  } = useOrders();

  const {
    data: rfqs,
    isLoading: rfqsLoading,
    refetch: refetchRFQs,
    dataUpdatedAt: rfqsUpdatedAt,
  } = useMyRFQs({ enabled: rfqsVisited });

  const {
    data: groupBuys,
    isLoading: gbLoading,
    refetch: refetchGB,
    dataUpdatedAt: gbUpdatedAt,
  } = useMyGroupBuys({ enabled: gbVisited });

  // Stale-while-revalidate on tab focus
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return;
      const now = Date.now();
      if (now - (ordersUpdatedAt || 0) > ORDERS_STALE_MS) refetchOrders();
      if (now - (rfqsUpdatedAt || 0) > RFQS_STALE_MS) refetchRFQs();
      if (now - (gbUpdatedAt || 0) > GB_STALE_MS) refetchGB();
    }, [
      isAuthenticated,
      ordersUpdatedAt,
      rfqsUpdatedAt,
      gbUpdatedAt,
      refetchOrders,
      refetchRFQs,
      refetchGB,
    ]),
  );

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    if (activeTab === "orders") await refetchOrders();
    else if (activeTab === "rfqs") await refetchRFQs();
    else await refetchGB();
    setRefreshing(false);
  }, [activeTab, refetchOrders, refetchRFQs, refetchGB]);

  // Swipe gesture for order filter pills
  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gs) =>
          Math.abs(gs.dx) > 22 && Math.abs(gs.dx) > Math.abs(gs.dy),
        onPanResponderRelease: (_, gs) => {
          if (activeTab !== "orders" || Math.abs(gs.dx) < 50) return;
          const currentIndex = FILTER_IDS.indexOf(activeFilter);
          if (currentIndex === -1) return;
          if (gs.dx < 0 && currentIndex < FILTER_IDS.length - 1) {
            setActiveFilter(FILTER_IDS[currentIndex + 1]);
          } else if (gs.dx > 0 && currentIndex > 0) {
            setActiveFilter(FILTER_IDS[currentIndex - 1]);
          }
        },
      }),
    [activeFilter, activeTab],
  );

  React.useEffect(() => {
    if (activeTab !== "orders") return;
    const layout = pillLayoutsRef.current[activeFilter];
    if (!layout || !filterScrollRef.current) return;
    filterScrollRef.current.scrollTo({
      x: Math.max(0, layout.x - 16),
      animated: true,
    });
  }, [activeFilter, activeTab]);

  const filtered = filterOrders(orders, activeFilter);

  // ── Render sections ──────────────────────────────────────────────────────
  function renderOrdersSection() {
    if (ordersLoading && !orders) return <SkeletonList />;
    return (
      <View style={styles.listWrap} {...panResponder.panHandlers}>
        <FlashList
          data={filtered}
          keyExtractor={(item) => item._id}
          renderItem={({ item }) => <OrderCard order={item} />}
          estimatedItemSize={120}
          onRefresh={onRefresh}
          refreshing={refreshing}
          contentContainerStyle={{ paddingBottom: 20, paddingTop: 8 }}
          ListEmptyComponent={
            <EmptyState
              icon="receipt-outline"
              title={
                activeFilter === "all"
                  ? "No orders yet"
                  : `No ${activeFilter} orders`
              }
              subtitle="Track your existing orders here as they move through each status."
            />
          }
          showsVerticalScrollIndicator={false}
        />
      </View>
    );
  }

  function renderRFQsSection() {
    if (rfqsLoading && !rfqs) return <SkeletonList />;
    const list = rfqs || [];
    return (
      <FlashList
        data={list}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <RFQCard
            rfq={item}
            onPress={() => router.push(`/rfq/${item._id}`)}
            styles={styles}
            colors={colors}
          />
        )}
        estimatedItemSize={110}
        onRefresh={onRefresh}
        refreshing={refreshing}
        contentContainerStyle={{ paddingBottom: 20, paddingTop: 8 }}
        ListEmptyComponent={
          <EmptyState
            icon="document-text-outline"
            title="No RFQs yet"
            subtitle="Your custom manufacturing requests will appear here once submitted."
          />
        }
        showsVerticalScrollIndicator={false}
      />
    );
  }

  function renderGroupBuysSection() {
    if (gbLoading && !groupBuys) return <SkeletonList />;
    const list = groupBuys || [];
    return (
      <FlashList
        data={list}
        keyExtractor={(item) => item._id}
        renderItem={({ item }) => (
          <MyGroupBuyCard
            gb={item}
            onPress={() => router.push(`/group-buy/${item._id}`)}
            styles={styles}
            colors={colors}
          />
        )}
        estimatedItemSize={120}
        onRefresh={onRefresh}
        refreshing={refreshing}
        contentContainerStyle={{ paddingBottom: 20, paddingTop: 8 }}
        ListEmptyComponent={
          <EmptyState
            icon="people-outline"
            title="No joined group buys"
            subtitle="Group buys you join will appear here so you can track their progress."
          />
        }
        showsVerticalScrollIndicator={false}
      />
    );
  }

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Orders</Text>
      </View>

      {/* Top segment control */}
      <View style={styles.segmentBar}>
        {TABS.map((tab) => (
          <TouchableOpacity
            key={tab.id}
            style={[
              styles.segmentBtn,
              activeTab === tab.id && styles.segmentBtnActive,
            ]}
            onPress={() => handleTabPress(tab.id)}
          >
            <Text
              style={[
                styles.segmentText,
                activeTab === tab.id && styles.segmentTextActive,
              ]}
            >
              {tab.label}
            </Text>
          </TouchableOpacity>
        ))}
      </View>

      {/* Order-specific filter pills */}
      {activeTab === "orders" && (
        <ScrollView
          ref={filterScrollRef}
          horizontal
          showsHorizontalScrollIndicator={false}
          contentContainerStyle={styles.filtersContainer}
          style={styles.filtersList}
        >
          {ORDER_FILTERS.map((f) => (
            <TouchableOpacity
              key={f.id}
              onLayout={(e) => {
                pillLayoutsRef.current[f.id] = e.nativeEvent.layout;
              }}
              style={[styles.pill, activeFilter === f.id && styles.pillActive]}
              onPress={() => setActiveFilter(f.id)}
            >
              <Text
                style={[
                  styles.pillText,
                  activeFilter === f.id && styles.pillTextActive,
                ]}
              >
                {f.label}
              </Text>
            </TouchableOpacity>
          ))}
        </ScrollView>
      )}

      {/* Content */}
      {activeTab === "orders" && renderOrdersSection()}
      {activeTab === "rfqs" && renderRFQsSection()}
      {activeTab === "groupbuys" && renderGroupBuysSection()}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 16, paddingVertical: 14 },
    title: {
      fontFamily: fonts.display,
      fontSize: sizes["3xl"],
      color: colors.textPrimary,
    },

    // Segment control
    segmentBar: {
      flexDirection: "row",
      marginHorizontal: 16,
      marginBottom: 12,
      backgroundColor: colors.backgroundAlt,
      borderRadius: radius.full,
      padding: 3,
    },
    segmentBtn: {
      flex: 1,
      paddingVertical: 7,
      borderRadius: radius.full,
      alignItems: "center",
    },
    segmentBtnActive: {
      backgroundColor: colors.surface,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: 1 },
      shadowOpacity: 0.08,
      shadowRadius: 3,
      elevation: 2,
    },
    segmentText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    segmentTextActive: {
      fontFamily: fonts.bodyBold,
      color: colors.primary,
    },

    // Order filter pills
    filtersList: { flexGrow: 0, marginBottom: 8 },
    filtersContainer: { paddingHorizontal: 16, gap: 8 },
    pill: {
      paddingHorizontal: 16,
      paddingVertical: 8,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      backgroundColor: colors.surface,
    },
    pillActive: {
      backgroundColor: colors.primary,
      borderColor: colors.primary,
    },
    pillText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    pillTextActive: { color: "#ffffff" },

    listWrap: { flex: 1 },

    // Shared card styles (RFQ + Group Buy)
    card: {
      marginHorizontal: 16,
      marginBottom: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 6,
    },
    cardNumber: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      letterSpacing: 0.5,
    },
    cardTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 8,
      lineHeight: sizes.base * 1.4,
    },
    badge: {
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    badgeText: {
      fontFamily: fonts.bodyMed,
      fontSize: 11,
    },
    cardMeta: {
      flexDirection: "row",
      gap: 12,
      flexWrap: "wrap",
    },
    metaItem: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
    },
    metaText: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },

    // Group buy progress
    gbProgress: { marginBottom: 8 },
    gbProgressBar: {
      height: 5,
      backgroundColor: colors.backgroundAlt,
      borderRadius: 3,
      overflow: "hidden",
      marginBottom: 4,
    },
    gbProgressFill: {
      height: "100%",
      backgroundColor: colors.secondary,
      borderRadius: 3,
    },
    gbProgressText: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
  });
