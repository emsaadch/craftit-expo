import React, { useMemo, useCallback } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter, useFocusEffect } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenHeader from "../../components/common/ScreenHeader";
import LoadingOverlay from "../../components/common/LoadingOverlay";
import ErrorView from "../../components/common/ErrorView";
import { showToast } from "../../components/ui/Toast";
import { useRFQ } from "../../hooks/useRFQs";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatAbsolute, formatCountdown } from "../../utils/formatDate";
import { formatPrice } from "../../utils/formatPrice";

const STALE_MS = 60 * 1000;

function getWebBaseUrl() {
  return (
    process.env.EXPO_PUBLIC_WEB_URL ||
    (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/api\/?$/, "")
  );
}

// ─── Status badge ─────────────────────────────────────────────────────────────
function StatusBadge({ status, colors, styles }) {
  const map = {
    active: {
      bg: colors.success.bg,
      text: colors.success.text,
      label: "Active",
    },
    closed: {
      bg: colors.backgroundAlt,
      text: colors.textSecondary,
      label: "Closed",
    },
    bid_accepted: {
      bg: colors.primary + "18",
      text: colors.primary,
      label: "Bid Accepted",
    },
    cancelled: {
      bg: colors.error.bg,
      text: colors.error.text,
      label: "Cancelled",
    },
  };
  const s = map[status] || map.closed;
  return (
    <View style={[styles.badge, { backgroundColor: s.bg }]}>
      <Text style={[styles.badgeText, { color: s.text }]}>{s.label}</Text>
    </View>
  );
}

// ─── Bid card ─────────────────────────────────────────────────────────────────
function BidCard({ bid, onPress, styles, colors }) {
  const statusColor =
    {
      pending: colors.textSecondary,
      under_consideration: colors.warning?.text || colors.accent,
      accepted: colors.success.text,
      rejected: colors.error.text,
      withdrawn: colors.textSecondary,
    }[bid.status] || colors.textSecondary;

  const statusLabel =
    {
      pending: "Pending",
      under_consideration: "Shortlisted",
      accepted: "Accepted",
      rejected: "Rejected",
      withdrawn: "Withdrawn",
    }[bid.status] || bid.status;

  return (
    <TouchableOpacity
      style={[styles.bidCard, shadow.sm]}
      onPress={onPress}
      activeOpacity={0.75}
    >
      <View style={styles.bidCardHeader}>
        <View style={styles.bidMfInfo}>
          <Text style={styles.bidMfName} numberOfLines={1}>
            {bid.manufacturerName}
          </Text>
          {bid.manufacturerVerified && (
            <Ionicons
              name="checkmark-circle"
              size={14}
              color={colors.primary}
              style={{ marginLeft: 4 }}
            />
          )}
          {bid.manufacturerRating != null && (
            <View style={styles.ratingRow}>
              <Ionicons name="star" size={11} color={colors.accent} />
              <Text style={styles.ratingText}>
                {bid.manufacturerRating.toFixed(1)}
              </Text>
            </View>
          )}
        </View>
        <Text style={[styles.bidStatus, { color: statusColor }]}>
          {statusLabel}
        </Text>
      </View>

      <View style={styles.bidDetails}>
        <View style={styles.bidDetailItem}>
          <Text style={styles.bidDetailLabel}>Bid Amount</Text>
          <Text style={styles.bidAmount}>{formatPrice(bid.amount)}</Text>
        </View>
        {bid.timeline && (
          <View style={styles.bidDetailItem}>
            <Text style={styles.bidDetailLabel}>Timeline</Text>
            <Text style={styles.bidDetailValue}>{bid.timeline} days</Text>
          </View>
        )}
        {bid.submittedAt && (
          <View style={styles.bidDetailItem}>
            <Text style={styles.bidDetailLabel}>Submitted</Text>
            <Text style={styles.bidDetailValue}>
              {formatAbsolute(bid.submittedAt)}
            </Text>
          </View>
        )}
      </View>

      <View style={styles.bidCardFooter}>
        <Ionicons
          name="chevron-forward"
          size={16}
          color={colors.textSecondary}
        />
      </View>
    </TouchableOpacity>
  );
}

export default function RFQDetailScreen() {
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const router = useRouter();
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () => createStyles(colors, insets.bottom),
    [colors, insets.bottom],
  );

  const { data, isLoading, isError, refetch, dataUpdatedAt } = useRFQ(id);

  useFocusEffect(
    useCallback(() => {
      const ageMs = Date.now() - (dataUpdatedAt || 0);
      if (ageMs > STALE_MS) refetch();
    }, [refetch, dataUpdatedAt]),
  );

  const webUrl = getWebBaseUrl();

  const openWebsite = async () => {
    if (!webUrl) return;
    try {
      await Linking.openURL(webUrl);
    } catch {
      showToast("Unable to open the website.", "error");
    }
  };

  if (isLoading) return <LoadingOverlay message="Loading RFQ..." />;
  if (isError) return <ErrorView onRetry={refetch} />;
  if (!data) return null;

  const { rfq, bids } = data;

  return (
    <View style={styles.screen}>
      <ScreenHeader title={`RFQ #${rfq.rfqNumber}`} showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={refetch} />
        }
      >
        <View style={styles.content}>
          {/* Status + timer */}
          <View style={styles.topRow}>
            <StatusBadge status={rfq.status} colors={colors} styles={styles} />
            {rfq.status === "active" && rfq.endDate && (
              <View style={styles.countdownRow}>
                <Ionicons
                  name="time-outline"
                  size={13}
                  color={colors.warning?.text || colors.accent}
                />
                <Text style={styles.countdownText}>
                  {formatCountdown(rfq.endDate)}
                </Text>
              </View>
            )}
          </View>

          {/* Title + description */}
          <Text style={styles.title}>{rfq.title}</Text>
          {rfq.description ? (
            <Text style={styles.description}>{rfq.description}</Text>
          ) : null}

          {/* Info grid */}
          <View style={[styles.infoCard, shadow.sm]}>
            {rfq.quantity != null && (
              <InfoRow
                icon="layers-outline"
                label="Quantity"
                value={String(rfq.quantity)}
                colors={colors}
                styles={styles}
              />
            )}
            {rfq.deadline && (
              <InfoRow
                icon="calendar-outline"
                label="Deadline"
                value={formatAbsolute(rfq.deadline)}
                colors={colors}
                styles={styles}
              />
            )}
            {rfq.budget != null && (
              <InfoRow
                icon="cash-outline"
                label="Budget"
                value={formatPrice(rfq.budget)}
                colors={colors}
                styles={styles}
              />
            )}
            {rfq.endDate && (
              <InfoRow
                icon="hourglass-outline"
                label="RFQ Closes"
                value={formatAbsolute(rfq.endDate)}
                colors={colors}
                styles={styles}
              />
            )}
            {rfq.bidsCount != null && (
              <InfoRow
                icon="document-text-outline"
                label="Bids Received"
                value={String(rfq.bidsCount)}
                colors={colors}
                styles={styles}
                last
              />
            )}
          </View>

          {/* Materials */}
          {rfq.materialPreferences?.length > 0 && (
            <View style={[styles.infoCard, shadow.sm]}>
              <Text style={styles.sectionTitle}>Material Preferences</Text>
              <View style={styles.tagsRow}>
                {rfq.materialPreferences.map((m, i) => (
                  <View key={i} style={styles.tag}>
                    <Text style={styles.tagText}>{m}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Colors */}
          {rfq.colorSpecifications?.length > 0 && (
            <View style={[styles.infoCard, shadow.sm]}>
              <Text style={styles.sectionTitle}>Color Specifications</Text>
              <View style={styles.tagsRow}>
                {rfq.colorSpecifications.map((c, i) => (
                  <View key={i} style={styles.tag}>
                    <Text style={styles.tagText}>{c}</Text>
                  </View>
                ))}
              </View>
            </View>
          )}

          {/* Special requirements */}
          {rfq.specialRequirements ? (
            <View style={[styles.infoCard, shadow.sm]}>
              <Text style={styles.sectionTitle}>Special Requirements</Text>
              <Text style={styles.bodyText}>{rfq.specialRequirements}</Text>
            </View>
          ) : null}

          {/* Bids section */}
          <Text style={styles.bidsHeading}>Bids ({bids?.length ?? 0})</Text>

          {!bids || bids.length === 0 ? (
            <View style={styles.emptyBids}>
              <Ionicons
                name="document-text-outline"
                size={32}
                color={colors.textSecondary}
              />
              <Text style={styles.emptyBidsText}>No bids received yet</Text>
            </View>
          ) : (
            bids.map((bid) => (
              <BidCard
                key={bid._id}
                bid={bid}
                onPress={() => router.push(`/rfq/bid/${bid._id}`)}
                styles={styles}
                colors={colors}
              />
            ))
          )}
        </View>
      </ScrollView>

      {/* Fixed bottom bar — same pattern as group-buy screen */}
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
            To accept, compare or cancel bids, visit CraftIt on the web.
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
            To accept, compare or cancel bids, visit CraftIt on the web.
          </Text>
        </View>
      )}
    </View>
  );
}

function InfoRow({ icon, label, value, colors, styles, last }) {
  return (
    <View style={[styles.infoRow, !last && styles.infoRowBorder]}>
      <Ionicons
        name={icon}
        size={15}
        color={colors.textSecondary}
        style={{ marginRight: 8 }}
      />
      <Text style={styles.infoLabel}>{label}</Text>
      <Text style={styles.infoValue} numberOfLines={1}>
        {value}
      </Text>
    </View>
  );
}

const createStyles = (colors, bottomInset) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16 },

    topRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 10,
      marginBottom: 12,
    },
    badge: {
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
    },
    badgeText: { fontFamily: fonts.bodyMed, fontSize: sizes.sm },
    countdownRow: { flexDirection: "row", alignItems: "center", gap: 4 },
    countdownText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.warning?.text || colors.accent,
    },

    title: {
      fontFamily: fonts.display,
      fontSize: sizes["2xl"],
      color: colors.textPrimary,
      marginBottom: 8,
      lineHeight: sizes["2xl"] * 1.25,
    },
    description: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.6,
      marginBottom: 16,
    },

    infoCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 12,
      overflow: "hidden",
    },
    infoRow: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 12,
    },
    infoRowBorder: { borderBottomWidth: 1, borderBottomColor: colors.border },
    infoLabel: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      flex: 1,
    },
    infoValue: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textPrimary,
      maxWidth: "50%",
      textAlign: "right",
    },

    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
      paddingHorizontal: 14,
      paddingTop: 12,
      paddingBottom: 8,
    },
    tagsRow: {
      flexDirection: "row",
      flexWrap: "wrap",
      gap: 8,
      paddingHorizontal: 14,
      paddingBottom: 12,
    },
    tag: {
      backgroundColor: colors.backgroundAlt,
      borderRadius: radius.full,
      paddingHorizontal: 10,
      paddingVertical: 4,
    },
    tagText: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    bodyText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.6,
      paddingHorizontal: 14,
      paddingBottom: 12,
    },

    bidsHeading: {
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      color: colors.textPrimary,
      marginBottom: 12,
    },

    bidCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      marginBottom: 10,
    },
    bidCardHeader: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 10,
    },
    bidMfInfo: {
      flexDirection: "row",
      alignItems: "center",
      flex: 1,
      marginRight: 8,
    },
    bidMfName: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
    },
    ratingRow: {
      flexDirection: "row",
      alignItems: "center",
      marginLeft: 6,
      gap: 2,
    },
    ratingText: {
      fontFamily: fonts.bodyMed,
      fontSize: 11,
      color: colors.textSecondary,
    },
    bidStatus: { fontFamily: fonts.bodyMed, fontSize: sizes.sm },
    bidDetails: {
      flexDirection: "row",
      gap: 16,
      flexWrap: "wrap",
      marginBottom: 8,
    },
    bidDetailItem: {},
    bidDetailLabel: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      marginBottom: 2,
    },
    bidAmount: {
      fontFamily: fonts.display,
      fontSize: sizes.md,
      color: colors.primary,
    },
    bidDetailValue: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textPrimary,
    },
    bidCardFooter: { alignItems: "flex-end" },

    emptyBids: { alignItems: "center", paddingVertical: 32, gap: 8 },
    emptyBidsText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textSecondary,
    },

    // Fixed bottom bar — identical to group-buy and bid screens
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
