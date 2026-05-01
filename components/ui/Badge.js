import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * @param {string} label
 * @param {string} color - Foreground text/icon color
 * @param {string} bg - Background tint color
 * @param {'sm'|'md'} size
 */
export default function Badge({ label, color, bg, size = "md", style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View
      style={[
        styles.badge,
        { backgroundColor: bg || colors.backgroundAlt },
        size === "sm" && styles.sm,
        style,
      ]}
    >
      <Text
        style={[
          styles.text,
          { color: color || colors.textSecondary },
          size === "sm" && styles.textSm,
        ]}
        numberOfLines={1}
      >
        {label}
      </Text>
    </View>
  );
}

const createStyles = (_colors) =>
  StyleSheet.create({
    badge: {
      height: 28,
      paddingHorizontal: 10,
      borderRadius: radius.full,
      alignItems: "center",
      justifyContent: "center",
      alignSelf: "flex-start",
    },
    text: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.xs,
      letterSpacing: 0.2,
    },
    sm: {
      height: 22,
      paddingHorizontal: 8,
    },
    textSm: {
      fontSize: 11,
    },
  });
