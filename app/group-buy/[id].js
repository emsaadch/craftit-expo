import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenHeader from "../../components/common/ScreenHeader";
import LoadingOverlay from "../../components/common/LoadingOverlay";
import { useGroupBuy } from "../../hooks/useGroupBuys";
import { showToast } from "../../components/ui/Toast";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatPrice } from "../../utils/formatPrice";
import { formatAbsolute, formatCountdown } from "../../utils/formatDate";

// Read base URL from env — item-specific paths intentionally omitted per spec
function getWebBaseUrl() {
  return (
    process.env.EXPO_PUBLIC_WEB_URL ||
    (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/api\/?$/, "")
  );
}

export default function GroupBuyDetailScreen() {
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () => createStyles(colors, insets.bottom),
    [colors, insets.bottom],
  );
  const { data: groupBuy, isLoading } = useGroupBuy(id);

  const webUrl = getWebBaseUrl();

  const openWebsite = async () => {
    if (!webUrl) return; // bar is non-tappable when no URL — handled in render
    try {
      await Linking.openURL(webUrl);
    } catch {
      showToast("Unable to open the website.", "error");
    }
  };

  if (isLoading) return <LoadingOverlay message="Loading group buy..." />;
  if (!groupBuy) return null;

  const isOpen = groupBuy.status === "open";

  // ── Tier logic: use quantity-based thresholds (minQuantity), not participant count ──
  // currentQuantity = total units ordered by all participants (cached on the model)
  const currentQty = groupBuy.currentQuantity ?? 0;
  const currentParticipantCount = groupBuy.currentParticipants ?? 0;

  // Find the highest unlocked tier by comparing currentQuantity vs tier.minQuantity
  // groupBuy.currentTierIndex is pre-computed server-side; use it as primary source
  let activeTierIndex = groupBuy.currentTierIndex ?? -1;
  if (activeTierIndex < 0 && groupBuy.tiers?.length > 0) {
    // Fallback: compute client-side if server value is missing
    for (let i = groupBuy.tiers.length - 1; i >= 0; i--) {
      const threshold =
        groupBuy.tiers[i].minQuantity ?? groupBuy.tiers[i].minParticipants ?? 0;
      if (currentQty >= threshold) {
        activeTierIndex = i;
        break;
      }
    }
  }
  const activeTier =
    activeTierIndex >= 0 ? groupBuy.tiers[activeTierIndex] : null;

  // Progress bar: show units ordered vs next tier threshold
  // If all tiers unlocked, show vs the highest tier threshold
  const nextTier = groupBuy.tiers?.find((t, i) => {
    const threshold = t.minQuantity ?? t.minParticipants ?? 0;
    return currentQty < threshold;
  });
  const progressTarget = nextTier
    ? (nextTier.minQuantity ?? nextTier.minParticipants ?? 1)
    : (groupBuy.tiers?.[groupBuy.tiers.length - 1]?.minQuantity ?? 1);
  const progress = Math.min(
    1,
    progressTarget > 0 ? currentQty / progressTarget : 1,
  );
  const allTiersUnlocked = !nextTier && groupBuy.tiers?.length > 0;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Group Buy" showBack />
      <ScrollView
        contentContainerStyle={{ paddingBottom: 100 }}
        showsVerticalScrollIndicator={false}
      >
        <View style={styles.content}>
          {/* Title + description */}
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
              <Text
                style={[
                  styles.statusText,
                  {
                    color: isOpen ? colors.success.text : colors.textSecondary,
                  },
                ]}
              >
                {isOpen
                  ? "Open"
                  : groupBuy.status.charAt(0).toUpperCase() +
                    groupBuy.status.slice(1)}
              </Text>
            </View>
            {isOpen && groupBuy.endDate && (
              <View style={styles.countdown}>
                <Ionicons
                  name="time-outline"
                  size={14}
                  color={colors.warning?.text || colors.accent}
                />
                <Text style={styles.countdownText}>
                  {formatCountdown(groupBuy.endDate)}
                </Text>
              </View>
            )}
          </View>

          {/* Progress bar — quantity-based */}
          <View style={[styles.progressCard, shadow.sm]}>
            <View style={styles.progressHeader}>
              <Text style={styles.progressLabel}>
                {currentQty.toLocaleString()} units ordered
              </Text>
              <Text style={styles.progressLabel}>
                {allTiersUnlocked
                  ? "All tiers unlocked 🎉"
                  : `Next tier: ${progressTarget.toLocaleString()} units`}
              </Text>
            </View>
            <View style={styles.progressBar}>
              <View
                style={[styles.progressFill, { width: `${progress * 100}%` }]}
              />
            </View>
            <Text style={styles.progressSub}>
              {currentParticipantCount} participant
              {currentParticipantCount !== 1 ? "s" : ""} joined
            </Text>
          </View>

          {/* My participation — consistent card style matching other info cards */}
          {groupBuy.myParticipation && (
            <View style={[styles.participationCard, shadow.sm]}>
              <View style={styles.participationHeader}>
                <Text style={styles.sectionTitle}>My Participation</Text>
                <View style={styles.joinedBadge}>
                  <Ionicons
                    name="checkmark-circle"
                    size={13}
                    color={colors.success.text}
                  />
                  <Text style={styles.joinedBadgeText}>Joined</Text>
                </View>
              </View>
              {groupBuy.myParticipation.quantity ? (
                <View style={styles.partRow}>
                  <Text style={styles.partLabel}>My Quantity</Text>
                  <Text style={styles.partValue}>
                    {groupBuy.myParticipation.quantity} units
                  </Text>
                </View>
              ) : null}
              {groupBuy.myParticipation.unitPrice ? (
                <View style={[styles.partRow, styles.partRowLast]}>
                  <Text style={styles.partLabel}>Locked-in Price</Text>
                  <Text style={styles.partValueHighlight}>
                    {formatPrice(groupBuy.myParticipation.unitPrice)} / unit
                  </Text>
                </View>
              ) : null}
            </View>
          )}

          {/* Pricing tiers */}
          {groupBuy.tiers?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Pricing Tiers</Text>
              {groupBuy.tiers.map((tier, i) => {
                const threshold = tier.minQuantity ?? tier.minParticipants ?? 0;
                const price = tier.pricePerUnit ?? tier.discountedPrice ?? 0;
                const isActive = i === activeTierIndex;
                return (
                  <View
                    key={i}
                    style={[styles.tierRow, isActive && styles.tierRowActive]}
                  >
                    <View>
                      <Text style={styles.tierLabel}>
                        {threshold.toLocaleString()}+ units ordered
                      </Text>
                      <Text style={styles.tierPrice}>
                        {formatPrice(price)} / unit
                      </Text>
                    </View>
                    {isActive && (
                      <View style={styles.activeTierChip}>
                        <Text style={styles.activeTierText}>Current Tier</Text>
                      </View>
                    )}
                  </View>
                );
              })}
            </View>
          )}

          {/* Base price */}
          {groupBuy.basePrice ? (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Base Price</Text>
              <Text style={styles.bodyText}>
                {formatPrice(groupBuy.basePrice)} / unit (before any tier
                discount)
              </Text>
            </View>
          ) : null}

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

      {/* Fixed bottom bar — consistent with app pattern. Tappable only when URL is set. */}
      {webUrl ? (
        <TouchableOpacity
          style={[styles.readOnlyBar, shadow.lg]}
          onPress={openWebsite}
          activeOpacity={0.85}
        >
          <Ionicons
            name="globe-outline"
            size={16}
            color={colors.primary}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.readOnlyText}>
            To join or leave this group buy, visit CraftIt on the web.
          </Text>
          <Ionicons
            name="chevron-forward"
            size={14}
            color={colors.primary}
            style={{ marginLeft: 6 }}
          />
        </TouchableOpacity>
      ) : (
        <View style={[styles.readOnlyBar, shadow.lg]}>
          <Ionicons
            name="information-circle-outline"
            size={16}
            color={colors.textSecondary}
            style={{ marginRight: 8 }}
          />
          <Text style={styles.readOnlyText}>
            To join or leave this group buy, visit CraftIt on the web.
          </Text>
        </View>
      )}
    </View>
  );
}

const createStyles = (colors, bottomInset) =>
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
    statusText: { fontFamily: fonts.bodyMed, fontSize: sizes.sm },
    countdown: { flexDirection: "row", alignItems: "center", gap: 4 },
    countdownText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.warning?.text || colors.accent,
    },

    progressCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 14,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
    },
    progressHeader: {
      flexDirection: "row",
      justifyContent: "space-between",
      marginBottom: 10,
      gap: 8,
    },
    progressLabel: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textBody,
      flexShrink: 1,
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
    progressSub: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      textAlign: "right",
    },

    // Participation card — matches standard info card style
    participationCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 16,
      overflow: "hidden",
    },
    participationHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 14,
      paddingTop: 12,
      paddingBottom: 10,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    joinedBadge: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.success.bg,
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    joinedBadgeText: {
      fontFamily: fonts.bodyMed,
      fontSize: 11,
      color: colors.success.text,
    },
    partRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 14,
      paddingVertical: 11,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
    },
    partRowLast: { borderBottomWidth: 0 },
    partLabel: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    partValue: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textPrimary,
    },
    partValueHighlight: {
      fontFamily: fonts.display,
      fontSize: sizes.base,
      color: colors.primary,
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

    // Fixed bottom bar — identical pattern across group-buy, rfq, bid screens
    readOnlyBar: {
      position: "absolute",
      bottom: 0,
      left: 0,
      right: 0,
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.surface,
      paddingHorizontal: 16,
      paddingVertical: 14,
      paddingBottom: Math.max(bottomInset, 14),
      borderTopWidth: 1,
      borderTopColor: colors.border,
    },
    readOnlyText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      flex: 1,
      textAlign: "center",
    },
  });
