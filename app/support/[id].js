import React, { useRef, useEffect, useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  TouchableOpacity,
  ActivityIndicator,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { FlashList } from "@shopify/flash-list";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { Ionicons } from "@expo/vector-icons";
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
import { fonts, sizes, radius } from "../../constants/theme";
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

  const { data: ticket, isLoading } = useSupportTicket(id);
  const { mutate: reply, isPending: sending } = useReplySupportTicket(id);

  useEffect(() => {
    if (scrollTimerRef.current) {
      clearTimeout(scrollTimerRef.current);
    }
    scrollTimerRef.current = setTimeout(() => {
      listRef.current?.scrollToEnd?.({ animated: true });
    }, 120);
  }, [ticket?.messages?.length]);

  useEffect(() => {
    return () => {
      if (scrollTimerRef.current) {
        clearTimeout(scrollTimerRef.current);
      }
    };
  }, []);

  // Retry sending a failed optimistic message
  const handleRetry = useCallback(
    (content) => {
      reply(content, {
        onError: () => showToast("Still unable to send. Try again.", "error"),
      });
    },
    [reply],
  );

  const renderMessage = useCallback(
    ({ item }) => {
      const isUser =
        item.senderRole === "customer" ||
        item.senderId === user?._id ||
        item.senderId === user?.id;

      const isSending = item.status === "sending";
      const isError = item.status === "error";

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
              // Slightly muted opacity for optimistic/sending messages
              isSending && { opacity: 0.75 },
              isError && styles.bubbleError,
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

            {/* Timestamp + status indicator row */}
            <View style={styles.msgFooter}>
              <Text
                style={[
                  styles.msgTime,
                  !isUser && { color: colors.textSecondary },
                ]}
              >
                {formatDateTime(item.createdAt)}
              </Text>

              {/* Sending spinner */}
              {isSending && (
                <ActivityIndicator
                  size={10}
                  color={
                    isUser ? "rgba(255,255,255,0.7)" : colors.textSecondary
                  }
                  style={{ marginLeft: 4 }}
                />
              )}

              {/* Error icon + retry */}
              {isError && (
                <TouchableOpacity
                  onPress={() => handleRetry(item.content)}
                  style={styles.retryBtn}
                  hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
                >
                  <Ionicons
                    name="refresh-circle"
                    size={16}
                    color={colors.error.text}
                  />
                </TouchableOpacity>
              )}
            </View>

            {/* Retry label below bubble */}
            {isError && (
              <TouchableOpacity
                onPress={() => handleRetry(item.content)}
                style={styles.retryLabel}
              >
                <Text style={styles.retryLabelText}>
                  Failed to send — tap to retry
                </Text>
              </TouchableOpacity>
            )}
          </View>
        </View>
      );
    },
    [styles, user?._id, user?.id, colors, handleRetry],
  );

  if (isLoading) return <LoadingOverlay />;
  if (!ticket) return null;

  const messages = ticket.messages || [];
  const statusConfig = STATUS_CONFIG[ticket.status] || STATUS_CONFIG.open;

  const handleSend = (content) => {
    reply(content, {
      onError: () =>
        showToast("Message failed. Tap the refresh icon to retry.", "error"),
    });
  };

  // Display the ticket number if available, otherwise slice the _id
  const displayId = ticket.ticketNumber
    ? `#${ticket.ticketNumber}`
    : `#${id?.slice(0, 8).toUpperCase()}`;

  return (
    <KeyboardAvoidingView
      style={{ flex: 1 }}
      behavior={Platform.OS === "ios" ? "padding" : "height"}
    >
      <ScreenHeader title={`Ticket ${displayId}`} showBack />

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
    bubbleError: {
      borderColor: colors.error.text,
      borderWidth: 1,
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
    msgFooter: {
      flexDirection: "row",
      alignItems: "center",
      marginTop: 4,
      alignSelf: "flex-end",
    },
    msgTime: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: "rgba(255,255,255,0.7)",
    },
    retryBtn: { marginLeft: 4 },
    retryLabel: { marginTop: 4 },
    retryLabelText: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.error.text,
    },
  });
