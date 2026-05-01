import React, { useMemo } from "react";
import { Text, StyleSheet } from "react-native";
import { fonts, sizes } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";
import { formatPrice } from "../../utils/formatPrice";

/**
 * Price display component.
 * @param {number} amount
 * @param {boolean} perUnit - Show "/ unit" suffix
 * @param {'sm'|'md'|'lg'} size
 * @param {boolean} dark - Use light text for dark backgrounds
 */
export default function PriceDisplay({
  amount,
  perUnit = false,
  size = "md",
  dark = false,
  style,
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const sizeMap = { sm: sizes.sm, md: sizes.lg, lg: sizes["2xl"] };
  const fontSize = sizeMap[size] || sizes.lg;

  return (
    <Text
      style={[
        styles.price,
        { fontSize, color: dark ? "#ffffff" : colors.textPrimary },
        style,
      ]}
    >
      {formatPrice(amount)}
      {perUnit && (
        <Text style={[styles.unit, dark && { color: "rgba(255,255,255,0.7)" }]}>
          {" "}
          / unit
        </Text>
      )}
    </Text>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    price: {
      fontFamily: fonts.display,
      color: colors.textPrimary,
    },
    unit: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
    },
  });
