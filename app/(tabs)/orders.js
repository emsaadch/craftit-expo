import React, { useState, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  PanResponder,
} from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import OrderCard from "../../components/order/OrderCard";
import EmptyState from "../../components/common/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useOrders } from "../../hooks/useOrders";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const FILTERS = [
  { id: "all", label: "All" },
  { id: "active", label: "Active" },
  { id: "pending_acceptance", label: "Awaiting" },
  { id: "in_production", label: "Production" },
  { id: "shipped", label: "Shipped" },
  { id: "completed", label: "Completed" },
  { id: "cancelled", label: "Cancelled" },
  { id: "disputed", label: "Disputed" },
];

const FILTER_IDS = FILTERS.map((f) => f.id);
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

export default function OrdersScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const [activeFilter, setActiveFilter] = useState("all");
  const [refreshing, setRefreshing] = useState(false);
  const filterScrollRef = React.useRef(null);
  const pillLayoutsRef = React.useRef({});
  const { data: orders, isLoading, refetch } = useOrders();

  const filtered = filterOrders(orders, activeFilter);

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  const panResponder = React.useMemo(
    () =>
      PanResponder.create({
        onMoveShouldSetPanResponder: (_, gestureState) =>
          Math.abs(gestureState.dx) > 22 &&
          Math.abs(gestureState.dx) > Math.abs(gestureState.dy),
        onPanResponderRelease: (_, gestureState) => {
          if (Math.abs(gestureState.dx) < 50) return;
          const currentIndex = FILTER_IDS.indexOf(activeFilter);
          if (currentIndex === -1) return;

          if (gestureState.dx < 0 && currentIndex < FILTER_IDS.length - 1) {
            setActiveFilter(FILTER_IDS[currentIndex + 1]);
          } else if (gestureState.dx > 0 && currentIndex > 0) {
            setActiveFilter(FILTER_IDS[currentIndex - 1]);
          }
        },
      }),
    [activeFilter],
  );

  React.useEffect(() => {
    const layout = pillLayoutsRef.current[activeFilter];
    if (!layout || !filterScrollRef.current) return;

    const targetX = Math.max(0, layout.x - 16);
    filterScrollRef.current.scrollTo({ x: targetX, animated: true });
  }, [activeFilter]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      {/* Header */}
      <View style={styles.header}>
        <Text style={styles.title}>My Orders</Text>
      </View>

      {/* Filter pills */}
      <ScrollView
        ref={filterScrollRef}
        horizontal
        showsHorizontalScrollIndicator={false}
        contentContainerStyle={styles.filtersContainer}
        style={styles.filtersList}
      >
        {FILTERS.map((f) => (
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

      {isLoading ? (
        <View style={styles.skeletonList} {...panResponder.panHandlers}>
          {[...Array(4)].map((_, i) => (
            <View key={i} style={styles.skeletonItem}>
              <Skeleton
                height={90}
                borderRadius={16}
                style={{ marginHorizontal: 16, marginBottom: 12 }}
              />
            </View>
          ))}
        </View>
      ) : (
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
      )}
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
    skeletonList: { paddingTop: 8 },
    skeletonItem: {},
    listWrap: { flex: 1 },
  });
