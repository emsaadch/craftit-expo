import React, { useRef, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenHeader from "../../components/common/ScreenHeader";
import ChatInput from "../../components/chat/ChatInput";
import LoadingOverlay from "../../components/common/LoadingOverlay";
import EmptyState from "../../components/common/EmptyState";
import {
  useSupportTicket,
  useReplySupportTicket,
} from "../../hooks/useSupport";
import { useAuthStore } from "../../store/authStore";
import { showToast } from "../../components/ui/Toast";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatDateTime } from "../../utils/formatDate";

export default function SupportTicketScreen() {
  const { id } = useLocalSearchParams();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const STATUS_CONFIG = useMemo(
    () => ({
      open: { label: "Open", color: colors.warning.text },
      in_progress: { label: "In Progress", color: colors.info.text },
      resolved: { label: "Resolved", color: colors.success.text },
      closed: { label: "Closed", color: colors.textSecondary },
    }),
    [colors],
  );
  const insets = useSafeAreaInsets();
  const listRef = useRef(null);
  const scrollTimerRef = useRef(null);
  const user = useAuthStore((s) => s.user);

  const { data: ticket, isLoading, refetch } = useSupportTicket(id);
  const { mutate: reply, isPending: sending } = useReplySupportTicket(id);

  useEffect(() => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      listRef.current?.scrollToEnd?.({ animated: false });
    }, 120);
  }, [ticket?.messages?.length]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  const renderMessage = useCallback(
    ({ item }) => {
      const isUser =
        item.senderRole === "customer" || item.senderId === user?._id;
      return (
        <View
          style={[
            styles.msgContainer,
            isUser ? styles.msgRight : styles.msgLeft,
          ]}
        >
          <View
            style={[
              styles.bubble,
              isUser ? styles.bubbleUser : styles.bubbleSupport,
            ]}
          >
            {!isUser && <Text style={styles.senderLabel}>Support</Text>}
            <Text
              style={[
                styles.msgText,
                isUser ? styles.msgTextUser : styles.msgTextSupport,
              ]}
            >
              {item.content}
            </Text>
            <Text style={styles.msgTime}>{formatDateTime(item.createdAt)}</Text>
          </View>
        </View>
      );
    },
    [styles, user?._id],
  );

  if (isLoading) return <LoadingOverlay />;
  if (!ticket) return null;

  const messages = ticket.messages || [];
  const statusConfig = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open;

  const handleSend = (content) => {
    reply(content, {
      onSuccess: () => refetch(),
      onError: () => showToast("Failed to send reply.", "error"),
    });
  };

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScreenHeader
        title={`Ticket #${id?.slice(0, 8).toUpperCase()}`}
        showBack
      />

      {/* Ticket meta */}
      <View style={styles.metaBar}>
        <Text style={styles.subject} numberOfLines={1}>
          {ticket.subject}
        </Text>
        <Text style={[styles.status, { color: statusConfig.color }]}>
          {statusConfig.label}
        </Text>
      </View>

      <FlashList
        ref={listRef}
        data={messages}
        keyExtractor={(item, i) => item._id || String(i)}
        estimatedItemSize={70}
        contentContainerStyle={styles.listContent}
        showsVerticalScrollIndicator={false}
        ListEmptyComponent={
          <EmptyState
            icon="chatbubbles-outline"
            title="No messages"
            subtitle="Your conversation with support will appear here."
          />
        }
        renderItem={renderMessage}
      />

      {ticket.status !== "closed" && ticket.status !== "resolved" && (
        <View style={{ paddingBottom: insets.bottom }}>
          <ChatInput onSend={handleSend} sending={sending} />
        </View>
      )}
    </KeyboardAvoidingView>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    metaBar: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 16,
      paddingVertical: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    subject: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.base,
      color: colors.textPrimary,
      flex: 1,
      marginRight: 8,
    },
    status: { fontFamily: fonts.bodyMed, fontSize: sizes.sm },
    listContent: { paddingHorizontal: 12, paddingVertical: 12 },
    msgContainer: { marginVertical: 4, maxWidth: "80%" },
    msgRight: { alignSelf: "flex-end" },
    msgLeft: { alignSelf: "flex-start" },
    bubble: { borderRadius: 14, paddingHorizontal: 14, paddingVertical: 10 },
    bubbleUser: { backgroundColor: colors.primary, borderBottomRightRadius: 4 },
    bubbleSupport: {
      backgroundColor: colors.surface,
      borderWidth: 1,
      borderColor: colors.border,
      borderBottomLeftRadius: 4,
    },
    senderLabel: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      marginBottom: 4,
    },
    msgText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      lineHeight: sizes.base * 1.5,
    },
    msgTextUser: { color: "#fff" },
    msgTextSupport: { color: colors.textPrimary },
    msgTime: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: "rgba(255,255,255,0.7)",
      marginTop: 4,
      alignSelf: "flex-end",
    },
  });
