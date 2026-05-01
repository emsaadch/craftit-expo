import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { SecondaryButton } from "../ui/Button";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Full-screen error view with retry button.
 * Used when server returns 5xx or network is unavailable.
 */
export default function ErrorView({ message, onRetry, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        <Ionicons
          name="alert-circle-outline"
          size={40}
          color={colors.error.text + "80"}
        />
      </View>
      <Text style={styles.title}>Something went wrong</Text>
      <Text style={styles.message}>
        {message || "Unable to load content. Please try again."}
      </Text>
      {onRetry ? (
        <SecondaryButton
          title="Try Again"
          onPress={onRetry}
          style={{ marginTop: 20, width: 160 }}
        />
      ) : null}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flex: 1,
      alignItems: "center",
      justifyContent: "center",
      padding: 40,
      backgroundColor: colors.background,
    },
    iconCircle: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.error.bg,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 20,
    },
    title: {
      fontFamily: fonts.heading,
      fontSize: sizes.xl,
      color: colors.textPrimary,
      textAlign: "center",
      marginBottom: 8,
    },
    message: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: sizes.base * 1.6,
    },
  });
