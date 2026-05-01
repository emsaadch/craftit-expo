import React, { useEffect, useMemo, useRef } from "react";
import { View, StyleSheet, Animated } from "react-native";
import { radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Shimmer skeleton loader for content placeholders.
 * Uses Animated opacity pulse between 0.4 and 1.0.
 *
 * @param {number} width
 * @param {number} height
 * @param {number} borderRadius
 * @param {object} style
 */
export default function Skeleton({ width, height, borderRadius, style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const opacity = useRef(new Animated.Value(0.4)).current;

  useEffect(() => {
    const anim = Animated.loop(
      Animated.sequence([
        Animated.timing(opacity, {
          toValue: 1,
          duration: 800,
          useNativeDriver: true,
        }),
        Animated.timing(opacity, {
          toValue: 0.4,
          duration: 800,
          useNativeDriver: true,
        }),
      ]),
    );
    anim.start();
    return () => anim.stop();
  }, [opacity]);

  return (
    <Animated.View
      style={[
        styles.skeleton,
        {
          width: width || "100%",
          height: height || 16,
          borderRadius: borderRadius ?? radius.sm,
          opacity,
        },
        style,
      ]}
    />
  );
}

/**
 * ProductCard skeleton for FlashList placeholders.
 */
export function ProductCardSkeleton() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <View style={styles.cardSkeleton}>
      <Skeleton height={160} borderRadius={12} style={{ marginBottom: 10 }} />
      <Skeleton height={14} width="80%" style={{ marginBottom: 6 }} />
      <Skeleton height={12} width="50%" style={{ marginBottom: 6 }} />
      <Skeleton height={16} width="60%" />
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    skeleton: {
      backgroundColor: colors.border,
    },
    cardSkeleton: {
      padding: 8,
      flex: 1,
    },
  });
