import React, { useMemo } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  Linking,
} from "react-native";
import { useLocalSearchParams } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import ScreenHeader from "../../../components/common/ScreenHeader";
import LoadingOverlay from "../../../components/common/LoadingOverlay";
import ErrorView from "../../../components/common/ErrorView";
import Avatar from "../../../components/ui/Avatar";
import { showToast } from "../../../components/ui/Toast";
import { useBid } from "../../../hooks/useRFQs";
import { fonts, sizes, radius, shadow } from "../../../constants/theme";
import { useTheme } from "../../../hooks/useTheme";
import { formatAbsolute } from "../../../utils/formatDate";
import { formatPrice } from "../../../utils/formatPrice";

const STATUS_CONFIG = {
  pending: { label: "Pending Review", bg: null, text: null },
  under_consideration: { label: "Shortlisted", bg: null, text: null },
  accepted: { label: "Accepted", bg: "success", text: "success" },
  rejected: { label: "Rejected", bg: "error", text: "error" },
  withdrawn: { label: "Withdrawn", bg: null, text: null },
};

function getWebBaseUrl() {
  return (
    process.env.EXPO_PUBLIC_WEB_URL ||
    (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/api\/?$/, "")
  );
}

function Section({ title, children, styles }) {
  return (
    <View style={styles.section}>
      <Text style={styles.sectionTitle}>{title}</Text>
      {children}
    </View>
  );
}

function DetailRow({ label, value, styles, colors }) {
  if (!value && value !== 0) return null;
  return (
    <View style={[styles.detailRow, { borderBottomColor: colors.border }]}>
      <Text style={styles.detailLabel}>{label}</Text>
      <Text style={styles.detailValue}>{value}</Text>
    </View>
  );
}

export default function BidDetailScreen() {
  const params = useLocalSearchParams();
  const id = Array.isArray(params.id) ? params.id[0] : params.id;
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();
  const styles = useMemo(
    () => createStyles(colors, insets.bottom),
    [colors, insets.bottom],
  );

  const { data: bid, isLoading, isError, refetch } = useBid(id);

  const webUrl = getWebBaseUrl();

  const openWebsite = async () => {
    if (!webUrl) return;
    try {
      await Linking.openURL(webUrl);
    } catch {
      showToast("Unable to open the website.", "error");
    }
  };

  if (isLoading) return <LoadingOverlay message="Loading bid..." />;
  if (isError) return <ErrorView onRetry={refetch} />;
  if (!bid) return null;

  const sc = STATUS_CONFIG[bid.status] || STATUS_CONFIG.pending;
  const statusBg = sc.bg
    ? colors[sc.bg]?.bg || colors.backgroundAlt
    : colors.backgroundAlt;
  const statusText = sc.text
    ? colors[sc.text]?.text || colors.textSecondary
    : colors.textSecondary;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Bid Details" showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 100 }}
      >
        <View style={styles.content}>
          {/* Manufacturer info */}
          <View style={[styles.mfCard, shadow.sm]}>
            <Avatar
              uri={bid.manufacturerLogo}
              name={bid.manufacturerName}
              size="lg"
            />
            <View style={styles.mfInfo}>
              <View style={styles.mfNameRow}>
                <Text style={styles.mfName} numberOfLines={1}>
                  {bid.manufacturerName}
                </Text>
                {bid.manufacturerVerified && (
                  <Ionicons
                    name="checkmark-circle"
                    size={16}
                    color={colors.primary}
                    style={{ marginLeft: 4 }}
                  />
                )}
              </View>
              {bid.manufacturerRating != null && (
                <View style={styles.ratingRow}>
                  {[1, 2, 3, 4, 5].map((i) => (
                    <Ionicons
                      key={i}
                      name={
                        i <= Math.round(bid.manufacturerRating)
                          ? "star"
                          : "star-outline"
                      }
                      size={13}
                      color={colors.accent}
                    />
                  ))}
                  <Text style={styles.ratingText}>
                    {bid.manufacturerRating.toFixed(1)}
                  </Text>
                </View>
              )}
              <View style={[styles.statusBadge, { backgroundColor: statusBg }]}>
                <Text style={[styles.statusText, { color: statusText }]}>
                  {sc.label}
                </Text>
              </View>
            </View>
          </View>

          {/* Key numbers */}
          <View style={styles.keyNumbers}>
            <View style={[styles.keyNumberItem, shadow.sm]}>
              <Text style={styles.keyNumberLabel}>Bid Amount</Text>
              <Text style={styles.keyNumberValue}>
                {formatPrice(bid.amount)}
              </Text>
            </View>
            {bid.timeline && (
              <View style={[styles.keyNumberItem, shadow.sm]}>
                <Text style={styles.keyNumberLabel}>Timeline</Text>
                <Text style={styles.keyNumberValue}>{bid.timeline} days</Text>
              </View>
            )}
          </View>

          {/* Bid details */}
          <Section title="Bid Information" styles={styles}>
            <View style={[styles.detailCard, shadow.sm]}>
              <DetailRow
                label="Submitted"
                value={
                  bid.submittedAt ? formatAbsolute(bid.submittedAt) : undefined
                }
                styles={styles}
                colors={colors}
              />
              <DetailRow
                label="Payment Terms"
                value={bid.paymentTerms}
                styles={styles}
                colors={colors}
              />
              <DetailRow
                label="Warranty"
                value={bid.warrantyInfo}
                styles={styles}
                colors={colors}
              />
            </View>
          </Section>

          {/* Cost breakdown */}
          {bid.costBreakdown &&
            Object.values(bid.costBreakdown).some(Boolean) && (
              <Section title="Cost Breakdown" styles={styles}>
                <View style={[styles.detailCard, shadow.sm]}>
                  {bid.costBreakdown.materials != null && (
                    <DetailRow
                      label="Materials"
                      value={formatPrice(bid.costBreakdown.materials)}
                      styles={styles}
                      colors={colors}
                    />
                  )}
                  {bid.costBreakdown.labor != null && (
                    <DetailRow
                      label="Labor"
                      value={formatPrice(bid.costBreakdown.labor)}
                      styles={styles}
                      colors={colors}
                    />
                  )}
                  {bid.costBreakdown.overhead != null && (
                    <DetailRow
                      label="Overhead"
                      value={formatPrice(bid.costBreakdown.overhead)}
                      styles={styles}
                      colors={colors}
                    />
                  )}
                  {bid.costBreakdown.profit != null && (
                    <DetailRow
                      label="Profit"
                      value={formatPrice(bid.costBreakdown.profit)}
                      styles={styles}
                      colors={colors}
                    />
                  )}
                </View>
              </Section>
            )}

          {/* Materials description */}
          {bid.materialsDescription ? (
            <Section title="Materials & Process" styles={styles}>
              <View style={[styles.textCard, shadow.sm]}>
                {bid.materialsDescription ? (
                  <>
                    <Text style={styles.textCardLabel}>Materials</Text>
                    <Text style={styles.textCardBody}>
                      {bid.materialsDescription}
                    </Text>
                  </>
                ) : null}
                {bid.processDescription ? (
                  <>
                    <Text style={[styles.textCardLabel, { marginTop: 10 }]}>
                      Process
                    </Text>
                    <Text style={styles.textCardBody}>
                      {bid.processDescription}
                    </Text>
                  </>
                ) : null}
              </View>
            </Section>
          ) : null}

          {/* Proposed milestones */}
          {bid.proposedMilestones?.length > 0 && (
            <Section title="Proposed Milestones" styles={styles}>
              {bid.proposedMilestones.map((m, i) => (
                <View key={i} style={[styles.milestoneRow, shadow.sm]}>
                  <View style={styles.milestoneNum}>
                    <Text style={styles.milestoneNumText}>{i + 1}</Text>
                  </View>
                  <View style={{ flex: 1 }}>
                    <Text style={styles.milestoneName}>{m.name}</Text>
                    {m.duration && (
                      <Text style={styles.milestoneDuration}>
                        {m.duration} days
                      </Text>
                    )}
                    {m.description && (
                      <Text style={styles.milestoneDesc}>{m.description}</Text>
                    )}
                  </View>
                </View>
              ))}
            </Section>
          )}
        </View>
      </ScrollView>

      {/* Fixed bottom bar — same pattern as group-buy and RFQ screens */}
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
            To accept or reject this bid, visit CraftIt on the web.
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
            To accept or reject this bid, visit CraftIt on the web.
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

    mfCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 16,
      flexDirection: "row",
      alignItems: "center",
      marginBottom: 16,
      gap: 14,
    },
    mfInfo: { flex: 1 },
    mfNameRow: { flexDirection: "row", alignItems: "center", marginBottom: 4 },
    mfName: {
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      color: colors.textPrimary,
    },
    ratingRow: {
      flexDirection: "row",
      alignItems: "center",
      gap: 2,
      marginBottom: 8,
    },
    ratingText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      marginLeft: 4,
    },
    statusBadge: {
      alignSelf: "flex-start",
      paddingHorizontal: 8,
      paddingVertical: 3,
      borderRadius: radius.full,
    },
    statusText: { fontFamily: fonts.bodyMed, fontSize: 11 },

    keyNumbers: { flexDirection: "row", gap: 12, marginBottom: 16 },
    keyNumberItem: {
      flex: 1,
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      alignItems: "center",
    },
    keyNumberLabel: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      marginBottom: 4,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    keyNumberValue: {
      fontFamily: fonts.display,
      fontSize: sizes.xl,
      color: colors.primary,
    },

    section: { marginBottom: 20 },
    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.lg,
      color: colors.textPrimary,
      marginBottom: 10,
    },

    detailCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    detailRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      paddingHorizontal: 14,
      paddingVertical: 12,
      borderBottomWidth: 1,
    },
    detailLabel: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    detailValue: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textPrimary,
      maxWidth: "55%",
      textAlign: "right",
    },

    textCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
    },
    textCardLabel: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      marginBottom: 4,
      textTransform: "uppercase",
      letterSpacing: 0.5,
    },
    textCardBody: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.6,
    },

    milestoneRow: {
      flexDirection: "row",
      backgroundColor: colors.surface,
      borderRadius: radius.sm,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 12,
      marginBottom: 8,
      gap: 12,
      alignItems: "flex-start",
    },
    milestoneNum: {
      width: 24,
      height: 24,
      borderRadius: 12,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
    },
    milestoneNumText: {
      fontFamily: fonts.bodyBold,
      fontSize: 12,
      color: "#fff",
    },
    milestoneName: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 2,
    },
    milestoneDuration: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      marginBottom: 2,
    },
    milestoneDesc: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textBody,
      lineHeight: sizes.sm * 1.5,
    },

    // Fixed bottom bar — identical to group-buy and RFQ screens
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
