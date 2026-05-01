import React, { useMemo, useState } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import Input from "../../components/ui/Input";
import { PrimaryButton } from "../../components/ui/Button";
import { showToast } from "../../components/ui/Toast";
import { forgotPassword } from "../../services/authService";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
});

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [loading, setLoading] = useState(false);

  const goBack = () => {
    if (router.canGoBack?.()) {
      router.back();
      return;
    }
    router.push("/(auth)/login");
  };

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "" },
  });

  const onSubmit = async ({ email }) => {
    setLoading(true);
    try {
      await forgotPassword(email);
      showToast(
        "Password reset email sent. Please check your inbox.",
        "success",
      );
      router.back();
    } catch (error) {
      const message =
        error.response?.data?.error || "Failed to send reset email.";
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.screen}>
      <KeyboardAvoidingView
        behavior={Platform.OS === "ios" ? "padding" : undefined}
        enabled={Platform.OS === "ios"}
        style={styles.flex}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          keyboardShouldPersistTaps="handled"
          keyboardDismissMode="on-drag"
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.topNavRow}>
            <TouchableOpacity style={styles.backBtn} onPress={goBack}>
              <Ionicons
                name="arrow-back"
                size={20}
                color={colors.darkTextHeading}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.card}>
            <Text style={styles.heading}>Reset password</Text>
            <Text style={styles.subheading}>
              Enter your account email and we will send you a password reset
              link.
            </Text>

            <Controller
              control={control}
              name="email"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Email Address"
                  placeholder="you@example.com"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.email?.message}
                  iconName="mail-outline"
                  keyboardType="email-address"
                  autoComplete="email"
                  dark
                />
              )}
            />

            <PrimaryButton
              title="Send Reset Link"
              onPress={handleSubmit(onSubmit)}
              loading={loading}
              style={{ marginTop: 8 }}
            />
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: {
      flex: 1,
      backgroundColor: colors.darkBg,
    },
    flex: {
      flex: 1,
    },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 28,
      paddingBottom: 40,
      justifyContent: "flex-start",
    },
    topNavRow: {
      marginBottom: 24,
    },
    backBtn: {
      width: 36,
      height: 36,
      borderRadius: 18,
      alignItems: "center",
      justifyContent: "center",
      backgroundColor: colors.darkSurface,
      borderWidth: 1,
      borderColor: colors.darkBorder,
    },
    card: {
      backgroundColor: colors.darkSurface,
      borderRadius: radius.modal,
      borderWidth: 1,
      borderColor: colors.darkBorder,
      padding: 24,
    },
    heading: {
      fontFamily: fonts.display,
      fontSize: sizes["2xl"],
      color: colors.darkTextHeading,
      marginBottom: 8,
    },
    subheading: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.darkTextMuted,
      marginBottom: 20,
      lineHeight: 20,
    },
  });
