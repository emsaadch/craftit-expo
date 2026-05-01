import React, { useMemo } from "react";
import {
  View,
  TextInput,
  Text,
  TouchableOpacity,
  StyleSheet,
} from "react-native";
import { Ionicons } from "@expo/vector-icons";
import { fonts, sizes, input as inputTokens } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

/**
 * Text input with label, error message, prefix icon, and password show/hide support.
 *
 * @param {string} label
 * @param {string} error
 * @param {string} iconName - Ionicons icon name (optional prefix)
 * @param {boolean} secureTextEntry
 * @param {boolean} dark - Use dark theme (auth screens)
 * @param {object} style - Container style override
 */
export default function Input({
  label,
  error,
  iconName,
  secureTextEntry,
  dark = false,
  style,
  ...rest
}) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [showPassword, setShowPassword] = React.useState(false);
  const [focused, setFocused] = React.useState(false);

  const isDark = dark;

  return (
    <View style={[styles.container, style]}>
      {label ? (
        <Text style={[styles.label, isDark && styles.labelDark]}>{label}</Text>
      ) : null}

      <View
        style={[
          styles.inputWrapper,
          isDark ? styles.inputWrapperDark : styles.inputWrapperLight,
          focused && (isDark ? styles.focusedDark : styles.focusedLight),
          error && styles.errorBorder,
        ]}
      >
        {iconName ? (
          <Ionicons
            name={iconName}
            size={18}
            color={isDark ? colors.darkTextMuted : colors.textPlaceholder}
            style={styles.icon}
          />
        ) : null}

        <TextInput
          style={[
            styles.input,
            isDark ? styles.inputDark : styles.inputLight,
            iconName && styles.inputWithIcon,
          ]}
          placeholderTextColor={
            isDark ? colors.darkPlaceholder : colors.textPlaceholder
          }
          secureTextEntry={secureTextEntry && !showPassword}
          onFocus={() => setFocused(true)}
          onBlur={() => setFocused(false)}
          autoCapitalize="none"
          {...rest}
        />

        {secureTextEntry ? (
          <TouchableOpacity
            onPress={() => setShowPassword((v) => !v)}
            style={styles.eyeButton}
            hitSlop={{ top: 10, bottom: 10, left: 10, right: 10 }}
          >
            <Ionicons
              name={showPassword ? "eye-off-outline" : "eye-outline"}
              size={18}
              color={isDark ? colors.darkTextMuted : colors.textPlaceholder}
            />
          </TouchableOpacity>
        ) : null}
      </View>

      {error ? <Text style={styles.errorText}>{error}</Text> : null}
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    container: {
      width: "100%",
      alignSelf: "stretch",
      marginBottom: 16,
    },
    label: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.textBody,
      marginBottom: 6,
    },
    labelDark: {
      color: colors.darkTextBody,
    },
    inputWrapper: {
      width: "100%",
      minHeight: inputTokens.height,
      borderRadius: inputTokens.borderRadius,
      borderWidth: inputTokens.borderWidth,
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: inputTokens.paddingH,
      overflow: "hidden",
    },
    inputWrapperLight: {
      backgroundColor: colors.inputBg,
      borderColor: colors.inputBorder,
    },
    inputWrapperDark: {
      backgroundColor: colors.darkInputBg,
      borderColor: colors.darkInputBorder,
    },
    focusedLight: {
      borderColor: colors.inputFocusBorder,
    },
    focusedDark: {
      borderColor: colors.primary,
    },
    errorBorder: {
      borderColor: colors.error.text,
    },
    icon: {
      marginRight: 8,
    },
    input: {
      flex: 1,
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      height: "100%",
    },
    inputLight: {
      color: colors.inputText,
    },
    inputDark: {
      color: colors.darkInputText,
    },
    inputWithIcon: {},
    eyeButton: {
      padding: 4,
      marginLeft: 4,
    },
    errorText: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.error.text,
      marginTop: 4,
    },
  });
