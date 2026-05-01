import React, { useMemo } from "react";
import { View, ActivityIndicator, StyleSheet, Text } from "react-native";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Full-screen loading overlay with spinner.
 * Use for blocking operations (initial auth, critical mutations).
 */
export default function LoadingOverlay({ message }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <ActivityIndicator size="large" color={colors.primary} />
      {message ? <Text style={styles.message}>{message}</Text> : null}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      backgroundColor: colors.background,
      alignItems: "center",
      justifyContent: "center",
      gap: 16,
    },
    message: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textSecondary,
    },
  });
