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
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import Input from "../../components/ui/Input";
import { PrimaryButton } from "../../components/ui/Button";
import { showToast } from "../../components/ui/Toast";
import { login as loginApi } from "../../services/authService";
import { useAuthStore } from "../../store/authStore";
import { registerPushToken } from "../../utils/notifications";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
});

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const {
    control,
    handleSubmit,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "" },
  });

  const getApiMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "";

  const onSubmit = async ({ email, password }) => {
    if (loading) return;

    setLoading(true);
    setServerError("");
    try {
      const { accessToken, refreshToken, user } = await loginApi(
        email.trim(),
        password,
      );

      // Persist tokens + update Zustand
      await login(user, accessToken, refreshToken);

      // Register push token (non-blocking)
      registerPushToken(user._id);

      // Navigate to main app
      router.replace("/(tabs)");
    } catch (error) {
      const status = error.response?.status;
      const backendMessage = getApiMessage(error);

      if (status === 401) {
        setServerError(backendMessage || "Invalid email or password.");
      } else if (status === 403) {
        setServerError(backendMessage || "This app is for customers only.");
      } else if (!error.response) {
        showToast(
          backendMessage || "Unable to connect. Check your connection.",
          "error",
        );
      } else {
        setServerError(
          backendMessage || "Something went wrong. Please try again.",
        );
      }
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
          {/* Logo wordmark */}
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>CraftIt</Text>
            <Text style={styles.tagline}>B2B Custom Manufacturing</Text>
          </View>

          {/* Glassmorphism card */}
          <View style={styles.card}>
            <Text style={styles.heading}>Welcome back</Text>
            <Text style={styles.subheading}>Sign in to your account</Text>

            {/* Server error */}
            {serverError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{serverError}</Text>
              </View>
            ) : null}

            {/* Email */}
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

            {/* Password */}
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Password"
                  placeholder="Enter your password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.password?.message}
                  iconName="lock-closed-outline"
                  secureTextEntry
                  dark
                />
              )}
            />

            {/* Forgot password */}
            <TouchableOpacity
              style={styles.forgotBtn}
              onPress={() => router.push("/(auth)/forgot-password")}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>

            {/* Login button */}
            <PrimaryButton
              title="Sign In"
              onPress={handleSubmit(onSubmit)}
              loading={loading}
              style={{ marginTop: 8 }}
            />
          </View>

          {/* Sign up link */}
          <View style={styles.signupRow}>
            <Text style={styles.signupText}>{"Don't have an account? "}</Text>
            <TouchableOpacity onPress={() => router.push("/(auth)/signup")}>
              <Text style={styles.signupLink}>Sign up</Text>
            </TouchableOpacity>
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
      paddingBottom: 40,
      justifyContent: "center",
    },
    logoContainer: {
      alignItems: "center",
      marginBottom: 32,
      marginTop: 60,
    },
    logoText: {
      fontFamily: fonts.display,
      fontSize: 42,
      color: "#ffffff",
      letterSpacing: -1,
    },
    tagline: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.darkTextMuted,
      marginTop: 4,
      letterSpacing: 1.2,
      textTransform: "uppercase",
    },
    card: {
      backgroundColor: colors.darkSurface,
      borderRadius: radius.modal,
      borderWidth: 1,
      borderColor: colors.darkBorder,
      padding: 24,
      marginBottom: 24,
    },
    heading: {
      fontFamily: fonts.display,
      fontSize: sizes["2xl"],
      color: colors.darkTextHeading,
      marginBottom: 4,
    },
    subheading: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.darkTextMuted,
      marginBottom: 24,
    },
    errorBox: {
      backgroundColor: colors.error.bg,
      borderRadius: radius.sm,
      padding: 12,
      marginBottom: 16,
    },
    errorText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.error.text,
    },
    forgotBtn: {
      alignSelf: "flex-end",
      marginBottom: 16,
      marginTop: -8,
    },
    forgotText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.darkTextMuted,
    },
    signupRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
    },
    signupText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.darkTextMuted,
    },
    signupLink: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.base,
      color: colors.lightPurple,
    },
  });
