import React, { useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  RefreshControl,
  Linking,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";

import ScreenHeader from "../../components/common/ScreenHeader";
import LoadingOverlay from "../../components/common/LoadingOverlay";
import ErrorView from "../../components/common/ErrorView";
import OrderStatusBadge from "../../components/order/OrderStatusBadge";
import MilestoneTimeline from "../../components/order/MilestoneTimeline";
import TrackingCard from "../../components/order/TrackingCard";
import Avatar from "../../components/ui/Avatar";
import { PrimaryButton } from "../../components/ui/Button";
import { showToast } from "../../components/ui/Toast";
import { useOrder } from "../../hooks/useOrders";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { STATUS_PIPELINE, ORDER_STATUS } from "../../constants/orderStatus";
import { formatPrice as fp } from "../../utils/formatPrice";

export default function OrderDetailScreen() {
  const { id } = useLocalSearchParams();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  const { data: order, isLoading, isError, refetch } = useOrder(id);

  if (isLoading) return <LoadingOverlay message="Loading order..." />;
  if (isError) return <ErrorView onRetry={refetch} />;
  if (!order) return null;

  const currentStepIndex = STATUS_PIPELINE.indexOf(order.status);
  const imageUri = order.product?.images?.[0] || order.product?.imageUrl || order.product?.model3D?.thumbnailUrl;
  const isShipped = ["shipped", "completed"].includes(order.status);

  // The human-readable order number (ORD-xxxxx), falling back to the id slice
  const displayOrderNumber =
    order.orderNumber || `${(order._id || id)?.slice(0, 8).toUpperCase()}`;

  const openWebsiteForReview = async () => {
    const webBaseUrl = (process.env.EXPO_PUBLIC_API_URL || "").replace(
      /\/api\/?$/,
      "",
    );
    if (!webBaseUrl) {
      showToast("Website URL is not configured.", "error");
      return;
    }
    try {
      await Linking.openURL(webBaseUrl);
    } catch {
      showToast("Unable to open website URL.", "error");
    }
  };

  const handleViewProduct = () => {
    const productId = order.product?._id || order.product?.id;
    if (!productId) return;
    router.push(`/product/${productId}`);
  };

  const hasViewableProduct =
    order.orderType === "product" ||
    order.orderType === "group_buy" ||
    (!order.orderType && !!(order.product?._id || order.product?.id));

  return (
    <View style={styles.screen}>
      <ScreenHeader title={`Order #${displayOrderNumber}`} showBack />

      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={{ paddingBottom: 40 }}
        refreshControl={
          <RefreshControl refreshing={false} onRefresh={refetch} />
        }
      >
        {/* Status badge */}
        <View style={styles.statusSection}>
          <OrderStatusBadge status={order.status} />
        </View>

        {/* Order timeline stepper */}
        {!["cancelled", "disputed"].includes(order.status) && (
          <ScrollView
            horizontal
            showsHorizontalScrollIndicator={false}
            style={styles.timelineScroll}
          >
            <View style={styles.timeline}>
              {STATUS_PIPELINE.map((step, i) => {
                const stepConfig = ORDER_STATUS[step];
                const isDone = i <= currentStepIndex;
                const isCurrent = i === currentStepIndex;
                return (
                  <View key={step} style={styles.timelineStep}>
                    <View
                      style={[
                        styles.stepCircle,
                        isDone
                          ? { backgroundColor: stepConfig.color }
                          : styles.stepCircleInactive,
                      ]}
                    >
                      {isDone && i < currentStepIndex && (
                        <Ionicons name="checkmark" size={14} color="#fff" />
                      )}
                      {isCurrent && (
                        <View
                          style={[styles.stepDot, { backgroundColor: "#fff" }]}
                        />
                      )}
                    </View>
                    {i < STATUS_PIPELINE.length - 1 && (
                      <View
                        style={[
                          styles.stepLine,
                          i < currentStepIndex && {
                            backgroundColor: stepConfig.color,
                          },
                        ]}
                      />
                    )}
                    <Text
                      style={[
                        styles.stepLabel,
                        isCurrent && { color: stepConfig.color },
                      ]}
                      numberOfLines={2}
                    >
                      {stepConfig?.label}
                    </Text>
                  </View>
                );
              })}
            </View>
          </ScrollView>
        )}

        <View style={styles.content}>
          {/* Product summary — tappable if product page exists */}
          <TouchableOpacity
            style={[styles.card, shadow.sm]}
            onPress={hasViewableProduct ? handleViewProduct : undefined}
            activeOpacity={hasViewableProduct ? 0.7 : 1}
            disabled={!hasViewableProduct}
          >
            <View style={styles.productRow}>
              <Image
                source={imageUri ? { uri: imageUri } : null}
                style={styles.productThumb}
                contentFit="cover"
              />
              <View style={{ flex: 1 }}>
                <Text style={styles.productName} numberOfLines={2}>
                  {order.product?.name}
                </Text>
                <Text style={styles.productQty}>Qty: {order.quantity}</Text>
                <Text style={styles.productPrice}>{fp(order.totalAmount)}</Text>
              </View>
              {hasViewableProduct && (
                <Ionicons
                  name="chevron-forward"
                  size={18}
                  color={colors.textSecondary}
                  style={{ alignSelf: "center", marginLeft: 4 }}
                />
              )}
            </View>
            {hasViewableProduct && (
              <Text style={styles.viewProductLink}>View Product →</Text>
            )}
          </TouchableOpacity>

          {/* Manufacturer card */}
          {order.manufacturer && (
            <View style={[styles.card, shadow.sm]}>
              <Text style={styles.cardTitle}>Manufacturer</Text>
              <View style={styles.mfRow}>
                <Avatar
                  uri={order.manufacturer.profileImage}
                  name={order.manufacturer.businessName}
                  size="md"
                />
                <Text style={[styles.mfName, { flex: 1, marginLeft: 10 }]}>
                  {order.manufacturer.businessName}
                </Text>
                <TouchableOpacity
                  style={styles.chatBtn}
                  onPress={() => router.push(`/order/${id}/chat`)}
                >
                  <Ionicons
                    name="chatbubble-ellipses-outline"
                    size={16}
                    color={colors.primary}
                  />
                  <Text style={styles.chatBtnText}>Chat</Text>
                </TouchableOpacity>
              </View>
            </View>
          )}

          {/* Shipping address */}
          {order.shippingAddress && (
            <View style={[styles.card, shadow.sm]}>
              <Text style={styles.cardTitle}>Shipping Address</Text>
              <Text style={styles.bodyText}>{order.shippingAddress}</Text>
            </View>
          )}

          {/* Notes */}
          {order.notes && (
            <View style={[styles.card, shadow.sm]}>
              <Text style={styles.cardTitle}>Order Notes</Text>
              <Text style={styles.bodyText}>{order.notes}</Text>
            </View>
          )}

          {/* Milestones */}
          {order.milestones?.length > 0 && (
            <View style={[styles.card, shadow.sm]}>
              <Text style={styles.cardTitle}>Milestones</Text>
              <MilestoneTimeline milestones={order.milestones} />
            </View>
          )}

          {/* Tracking */}
          {isShipped && order.trackingNumber && (
            <TrackingCard
              carrier={order.carrier}
              trackingNumber={order.trackingNumber}
            />
          )}

          {!order.review && order.status === "completed" && (
            <PrimaryButton
              title="Leave Review on Website"
              onPress={openWebsiteForReview}
              style={{ marginTop: 16 }}
            />
          )}
          {!order.review && order.status === "completed" && (
            <Text style={[styles.bodyText, { marginTop: 8 }]}>
              Please visit the CraftIt website to submit your review.
            </Text>
          )}
          {order.review && (
            <View style={[styles.card, shadow.sm, { marginTop: 16 }]}>
              <Text style={styles.cardTitle}>Your Review</Text>
              <View style={styles.starsRow}>
                {[...Array(5)].map((_, i) => (
                  <Ionicons
                    key={i}
                    name={i < order.review.rating ? "star" : "star-outline"}
                    size={18}
                    color={colors.accent}
                  />
                ))}
              </View>
              {order.review.comment && (
                <Text style={styles.bodyText}>{order.review.comment}</Text>
              )}
            </View>
          )}
        </View>
      </ScrollView>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    statusSection: { alignItems: "flex-start", padding: 16 },
    timelineScroll: { marginBottom: 4 },
    timeline: {
      flexDirection: "row",
      alignItems: "flex-start",
      paddingHorizontal: 16,
      paddingBottom: 16,
    },
    timelineStep: { alignItems: "center", width: 80 },
    stepCircle: {
      width: 28,
      height: 28,
      borderRadius: 14,
      alignItems: "center",
      justifyContent: "center",
      marginBottom: 4,
    },
    stepCircleInactive: { backgroundColor: colors.border },
    stepDot: { width: 8, height: 8, borderRadius: 4 },
    stepLine: {
      position: "absolute",
      top: 14,
      left: "50%",
      width: 80,
      height: 2,
      backgroundColor: colors.border,
    },
    stepLabel: {
      fontFamily: fonts.body,
      fontSize: 10,
      color: colors.textSecondary,
      textAlign: "center",
      lineHeight: 14,
    },
    content: { paddingHorizontal: 16 },
    card: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 14,
      marginBottom: 12,
      borderWidth: 1,
      borderColor: colors.border,
    },
    cardTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 10,
    },
    productRow: { flexDirection: "row", gap: 12, alignItems: "center" },
    productThumb: {
      width: 64,
      height: 64,
      borderRadius: radius.sm,
      backgroundColor: colors.backgroundAlt,
    },
    productName: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 4,
    },
    productQty: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
      marginBottom: 4,
    },
    productPrice: {
      fontFamily: fonts.display,
      fontSize: sizes.lg,
      color: colors.primary,
    },
    viewProductLink: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.primary,
      marginTop: 10,
      textAlign: "right",
    },
    mfRow: { flexDirection: "row", alignItems: "center" },
    mfName: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
    },
    chatBtn: {
      flexDirection: "row",
      alignItems: "center",
      gap: 4,
      backgroundColor: colors.primary + "12",
      paddingHorizontal: 12,
      paddingVertical: 6,
      borderRadius: radius.full,
    },
    chatBtnText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.primary,
    },
    bodyText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.6,
    },
    starsRow: { flexDirection: "row", gap: 2, marginBottom: 8 },
  });
