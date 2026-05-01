import React, { useState, useRef, useMemo } from "react";
import {
  View,
  TextInput,
  TouchableOpacity,
  StyleSheet,
  Platform,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Sticky chat input bar with expandable text input and send button.
 * @param {function} onSend - Called with the message string
 * @param {boolean} sending - Disable input while mutation in flight
 */
export default function ChatInput({ onSend, sending }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [text, setText] = useState("");
  const inputRef = useRef(null);

  const handleSend = () => {
    const trimmed = text.trim();
    if (!trimmed || sending) return;
    onSend(trimmed);
    setText("");
  };

  return (
    <View style={styles.container}>
      <TextInput
        ref={inputRef}
        style={styles.input}
        value={text}
        onChangeText={setText}
        placeholder="Type a message..."
        placeholderTextColor={colors.textPlaceholder}
        multiline
        maxLength={2000}
        numberOfLines={1}
        returnKeyType="default"
        editable={!sending}
      />
      <TouchableOpacity
        style={[
          styles.sendBtn,
          (!text.trim() || sending) && styles.sendBtnDisabled,
        ]}
        onPress={handleSend}
        disabled={!text.trim() || sending}
        activeOpacity={0.8}
      >
        <Ionicons name="send" size={18} color="#ffffff" />
      </TouchableOpacity>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "flex-end",
      paddingHorizontal: 12,
      paddingVertical: 10,
      backgroundColor: colors.surface,
      borderTopWidth: 1,
      borderTopColor: colors.border,
      gap: 8,
    },
    input: {
      flex: 1,
      backgroundColor: colors.backgroundAlt,
      borderRadius: radius.full,
      paddingHorizontal: 16,
      paddingVertical: Platform.OS === "ios" ? 10 : 8,
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textPrimary,
      maxHeight: 120,
      lineHeight: sizes.base * 1.5,
    },
    sendBtn: {
      width: 42,
      height: 42,
      borderRadius: 21,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    sendBtnDisabled: {
      backgroundColor: colors.textPlaceholder,
    },
  });
