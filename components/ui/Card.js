import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { radius, shadow as shadowTokens } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Surface card wrapper with consistent shadow and border radius.
 * @param {'sm'|'md'|'lg'} elevation - Shadow size
 */
export default function Card({ children, style, elevation = "sm" }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.card, shadowTokens[elevation], style]}>
      {children}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 16,
      borderWidth: 1,
      borderColor: colors.border,
    },
  });
