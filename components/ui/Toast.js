import React, { useEffect, useMemo, useRef } from "react";
import { Text, StyleSheet, Animated } from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

// Global toast controller
let showToastFn = null;

export function setToastRef(fn) {
  showToastFn = fn;
}

/**
 * Show a toast message programmatically.
 * @param {string} message
 * @param {'default'|'success'|'error'|'warning'} type
 * @param {number} duration - ms
 */
export function showToast(message, type = "default", duration = 3000) {
  if (showToastFn) {
    showToastFn(message, type, duration);
  }
}

/**
 * Toast host component — mount once in the root layout.
 * Register the show function so showToast() can call it.
 */
export default function ToastHost() {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const typeConfig = useMemo(
    () => ({
      default: {
        bg: colors.textPrimary,
        icon: "information-circle-outline",
        iconColor: "#fff",
      },
      success: {
        bg: colors.success.text,
        icon: "checkmark-circle-outline",
        iconColor: "#fff",
      },
      error: {
        bg: colors.error.text,
        icon: "alert-circle-outline",
        iconColor: "#fff",
      },
      warning: {
        bg: colors.warning.text,
        icon: "warning-outline",
        iconColor: "#fff",
      },
    }),
    [colors],
  );

  const [message, setMessage] = React.useState("");
  const [type, setType] = React.useState("default");
  const [visible, setVisible] = React.useState(false);
  const translateY = useRef(new Animated.Value(100)).current;
  const timerRef = useRef(null);

  useEffect(() => {
    setToastRef((msg, t, duration) => {
      setMessage(msg);
      setType(t);
      setVisible(true);
      clearTimeout(timerRef.current);

      Animated.spring(translateY, {
        toValue: 0,
        useNativeDriver: true,
        damping: 15,
        stiffness: 200,
      }).start();

      timerRef.current = setTimeout(() => {
        Animated.timing(translateY, {
          toValue: 100,
          duration: 250,
          useNativeDriver: true,
        }).start(() => setVisible(false));
      }, duration);
    });

    return () => {
      setToastRef(null);
      clearTimeout(timerRef.current);
    };
  }, [translateY]);

  if (!visible) return null;

  const config = typeConfig[type] || typeConfig.default;

  return (
    <Animated.View
      style={[
        styles.toast,
        { backgroundColor: config.bg, transform: [{ translateY }] },
      ]}
    >
      <Ionicons
        name={config.icon}
        size={18}
        color={config.iconColor}
        style={{ marginRight: 8 }}
      />
      <Text style={styles.text} numberOfLines={2}>
        {message}
      </Text>
    </Animated.View>
  );
}

const createStyles = (_colors) =>
  StyleSheet.create({
    toast: {
      position: "absolute",
      bottom: 90,
      left: 16,
      right: 16,
      borderRadius: radius.card,
      paddingHorizontal: 16,
      paddingVertical: 12,
      flexDirection: "row",
      alignItems: "center",
      zIndex: 9999,
      elevation: 10,
    },
    text: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: "#ffffff",
      flex: 1,
    },
  });
