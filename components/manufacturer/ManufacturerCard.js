import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import VerificationBadge from "./VerificationBadge";

export default function ManufacturerCard({ manufacturer, style }) {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  return (
    <TouchableOpacity
      style={[styles.card, shadow.sm, style]}
      onPress={() => router.push(`/manufacturer/${manufacturer._id}`)}
      activeOpacity={0.9}
    >
      <View style={styles.row}>
        <Image
          source={
            manufacturer.profileImage
              ? { uri: manufacturer.profileImage }
              : null
          }
          style={styles.avatar}
          contentFit="cover"
        />
        <View style={styles.info}>
          <Text style={styles.name} numberOfLines={1}>
            {manufacturer.businessName}
          </Text>
          <VerificationBadge status={manufacturer.verificationStatus} />
          {manufacturer.location?.city ? (
            <View style={styles.locationRow}>
              <Ionicons
                name="location-outline"
                size={12}
                color={colors.textSecondary}
              />
              <Text style={styles.location}>
                {manufacturer.location.city}, {manufacturer.location.country}
              </Text>
            </View>
          ) : null}
        </View>
      </View>
    </TouchableOpacity>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 12,
    },
    row: {
      flexDirection: "row",
      alignItems: "center",
    },
    avatar: {
      width: 48,
      height: 48,
      borderRadius: 24,
      backgroundColor: colors.backgroundAlt,
      marginRight: 12,
    },
    info: {
      flex: 1,
      gap: 4,
    },
    name: {
      fontFamily: fonts.heading,
      fontSize: sizes.md,
      color: colors.textPrimary,
    },
    locationRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 3,
      marginTop: 4,
    },
    location: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
  });
