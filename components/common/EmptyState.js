import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { PrimaryButton } from "../ui/Button";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Generic empty state with icon, message, and optional CTA button.
 * @param {string} icon - Ionicons icon name
 * @param {string} title - Primary empty state message
 * @param {string} subtitle - Secondary explanation
 * @param {string} ctaLabel - Button label (optional)
 * @param {function} onCta - Button press handler
 */
export default function EmptyState({
  icon,
  title,
  subtitle,
  ctaLabel,
  onCta,
  style,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={[styles.container, style]}>
      <View style={styles.iconCircle}>
        <Ionicons
          name={icon || "file-tray-outline"}
          size={40}
          color={colors.primary + "80"}
        />
      </View>
      <Text style={styles.title}>{title || "Nothing here yet"}</Text>
      {subtitle ? <Text style={styles.subtitle}>{subtitle}</Text> : null}
      {ctaLabel && onCta ? (
        <PrimaryButton
          title={ctaLabel}
          onPress={onCta}
          style={{ marginTop: 20, width: 180 }}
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
    },
    iconCircle: {
      width: 80,
      height: 80,
      borderRadius: 40,
      backgroundColor: colors.primary + "10",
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
    subtitle: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: sizes.base * 1.6,
    },
  });
