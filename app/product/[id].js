import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  FlatList,
  Dimensions,
  Modal,
  Platform,
  Linking,
  Alert,
} from "react-native";
import { useLocalSearchParams, useRouter } from "expo-router";
import { Image } from "expo-image";
import { Ionicons } from "@expo/vector-icons";
import ImageViewer from "react-native-image-zoom-viewer";

import ScreenHeader from "../../components/common/ScreenHeader";
import LoadingOverlay from "../../components/common/LoadingOverlay";
import ErrorView from "../../components/common/ErrorView";
import ModelViewer from "../../components/model/ModelViewer";
import VerificationBadge from "../../components/manufacturer/VerificationBadge";
import PriceDisplay from "../../components/product/PriceDisplay";
import ProductCard from "../../components/product/ProductCard";
import Avatar from "../../components/ui/Avatar";
import { useWishlistStore } from "../../store/wishlistStore";
import { useWishlistToggle } from "../../hooks/useWishlist";
import {
  useProduct,
  useRelatedProducts,
  useProductQA,
} from "../../hooks/useProducts";
import { trackProductView } from "../../services/productService";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const { width } = Dimensions.get("window");
const TOGGLE_PHOTOS = "photos";
const TOGGLE_3D = "3d";

export default function ProductDetailScreen() {
  const { id } = useLocalSearchParams();
  const productId = Array.isArray(id) ? id[0] : id;
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [viewToggle, setViewToggle] = useState(TOGGLE_PHOTOS);
  const [imageIndex, setImageIndex] = useState(0);
  const [descExpanded, setDescExpanded] = useState(false);
  const isWishlisted = useWishlistStore((s) => s.has(productId, "product"));
  const { mutate: toggleWishlist } = useWishlistToggle();

  const { data: product, isLoading, isError, refetch } = useProduct(productId);
  const { data: related } = useRelatedProducts(productId);
  const { data: qa } = useProductQA(productId);

  const images = product?.images || (product?.imageUrl ? [product.imageUrl] : []);
  const hasImages = images.length > 0;
  const has3D = !!product?.model3dUrl;

  // Initialize toggle based on 3D availability
  React.useEffect(() => {
    if (product) {
      if (has3D && !hasImages) setViewToggle(TOGGLE_3D);
      else if (hasImages && !has3D) setViewToggle(TOGGLE_PHOTOS);
      else if (has3D && hasImages) setViewToggle(TOGGLE_3D);
    }
  }, [product, has3D, hasImages]);

  const [isZoomVisible, setIsZoomVisible] = useState(false);
  const [zoomIndex, setZoomIndex] = useState(0);

  // Fire-and-forget view tracking
  React.useEffect(() => {
    if (productId) trackProductView(productId);
  }, [productId]);

  if (isLoading) return <LoadingOverlay message="Loading product..." />;
  if (isError) return <ErrorView onRetry={refetch} />;
  if (!product) return null;

  const formattedZoomImages = images.map(img => ({ url: img }));

  const handleAR = async () => {
    if (!product?.model3dUrl) return;

    if (Platform.OS === 'android') {
      const modelUrl = product.model3dUrl;

      // Pre-flight checks: Scene Viewer requires a public HTTPS .glb/.gltf URL.
      const isHttps = modelUrl.startsWith('https://');
      const isSupportedFormat = /\.(glb|gltf)(\?|$)/i.test(modelUrl);

      if (!isHttps) {
        Alert.alert(
          'AR Not Available',
          'The 3D model must be hosted on a public HTTPS URL to be viewed in AR. Local or HTTP URLs are not supported by Google Scene Viewer.'
        );
        return;
      }

      if (!isSupportedFormat) {
        Alert.alert(
          'AR Not Available',
          'Google Scene Viewer only supports .glb or .gltf model files for AR.'
        );
        return;
      }

      // NOTE: canOpenURL() is unreliable for intent:// on Android 11+ due to
      // package visibility restrictions — it returns false even when ARCore IS
      // installed. We skip that check and call openURL() directly instead.
      const arCorePlayStoreUrl =
        'https://play.google.com/store/apps/details?id=com.google.ar.core';
      const intentUrl =
        `intent://arvr.google.com/scene-viewer/1.0` +
        `?file=${encodeURIComponent(modelUrl)}` +
        `&mode=ar_preferred` +
        `&title=${encodeURIComponent(product.name || '3D Model')}` +
        `#Intent;scheme=https;` +
        `action=android.intent.action.VIEW;` +
        `S.browser_fallback_url=${encodeURIComponent(arCorePlayStoreUrl)};` +
        `end;`;

      try {
        await Linking.openURL(intentUrl);
      } catch (e) {
        // Only reaches here if Android truly cannot resolve the intent at all.
        Alert.alert(
          'AR Not Available',
          'Could not launch AR viewer. Make sure "Google Play Services for AR" is installed and up to date.',
          [
            { text: 'Cancel', style: 'cancel' },
            {
              text: 'Open Play Store',
              onPress: () => Linking.openURL(arCorePlayStoreUrl),
            },
          ]
        );
      }
    } else {
      Alert.alert('AR Not Available', 'AR mode is only supported on Android devices.');
    }
  };

  return (
    <View style={styles.screen}>
      <ScreenHeader title="" showBack />
      <ScrollView
        showsVerticalScrollIndicator={false}
        contentContainerStyle={styles.scrollContent}
      >
        {/* Image gallery / 3D viewer */}
        <View style={styles.mediaContainer}>
          {has3D && hasImages && (
            <View style={styles.toggleRow}>
              <TouchableOpacity
                style={[
                  styles.toggleBtn,
                  viewToggle === TOGGLE_PHOTOS && styles.toggleBtnActive,
                ]}
                onPress={() => setViewToggle(TOGGLE_PHOTOS)}
              >
                <Ionicons
                  name="image-outline"
                  size={14}
                  color={
                    viewToggle === TOGGLE_PHOTOS ? "#fff" : colors.textSecondary
                  }
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.toggleText,
                    viewToggle === TOGGLE_PHOTOS && styles.toggleTextActive,
                  ]}
                >
                  Photos
                </Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[
                  styles.toggleBtn,
                  viewToggle === TOGGLE_3D && styles.toggleBtnActive,
                ]}
                onPress={() => setViewToggle(TOGGLE_3D)}
              >
                <Ionicons
                  name="cube-outline"
                  size={14}
                  color={
                    viewToggle === TOGGLE_3D ? "#fff" : colors.textSecondary
                  }
                  style={{ marginRight: 4 }}
                />
                <Text
                  style={[
                    styles.toggleText,
                    viewToggle === TOGGLE_3D && styles.toggleTextActive,
                  ]}
                >
                  3D Model
                </Text>
              </TouchableOpacity>
            </View>
          )}

          {viewToggle === TOGGLE_PHOTOS ? (
            <View>
              <FlatList
                data={images.length > 0 ? images : ["placeholder"]}
                horizontal
                pagingEnabled
                keyExtractor={(_, i) => String(i)}
                showsHorizontalScrollIndicator={false}
                onMomentumScrollEnd={(e) => {
                  const idx = Math.round(e.nativeEvent.contentOffset.x / width);
                  setImageIndex(idx);
                }}
                renderItem={({ item, index }) => (
                  <TouchableOpacity
                    activeOpacity={0.9}
                    onPress={() => {
                      if (item !== "placeholder") {
                        setZoomIndex(index);
                        setIsZoomVisible(true);
                      }
                    }}
                  >
                    <Image
                      source={{ uri: item !== "placeholder" ? item : undefined }}
                      style={styles.galleryImage}
                      contentFit="cover"
                    />
                  </TouchableOpacity>
                )}
              />
              {images.length > 1 && (
                <View style={styles.dotRow}>
                  {images.map((_, i) => (
                    <View
                      key={i}
                      style={[styles.dot, i === imageIndex && styles.dotActive]}
                    />
                  ))}
                </View>
              )}
            </View>
          ) : (
            <View style={styles.viewerWrapper}>
              <ModelViewer uri={product.model3dUrl} style={styles.modelViewer} />
              <TouchableOpacity
                style={styles.vrBtn}
                activeOpacity={0.8}
                onPress={handleAR}
              >
                <Ionicons name="scan-outline" size={20} color="#fff" />
                <Text style={styles.vrBtnText}>View in AR</Text>
              </TouchableOpacity>
            </View>
          )}
        </View>

        <View style={styles.content}>
          {/* Product title + price */}
          <Text style={styles.productName}>{product.name}</Text>
          <TouchableOpacity
            style={styles.inlineWishlistBtn}
            onPress={() =>
              toggleWishlist({ itemId: productId, itemType: "product" })
            }
            activeOpacity={0.8}
          >
            <Ionicons
              name={isWishlisted ? "heart" : "heart-outline"}
              size={16}
              color={isWishlisted ? colors.error.text : colors.textSecondary}
            />
            <Text style={styles.inlineWishlistText}>
              {isWishlisted ? "Added to wishlist" : "Add to wishlist"}
            </Text>
          </TouchableOpacity>
          <View style={styles.priceRow}>
            <PriceDisplay amount={product.pricePerUnit} perUnit size="lg" />
            {product.minimumOrderQuantity && (
              <View style={styles.moqChip}>
                <Text style={styles.moqText}>
                  MOQ: {product.minimumOrderQuantity}
                </Text>
              </View>
            )}
          </View>

          {/* Category chip */}
          {product.category && (
            <View style={[styles.categoryChip]}>
              <Text style={styles.categoryText}>{product.category}</Text>
            </View>
          )}

          {/* Manufacturer row */}
          {product.manufacturer && (
            <TouchableOpacity
              style={[styles.manufacturerRow, shadow.sm]}
              onPress={() =>
                router.push(`/manufacturer/${product.manufacturer._id}`)
              }
            >
              <Avatar
                uri={product.manufacturer.profileImage}
                name={product.manufacturer.businessName}
                size="md"
              />
              <View style={{ flex: 1, marginLeft: 10 }}>
                <Text style={styles.mfName}>
                  {product.manufacturer.businessName}
                </Text>
                <VerificationBadge
                  status={product.manufacturer.verificationStatus}
                  style={styles.mfBadge}
                />
              </View>
              <Ionicons
                name="chevron-forward"
                size={18}
                color={colors.textPlaceholder}
              />
            </TouchableOpacity>
          )}

          {/* Description */}
          <View style={styles.section}>
            <Text style={styles.sectionTitle}>Description</Text>
            <Text
              style={styles.description}
              numberOfLines={descExpanded ? undefined : 4}
            >
              {product.description || "No description available."}
            </Text>
            {(product.description?.length || 0) > 150 && (
              <TouchableOpacity onPress={() => setDescExpanded(!descExpanded)}>
                <Text style={styles.showMore}>
                  {descExpanded ? "Show less" : "Show more"}
                </Text>
              </TouchableOpacity>
            )}
          </View>

          {/* Q&A */}
          {qa?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Q & A</Text>
              {qa.map((q, i) => (
                <View key={i} style={styles.qaItem}>
                  <Text style={styles.question}>Q: {q.question}</Text>
                  {q.answer && <Text style={styles.answer}>A: {q.answer}</Text>}
                </View>
              ))}
            </View>
          )}

          {/* Related products */}
          {related?.length > 0 && (
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Related Products</Text>
              <FlatList
                data={related}
                horizontal
                keyExtractor={(item) => item._id}
                renderItem={({ item }) => (
                  <View style={{ width: 160 }}>
                    <ProductCard product={item} />
                  </View>
                )}
                showsHorizontalScrollIndicator={false}
              />
            </View>
          )}
        </View>
      </ScrollView>

      <View style={[styles.readOnlyBar, shadow.lg]}>
        <Text style={styles.readOnlyText}>
          To place an order, please visit the CraftIt website. You can continue
          browsing products and tracking existing orders in the mobile app.
        </Text>
      </View>

      <Modal visible={isZoomVisible} transparent={true} animationType="fade">
        <ImageViewer
          imageUrls={formattedZoomImages}
          index={zoomIndex}
          onSwipeDown={() => setIsZoomVisible(false)}
          enableSwipeDown={true}
          renderHeader={() => (
            <TouchableOpacity
              style={styles.closeZoomBtn}
              onPress={() => setIsZoomVisible(false)}
            >
              <Ionicons name="close" size={28} color="#fff" />
            </TouchableOpacity>
          )}
        />
      </Modal>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    scrollContent: { paddingBottom: 100 },
    mediaContainer: { backgroundColor: colors.surface },
    toggleRow: {
      flexDirection: "row",
      alignSelf: "center",
      backgroundColor: colors.backgroundAlt,
      borderRadius: radius.full,
      padding: 3,
      margin: 12,
      gap: 4,
    },
    toggleBtn: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 14,
      paddingVertical: 7,
      borderRadius: radius.full,
    },
    toggleBtnActive: { backgroundColor: colors.primary },
    toggleText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textSecondary,
    },
    toggleTextActive: { color: "#ffffff" },
    galleryImage: { width, height: 300 },
    dotRow: {
      flexDirection: "row",
      justifyContent: "center",
      gap: 6,
      paddingVertical: 10,
    },
    dot: {
      width: 6,
      height: 6,
      borderRadius: 3,
      backgroundColor: colors.border,
    },
    dotActive: { backgroundColor: colors.primary, width: 18 },
    content: { padding: 16 },
    productName: {
      fontFamily: fonts.display,
      fontSize: sizes["3xl"],
      color: colors.textPrimary,
      marginBottom: 12,
      lineHeight: sizes["3xl"] * 1.2,
    },
    inlineWishlistBtn: {
      alignSelf: "flex-start",
      flexDirection: "row",
      alignItems: "center",
      gap: 6,
      backgroundColor: colors.backgroundAlt,
      borderWidth: 1,
      borderColor: colors.border,
      borderRadius: radius.full,
      paddingHorizontal: 12,
      paddingVertical: 6,
      marginBottom: 12,
    },
    inlineWishlistText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textBody,
    },
    priceRow: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "space-between",
      marginBottom: 12,
    },
    moqChip: {
      backgroundColor: colors.backgroundAlt,
      paddingHorizontal: 10,
      paddingVertical: 4,
      borderRadius: radius.full,
    },
    moqText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
    categoryChip: {
      backgroundColor: colors.primary + "15",
      alignSelf: "flex-start",
      paddingHorizontal: 12,
      paddingVertical: 5,
      borderRadius: radius.full,
      marginBottom: 16,
    },
    categoryText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.xs,
      color: colors.primary,
    },
    manufacturerRow: {
      flexDirection: "row",
      alignItems: "center",
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      padding: 12,
      marginBottom: 20,
      borderWidth: 1,
      borderColor: colors.border,
    },
    mfName: {
      fontFamily: fonts.heading,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 4,
    },
    mfBadge: {
      alignSelf: "flex-start",
    },
    section: { marginBottom: 24 },
    sectionTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.xl,
      color: colors.textPrimary,
      marginBottom: 12,
    },
    description: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.7,
    },
    showMore: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.primary,
      marginTop: 6,
    },
    qaItem: {
      backgroundColor: colors.backgroundAlt,
      borderRadius: radius.sm,
      padding: 12,
      marginBottom: 8,
    },
    question: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.base,
      color: colors.textPrimary,
      marginBottom: 4,
    },
    answer: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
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
    viewerWrapper: {
      position: "relative",
    },
    modelViewer: {
      margin: 16,
    },
    closeZoomBtn: {
      position: "absolute",
      top: 50,
      right: 20,
      zIndex: 9999,
      padding: 10,
    },
    vrBtn: {
      flexDirection: "row",
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.primary,
      marginHorizontal: 16,
      marginBottom: 16,
      paddingVertical: 12,
      borderRadius: radius.full,
      gap: 8,
    },
    vrBtnText: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.base,
      color: "#fff",
    },
  });
