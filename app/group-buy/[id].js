import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import ScreenHeader from "../../components/common/ScreenHeader";
import LoadingOverlay from "../../components/common/LoadingOverlay";
import { useGroupBuy } from "../../hooks/useGroupBuys";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatPrice } from "../../utils/formatPrice";
import { formatAbsolute, formatCountdown } from "../../utils/formatDate";

export default function GroupBuyDetailScreen() {
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { data: groupBuy, isLoading } = useGroupBuy(id);

  if (isLoading) return <LoadingOverlay message="Loading group buy..." />;
  if (!groupBuy) return null;

  const isOpen = groupBuy.status === "open";
  const progress = Math.min(
    1,
    (groupBuy.currentParticipants || 0) / (groupBuy.targetParticipants || 1),
  );

  const activeTier =
    groupBuy.tiers?.find(
      (t) => (groupBuy.currentParticipants || 0) >= (t.minParticipants || 0),
    ) || groupBuy.tiers?.[0];

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Group Buy" showBack />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 80 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Header */}
          <Text style={styles.title}>{groupBuy.title}</Text>
          <Text style={styles.subtitle}>{groupBuy.description}</Text>

          {/* Status + countdown */}
          <View style={styles.metaRow}>
            <View
              style={[
                styles.statusPill,
                isOpen ? styles.statusOpen : styles.statusClosed,
              ]}
            >
              <Text style={styles.statusText}>
                {isOpen ? "Open" : groupBuy.status}
              </Text>
            </View>
            <View style={styles.countdown}>
              <Ionicons
                name="time-outline"
                size={14}
                color={colors.warning.text}
              />
              <Text style={styles.countdownText}>
                {formatCountdown(groupBuy.endDate)}
              </Text>
            </View>
          </View>

          {/* Progress bar */}
          <View style={[styles.progressCard, shadow.sm]}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>
                {groupBuy.currentParticipants || 0} participants
              </Text>
              <Text style={styles.progressLabel}>
                Goal: {groupBuy.targetParticipants}
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[styles.progressFill, { width: `${progress * 100}%` }]}
              />
            </View>
            <Text style={styles.progressPercent}>
              {Math.round(progress * 100)}% filled
            </Text>
          </View>

          {/* Pricing tiers */}
          {groupBuy.tiers?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pricing Tiers</Text>
              {groupBuy.tiers.map((tier, i) => (
                <View
                  key={i}
                  style={[
                    styles.tierRow,
                    tier === activeTier && styles.tierRowActive,
                  ]}
                >
                  <View>
                    <Text style={styles.tierLabel}>
                      {tier.minParticipants}+ participants
                    </Text>
                    <Text style={styles.tierPrice}>
                      {formatPrice(tier.pricePerUnit)} / unit
                    </Text>
                  </View>
                  {tier === activeTier && (
                    <View style={styles.activeTierChip}>
                      <Text style={styles.activeTierText}>Current Tier</Text>
                    </View>
                  )}
                </View>
              ))}
            </View>
          )}

          {/* Manufacturer */}
          {groupBuy.manufacturer && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Manufacturer</Text>
              <TouchableOpacity
                onPress={() =>
                  router.push(`/manufacturer/${groupBuy.manufacturer._id}`)
                }
              >
                <Text style={styles.link}>
                  {groupBuy.manufacturer.businessName}
                </Text>
              </TouchableOpacity>
            </View>
          )}

          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Closes</Text>
            <Text style={styles.bodyText}>
              {formatAbsolute(groupBuy.endDate)}
            </Text>
          </View>
        </View>
      </ScrollView>

      <View style={[styles.readOnlyBar, shadow.lg]}>
        <Text style={styles.readOnlyText}>
          To join this group buy, please visit the CraftIt website. You can
          continue viewing active campaigns in the mobile app.
        </Text>
      </View>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16 },
    title: {
      fontFamily: fonts.display,
      fontSize: sizes["2xl"],
      color: colors.textPrimary,
      marginBottom: 8,
      lineHeight: sizes["2xl"] * 1.2,
    },
    subtitle: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.6,
      marginBottom: 12,
    },
    metaRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 12,
      marginBottom: 16,
    },
    statusPill: {
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: radius.full,
    },
    statusOpen: { backgroundColor: colors.success.bg },
    statusClosed: { backgroundColor: colors.backgroundAlt },
    statusText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.success.text,
    },
    countdown: { flexDirection: "row", alignItems: "center", gap: 4 },
    countdownText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.warning.text,
    },
    progressCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 20,
    },
    progressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    progressLabel: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textBody,
    },
    progressBar: {
      height: 8,
      backgroundColor: colors.backgroundAlt,
      borderRadius: 4,
      overflow: "hidden",
      marginBottom: 6,
    },
    progressFill: {
      height: "100%",
      backgroundColor: colors.secondary,
      borderRadius: 4,
    },
    progressPercent: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      textAlign: "right",
    },
    section: { marginBottom: 20 },
    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      color: colors.textPrimary,
      marginBottom: 10,
    },
    tierRow: {
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 8,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
    },
    tierRowActive: {
      borderColor: colors.secondary + "60",
      backgroundColor: colors.secondary + "06",
    },
    tierLabel: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      marginBottom: 2,
    },
    tierPrice: {
      fontFamily: fonts.display,
      fontSize: sizes.md,
      color: colors.primary,
    },
    activeTierChip: {
      backgroundColor: colors.secondary,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    activeTierText: { fontFamily: fonts.bodyMed, fontSize: 11, color: "#fff" },
    bodyText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
    },
    link: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.primary,
      textDecorationLine: "underline",
    },
    readOnlyBar: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      alignItems: "center",
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 12,
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    readOnlyText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      textAlign: "center",
    },
  });
