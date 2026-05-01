import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Fallback shown when 3D model URL is absent or model fails to load.
 */
export default function ModelFallback() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.container}>
      <Ionicons name="cube-outline" size={40} color={colors.textPlaceholder} />
      <Text style={styles.title}>3D Preview Unavailable</Text>
      <Text style={styles.subtitle}>The 3D model could not be loaded.</Text>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      height: 280,
      backgroundColor: colors.backgroundAlt,
      borderRadius: 12,
      alignItems: "center",
      justifyContent: "center",
      gap: 8,
    },
    title: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textSecondary,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textPlaceholder,
    },
  });
