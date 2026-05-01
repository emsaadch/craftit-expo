import React, { useMemo } from "react";
import { View, StyleSheet } from "react-native";
import { useTheme } from "../../hooks/useTheme";

export default function Divider({ style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return <View style={[styles.divider, style]} />;
}

const createStyles = (colors) =>
  StyleSheet.create({
    divider: {
      height: 1,
      backgroundColor: colors.border,
      marginVertical: 8,
    },
  });
