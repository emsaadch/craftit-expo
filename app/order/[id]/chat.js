import React, { useCallback, useEffect, useMemo, useRef } from "react";
import { View, StyleSheet, KeyboardAvoidingView, Platform } from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { FlashList } from "@shopify/flash-list";
import { useSafeAreaInsets } from "react-native-safe-area-context";

import ScreenHeader from "../../../components/common/ScreenHeader";
import MessageBubble from "../../../components/chat/MessageBubble";
import ChatInput from "../../../components/chat/ChatInput";
import LoadingOverlay from "../../../components/common/LoadingOverlay";
import {
  useChatThread,
  useSendMessage,
  useMarkThreadRead,
} from "../../../hooks/useChat";
import { useSSE } from "../../../hooks/useSSE";
import { getChatStreamUrl } from "../../../services/chatService";
import { useAuthStore } from "../../../store/authStore";
import { useQueryClient } from "@tanstack/react-query";
import { queryKeys } from "../../../constants/queryKeys";
import { useTheme } from "../../../hooks/useTheme";

export default function ChatScreen() {
  const { id: orderId, contextType = "order" } = useLocalSearchParams();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const hasInitialScrollRef = useRef(false);
  const user = useAuthStore((s) => s.user);
  const queryClient = useQueryClient();

  const scheduleScrollToEnd = useCallback((animated = true) => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      listRef.current?.scrollToEnd?.({ animated });
    }, 80);
  }, []);

  const { data, isLoading } = useChatThread(orderId, contextType);
  const { mutate: sendMsg, isPending: sending } = useSendMessage(orderId, contextType);
  const { mutate: markRead } = useMarkThreadRead();

  // Mark as read on mount
  useEffect(() => {
    if (orderId) markRead(orderId, contextType);
  }, [markRead, orderId, contextType]);

  const messages = data?.messages || [];
  const order = data?.order;
  const participants = data?.participants;

  // SSE for real-time messages
  const handleSSE = useCallback(
    (event) => {
      if (event.type === "new_message" && event.message) {
        queryClient.setQueryData([...queryKeys.chat.thread(orderId), contextType], (old) => {
          if (!old) return old;
          // Avoid duplicates
          const exists = old.messages.some((m) => m._id === event.message._id);
          if (exists) return old;
          return { ...old, messages: [...old.messages, event.message] };
        });
        scheduleScrollToEnd(true);
      }
    },
    [orderId, contextType, queryClient, scheduleScrollToEnd],
  );

  useSSE(getChatStreamUrl(orderId, contextType), handleSSE, { enabled: !!orderId });

  const handleSend = (content) => {
    sendMsg(content, {
      onSettled: () => {
        scheduleScrollToEnd(true);
      },
    });
  };

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const renderMessage = useCallback(
    ({ item }) => (
      <MessageBubble
        message={item}
        isCustomer={
          item.senderRole
            ? item.senderRole === "customer"
            : item.sender === user?._id
        }
      />
    ),
    [user?._id],
  );

  const handleListLayout = useCallback(() => {
    if (!hasInitialScrollRef.current) {
      hasInitialScrollRef.current = true;
      listRef.current?.scrollToEnd?.({ animated: false });
    }
  }, []);

  if (isLoading) return <LoadingOverlay message="Loading chat..." />;

  const counterpartName =
    user?.role === "customer"
      ? participants?.manufacturer?.businessName ||
        participants?.manufacturer?.name
      : participants?.customer?.name;

  const shortCounterpartName = counterpartName
    ? counterpartName.split(" ").slice(0, 2).join(" ")
    : null;

  const headerTitle = shortCounterpartName || order?.title || "Order Chat";

  const orderQuickAction = (
    <View style={styles.headerOrderBtnWrap}>
      <Ionicons
        name="receipt-outline"
        size={20}
        color={colors.textPrimary}
        onPress={() => router.push(`/order/${orderId}`)}
      />
    </View>
  );

  return (
    <KeyboardAvoidingView
      style={[styles.screen]}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
      keyboardVerticalOffset={0}
    >
      <ScreenHeader
        title={headerTitle}
        showBack
        rightAction={orderQuickAction}
      />

      <FlashList
        ref={listRef}
        data={messages}
        keyExtractor={(item) => item._id}
        renderItem={renderMessage}
        estimatedItemSize={60}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        onLayout={handleListLayout}
      />

      <View style={{ paddingBottom: insets.bottom }}>
        <ChatInput onSend={handleSend} sending={sending} />
      </View>
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.backgroundAlt },
    listContent: {
      paddingHorizontal: 12,
      paddingVertical: 12,
      paddingBottom: 8,
    },
    headerOrderBtnWrap: {
      width: 28,
      alignItems: "flex-end",
    },
  });
