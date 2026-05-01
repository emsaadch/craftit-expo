import React, { useMemo } from "react";
import { View, Text, StyleSheet } from "react-native";
import { Image } from "expo-image";
import { fonts, avatar as avatarTokens } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Circular avatar with image or initials fallback.
 * @param {string} uri - Image URI
 * @param {string} name - Used to generate initials if no image
 * @param {'sm'|'md'|'lg'|'xl'} size
 * @param {object} style
 */
export default function Avatar({ uri, name, size = "md", style }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const dimension = avatarTokens[size] || avatarTokens.md;
  const initials = name
    ? name
        .split(" ")
        .map((w) => w[0])
        .slice(0, 2)
        .join("")
        .toUpperCase()
    : "?";

  return (
    <View
      style={[
        styles.container,
        {
          width: dimension,
          height: dimension,
          borderRadius: dimension / 2,
        },
        style,
      ]}
    >
      {uri ? (
        <Image
          source={{ uri }}
          style={[
            styles.image,
            {
              width: dimension,
              height: dimension,
              borderRadius: dimension / 2,
            },
          ]}
          contentFit="cover"
          transition={200}
        />
      ) : (
        <Text style={[styles.initials, { fontSize: dimension * 0.36 }]}>
          {initials}
        </Text>
      )}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      backgroundColor: colors.primary + "20",
      alignItems: "center",
      justifyContent: "center",
      overflow: "hidden",
    },
    image: {
      position: "absolute",
    },
    initials: {
      fontFamily: fonts.heading,
      color: colors.primary,
    },
  });
