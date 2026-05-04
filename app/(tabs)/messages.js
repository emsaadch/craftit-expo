import React, { useState, useCallback } from "react";
import { View, Text, TextInput, StyleSheet } from "react-native";
import { FlashList } from "@shopify/flash-list";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
import { useFocusEffect } from "expo-router";
import ConversationCard from "../../components/chat/ConversationCard";
import EmptyState from "../../components/common/EmptyState";
import Skeleton from "../../components/ui/Skeleton";
import { useChatInbox } from "../../hooks/useChat";
import { useAuthStore } from "../../store/authStore";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

// Must match staleTime in useChatInbox (60s)
const STALE_MS = 60 * 1000;

export default function MessagesScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = React.useMemo(() => createStyles(colors), [colors]);
  const [search, setSearch] = useState("");
  const [refreshing, setRefreshing] = useState(false);
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const {
    data: conversations,
    isLoading,
    refetch,
    dataUpdatedAt,
  } = useChatInbox();

  // Stale-while-revalidate: only refetch if cached data is older than STALE_MS.
  // This prevents the list from flashing/reloading every time the tab is focused.
  useFocusEffect(
    useCallback(() => {
      if (!isAuthenticated) return;
      const ageMs = Date.now() - (dataUpdatedAt || 0);
      if (ageMs > STALE_MS) {
        refetch();
      }
    }, [isAuthenticated, refetch, dataUpdatedAt]),
  );

  const filtered = (conversations || []).filter((c) => {
    if (!search) return true;
    const name = c.manufacturer?.businessName?.toLowerCase() || "";
    const orderId = c.order?._id?.slice(0, 8).toLowerCase() || "";
    const orderNumber = String(c.order?.orderNumber || "").toLowerCase();
    const q = search.toLowerCase();
    return name.includes(q) || orderId.includes(q) || orderNumber.includes(q);
  });

  const onRefresh = useCallback(async () => {
    setRefreshing(true);
    await refetch();
    setRefreshing(false);
  }, [refetch]);

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <View style={styles.header}>
        <Text style={styles.title}>Messages</Text>
      </View>

      {/* Search input */}
      <View style={styles.searchContainer}>
        <Ionicons
          name="search-outline"
          size={16}
          color={colors.textPlaceholder}
          style={styles.searchIcon}
        />
        <TextInput
          style={styles.searchInput}
          placeholder="Search by manufacturer or order..."
          placeholderTextColor={colors.textPlaceholder}
          value={search}
          onChangeText={setSearch}
        />
      </View>

      {/* Show skeleton only on the very first load (no cached data yet) */}
      {isLoading && !conversations ? (
        <View style={{ paddingTop: 8 }}>
          {[...Array(5)].map((_, i) => (
            <Skeleton
              key={i}
              height={80}
              borderRadius={16}
              style={{ marginHorizontal: 16, marginBottom: 10 }}
            />
          ))}
        </View>
      ) : (
        <FlashList
          data={filtered}
          keyExtractor={(item) =>
            item.conversationId ||
            item.order?._id ||
            `fallback-${item.lastMessage?.createdAt || "0"}`
          }
          renderItem={({ item }) => <ConversationCard conversation={item} />}
          estimatedItemSize={90}
          onRefresh={onRefresh}
          refreshing={refreshing}
          contentContainerStyle={{ paddingBottom: 20, paddingTop: 8 }}
          ListEmptyComponent={
            <EmptyState
              icon="chatbubbles-outline"
              title="No conversations yet"
              subtitle="Messages from your active and previous orders will appear here."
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
    screen: { flex: 1, backgroundColor: colors.background },
    header: { paddingHorizontal: 16, paddingVertical: 14 },
    title: {
      fontFamily: fonts.display,
      fontSize: sizes["3xl"],
      color: colors.textPrimary,
    },
    searchContainer: {
      flexDirection: "row",
      alignItems: "center",
      marginHorizontal: 16,
      marginBottom: 12,
      backgroundColor: colors.surface,
      borderRadius: radius.full,
      borderWidth: 1,
      borderColor: colors.border,
      paddingHorizontal: 14,
      paddingVertical: 10,
    },
    searchIcon: { marginRight: 8 },
    searchInput: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textPrimary,
    },
  });
