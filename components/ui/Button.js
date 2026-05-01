import React, { useMemo } from "react";
import {
  TouchableOpacity,
  Text,
  StyleSheet,
  ActivityIndicator,
} from "react-native";
import { LinearGradient } from "expo-linear-gradient";
import { fonts, sizes, button as buttonTokens } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Primary gradient button.
 */
function PrimaryButton({
  title,
  onPress,
  loading,
  disabled,
  style,
  textStyle,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[styles.touchable, style]}
    >
      <LinearGradient
        colors={colors.primaryGradient}
        start={{ x: 0, y: 0 }}
        end={{ x: 1, y: 0 }}
        style={[styles.base, disabled && styles.disabled]}
      >
        {loading ? (
          <ActivityIndicator color="#fff" size="small" />
        ) : (
          <Text style={[styles.primaryText, textStyle]}>{title}</Text>
        )}
      </LinearGradient>
    </TouchableOpacity>
  );
}

/**
 * Secondary outlined button.
 */
function SecondaryButton({
  title,
  onPress,
  loading,
  disabled,
  style,
  textStyle,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.base,
        styles.secondary,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.primary} size="small" />
      ) : (
        <Text style={[styles.secondaryText, textStyle]}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

/**
 * Ghost / text-only button.
 */
function GhostButton({ title, onPress, disabled, style, textStyle }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled}
      activeOpacity={0.7}
      style={[styles.ghost, style]}
    >
      <Text style={[styles.ghostText, textStyle]}>{title}</Text>
    </TouchableOpacity>
  );
}

/**
 * Destructive button (outlined red).
 */
function DestructiveButton({ title, onPress, loading, disabled, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      onPress={onPress}
      disabled={disabled || loading}
      activeOpacity={0.85}
      style={[
        styles.base,
        styles.destructive,
        disabled && styles.disabled,
        style,
      ]}
    >
      {loading ? (
        <ActivityIndicator color={colors.error.text} size="small" />
      ) : (
        <Text style={styles.destructiveText}>{title}</Text>
      )}
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    touchable: {
      width: "100%",
    },
    base: {
      height: buttonTokens.height,
      borderRadius: buttonTokens.borderRadius,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: buttonTokens.paddingH,
    },
    primaryText: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.md,
      color: "#ffffff",
      letterSpacing: 0.2,
    },
    secondary: {
      backgroundColor: "transparent",
      borderWidth: 1.5,
      borderColor: colors.primary,
    },
    secondaryText: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.md,
      color: colors.primary,
    },
    ghost: {
      alignItems: "center",
      justifyContent: "center",
      paddingVertical: 8,
      paddingHorizontal: 4,
    },
    ghostText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textSecondary,
    },
    destructive: {
      backgroundColor: "transparent",
      borderWidth: 1.5,
      borderColor: colors.error.text,
    },
    destructiveText: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.md,
      color: colors.error.text,
    },
    disabled: {
      opacity: buttonTokens.disabledOpacity,
    },
  });

export { PrimaryButton, SecondaryButton, GhostButton, DestructiveButton };
