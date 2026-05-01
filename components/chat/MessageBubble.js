import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatTime } from "../../utils/formatDate";

/**
 * Individual chat message bubble.
 * Customer messages appear on the right, manufacturer on the left.
 *
 * @param {Object} message - { _id, content, senderRole, createdAt, isOptimistic }
 * @param {boolean} isCustomer - true = right-aligned blue/purple bubble
 */
export default function MessageBubble({ message, isCustomer }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View
      style={[
        styles.container,
        isCustomer ? styles.customerContainer : styles.manufacturerContainer,
      ]}
    >
      <View
        style={[
          styles.bubble,
          isCustomer ? styles.customerBubble : styles.manufacturerBubble,
        ]}
      >
        <Text
          style={[
            styles.text,
            isCustomer ? styles.customerText : styles.manufacturerText,
          ]}
        >
          {message.content}
        </Text>
      </View>
      <Text
        style={[styles.time, isCustomer ? styles.timeRight : styles.timeLeft]}
      >
        {formatTime(message.createdAt)}
        {message.isOptimistic ? " •" : ""}
      </Text>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      marginVertical: 3,
      maxWidth: "78%",
    },
    customerContainer: {
      alignSelf: "flex-end",
      alignItems: "flex-end",
    },
    manufacturerContainer: {
      alignSelf: "flex-start",
      alignItems: "flex-start",
    },
    bubble: {
      borderRadius: 16,
      paddingHorizontal: 14,
      paddingVertical: 10,
      maxWidth: "100%",
    },
    customerBubble: {
      backgroundColor: colors.primary,
      borderBottomRightRadius: 4,
    },
    manufacturerBubble: {
      backgroundColor: colors.surface,
      borderBottomLeftRadius: 4,
      borderWidth: 1,
      borderColor: colors.border,
    },
    text: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      lineHeight: sizes.base * 1.5,
    },
    customerText: {
      color: "#ffffff",
    },
    manufacturerText: {
      color: colors.textPrimary,
    },
    time: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.textSecondary,
      marginTop: 3,
      marginHorizontal: 4,
    },
    timeRight: {
      textAlign: "right",
    },
    timeLeft: {
      textAlign: "left",
    },
  });
