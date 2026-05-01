import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { fonts } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { Ionicons } from "@expo/vector-icons";

/**
 * Shown on the manufacturer's profile — green for verified, gray for unverified.
 */
export default function VerificationBadge({ status, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const isVerified = status === "verified";
  return (
    <View
      style={[
        styles.container,
        isVerified ? styles.verified : styles.unverified,
        style,
      ]}
    >
      <Ionicons
        name={isVerified ? "shield-checkmark" : "shield-outline"}
        size={13}
        color={isVerified ? colors.success.text : colors.textSecondary}
        style={{ marginRight: 4 }}
      />
      <Text
        style={[
          styles.text,
          isVerified ? styles.verifiedText : styles.unverifiedText,
        ]}
      >
        {isVerified ? "Verified" : "Unverified"}
      </Text>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: 999,
      alignSelf: "center",
    },
    verified: {
      backgroundColor: colors.success.bg,
    },
    unverified: {
      backgroundColor: colors.backgroundAlt,
    },
    text: {
      fontFamily: fonts.bodyMed,
      fontSize: 11,
    },
    verifiedText: {
      color: colors.success.text,
    },
    unverifiedText: {
      color: colors.textSecondary,
    },
  });
