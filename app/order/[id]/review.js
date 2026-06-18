import React, { useMemo, useState, useEffect } from "react";
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TextInput,
  TouchableOpacity,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import ScreenHeader from "../../../components/common/ScreenHeader";
import { PrimaryButton, GhostButton } from "../../../components/ui/Button";
import LoadingOverlay from "../../../components/common/LoadingOverlay";
import { useOrder, useSubmitReview } from "../../../hooks/useOrders";
import { showToast } from "../../../components/ui/Toast";
import { fonts, sizes, radius, shadow } from "../../../constants/theme";
import { useTheme } from "../../../hooks/useTheme";

export default function ReviewScreen() {
  const { id: orderId } = useLocalSearchParams();
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [rating, setRating] = useState(0);
  const [comment, setComment] = useState("");

  const { data: order, isLoading } = useOrder(orderId);
  const { mutate: submitReview, isPending } = useSubmitReview();

  // Redirect back if review already exists
  useEffect(() => {
    if (order?.review) {
      showToast("You have already reviewed this order.", "warning");
      router.back();
    }
  }, [order, router]);

  if (isLoading) return <LoadingOverlay />;

  const handleSubmit = () => {
    if (rating === 0) {
      showToast("Please select a star rating.", "warning");
      return;
    }
    submitReview(
      { orderId, rating, comment },
      {
        onSuccess: () => {
          showToast("Review submitted! Thank you.", "success");
          router.back();
        },
        onError: () => showToast("Failed to submit review.", "error"),
      },
    );
  };

  const imageUri = order?.product?.images?.[0] || order?.product?.imageUrl || order?.product?.model3D?.thumbnailUrl;

  return (
    <View style={styles.screen}>
      <ScreenHeader title="Leave a Review" showBack />
      <ScrollView
        contentContainerStyle={styles.content}
        showsVerticalScrollIndicator={false}
      >
        {/* Product + manufacturer summary */}
        <View style={[styles.summaryCard, shadow.sm]}>
          <Image
            source={imageUri ? { uri: imageUri } : null}
            style={styles.thumb}
            contentFit="cover"
          />
          <View>
            <Text style={styles.productName} numberOfLines={2}>
              {order?.product?.name}
            </Text>
            <Text style={styles.mfName}>
              {order?.manufacturer?.businessName}
            </Text>
          </View>
        </View>

        {/* Star selector */}
        <Text style={styles.label}>Your Rating</Text>
        <View style={styles.starsRow}>
          {[1, 2, 3, 4, 5].map((star) => (
            <TouchableOpacity key={star} onPress={() => setRating(star)}>
              <Ionicons
                name={star <= rating ? "star" : "star-outline"}
                size={42}
                color={star <= rating ? colors.accent : colors.border}
              />
            </TouchableOpacity>
          ))}
        </View>

        {/* Comment */}
        <Text style={styles.label}>Comments (optional)</Text>
        <TextInput
          style={styles.commentInput}
          multiline
          numberOfLines={5}
          placeholder="Share your experience with this manufacturer..."
          placeholderTextColor={colors.textPlaceholder}
          value={comment}
          onChangeText={setComment}
          textAlignVertical="top"
        />

        <PrimaryButton
          title="Submit Review"
          onPress={handleSubmit}
          loading={isPending}
          style={{ marginTop: 8 }}
        />
        <GhostButton
          title="Skip"
          onPress={() => router.back()}
          style={{ marginTop: 8 }}
        />
      </ScrollView>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    content: { padding: 16, paddingBottom: 40 },
    summaryCard: {
      flexDirection: "row",
      gap: 12,
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 12,
      borderWidth: 1,
      borderColor: colors.border,
      marginBottom: 24,
    },
    thumb: {
      width: 60,
      height: 60,
      borderRadius: radius.sm,
      backgroundColor: colors.backgroundAlt,
    },
    productName: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
      maxWidth: 220,
      marginBottom: 4,
    },
    mfName: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    label: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 12,
    },
    starsRow: { flexDirection: "row", gap: 8, marginBottom: 24 },
    commentInput: {
      backgroundColor: colors.surface,
      borderRadius: radius.input,
      borderWidth: 1,
      borderColor: colors.border,
      padding: 14,
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textPrimary,
      height: 130,
      marginBottom: 24,
    },
  });
