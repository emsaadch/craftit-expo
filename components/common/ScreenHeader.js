import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Reusable screen header with back button, title, and optional right action.
 * @param {string} title
 * @param {boolean} showBack - Show back arrow (default true)
 * @param {ReactNode} rightAction - Custom right-side element
 * @param {function} onBack - Custom back handler (default: router.back())
 * @param {boolean} dark - Dark theme header (for auth or model viewer)
 */
export default function ScreenHeader({
  title,
  showBack = true,
  rightAction,
  onBack,
  dark = false,
  style,
}) {
  const router = useRouter();
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const handleBack =
    onBack ||
    (() => {
      if (router.canGoBack()) {
        router.back();
        return;
      }
      router.replace("/(tabs)");
    });

  return (
    <View
      style={[
        styles.container,
        dark ? styles.darkContainer : styles.lightContainer,
        { paddingTop: insets.top + 8 },
        style,
      ]}
    >
      {showBack ? (
        <TouchableOpacity
          onPress={handleBack}
          style={styles.backBtn}
          hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
        >
          <Ionicons
            name="arrow-back"
            size={24}
            color={dark ? colors.darkTextHeading : colors.textPrimary}
          />
        </TouchableOpacity>
      ) : (
        <View style={styles.backBtn} />
      )}

      <Text
        style={[styles.title, dark ? styles.titleDark : styles.titleLight]}
        numberOfLines={1}
      >
        {title}
      </Text>

      <View style={styles.rightSlot}>{rightAction || null}</View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingBottom: 12,
      borderBottomWidth: 1,
    },
    lightContainer: {
      backgroundColor: colors.surface,
      borderBottomColor: colors.border,
    },
    darkContainer: {
      backgroundColor: "transparent",
      borderBottomColor: "rgba(255,255,255,0.1)",
    },
    backBtn: {
      width: 36,
      alignItems: "flex-start",
    },
    title: {
      flex: 1,
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      textAlign: "center",
    },
    titleLight: {
      color: colors.textPrimary,
    },
    titleDark: {
      color: colors.darkTextHeading,
    },
    rightSlot: {
      width: 36,
      alignItems: "flex-end",
    },
  });
