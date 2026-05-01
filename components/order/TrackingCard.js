import React, { useMemo } from "react";
import { View, Text, TouchableOpacity, StyleSheet } from "react-native";
import * as Clipboard from "expo-clipboard";
import * as Linking from "expo-linking";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { CARRIER_URLS } from "../../constants/carriers";
import { showToast } from "../ui/Toast";
import { PrimaryButton } from "../ui/Button";

/**
 * Tracking information card shown on order detail when status is shipped/completed.
 */
export default function TrackingCard({ carrier, trackingNumber, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const trackUrl = CARRIER_URLS[carrier]
    ? CARRIER_URLS[carrier] + trackingNumber
    : null;

  const handleCopy = async () => {
    await Clipboard.setStringAsync(trackingNumber);
    showToast("Tracking number copied!", "success");
  };

  const handleTrack = () => {
    if (trackUrl) {
      Linking.openURL(trackUrl);
    } else {
      showToast("Tracking URL not available for this carrier.", "warning");
    }
  };

  return (
    <View style={[styles.card, shadow.sm, style]}>
      <View style={styles.header}>
        <Ionicons name="navigate-outline" size={18} color={colors.info.text} />
        <Text style={styles.heading}>Shipment Tracking</Text>
      </View>

      <View style={styles.row}>
        <View style={styles.field}>
          <Text style={styles.fieldLabel}>Carrier</Text>
          <Text style={styles.fieldValue}>{carrier || "N/A"}</Text>
        </View>
        <View style={[styles.field, styles.fieldRight]}>
          <Text style={styles.fieldLabel}>Tracking No.</Text>
          <View style={styles.trackRow}>
            <Text style={styles.trackNumber} numberOfLines={1}>
              {trackingNumber}
            </Text>
            <TouchableOpacity
              onPress={handleCopy}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
            >
              <Ionicons name="copy-outline" size={16} color={colors.primary} />
            </TouchableOpacity>
          </View>
        </View>
      </View>

      <PrimaryButton
        title="Track Shipment →"
        onPress={handleTrack}
        style={{ marginTop: 12 }}
      />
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
      borderColor: colors.info.bg,
    },
    header: {
      flexDirection: "row",
      alignItems: "center",
      gap: 8,
      marginBottom: 12,
    },
    heading: {
      fontFamily: fonts.heading,
      fontSize: sizes.md,
      color: colors.textPrimary,
    },
    row: {
      flexDirection: "row",
    },
    field: {
      flex: 1,
    },
    fieldRight: {
      flex: 1.5,
    },
    fieldLabel: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      marginBottom: 2,
    },
    fieldValue: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textPrimary,
    },
    trackRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
    },
    trackNumber: {
      fontFamily: fonts.mono,
      fontSize: sizes.sm,
      color: colors.textPrimary,
      flex: 1,
    },
  });
