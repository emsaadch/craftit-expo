import React, { useMemo, useState, useRef, useEffect } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
  Linking,
} from "react-native";
import { useRouter } from "expo-router";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import Input from "../../components/ui/Input";
import { PrimaryButton } from "../../components/ui/Button";
import { showToast } from "../../components/ui/Toast";
import { login as loginApi, getMe } from "../../services/authService";
import { useAuthStore } from "../../store/authStore";
import { registerPushToken } from "../../utils/notifications";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const schema = z.object({
  email: z.string().email("Enter a valid email address"),
  password: z.string().min(1, "Password is required"),
  twoFactorCode: z.string().optional(),
});

export default function LoginScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { login } = useAuthStore();
  const isVerifying = useAuthStore((s) => s.isVerifying);
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");
  const [requiresTwoFactor, setRequiresTwoFactor] = useState(false);

  // Animated value for smooth fade-in of login form once verification completes
  const formOpacity = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    if (!isVerifying) {
      // Smoothly fade the form in (250ms) when verification ends (or was never started)
      Animated.timing(formOpacity, {
        toValue: 1,
        duration: 250,
        useNativeDriver: true,
      }).start();
    } else {
      // Instantly hide form while verifying
      formOpacity.setValue(0);
    }
  }, [isVerifying, formOpacity]);

  const {
    control,
    handleSubmit,
    setError,
    formState: { errors },
  } = useForm({
    resolver: zodResolver(schema),
    defaultValues: { email: "", password: "", twoFactorCode: "" },
  });

  const getApiMessage = (error) =>
    error?.response?.data?.message ||
    error?.response?.data?.error ||
    error?.message ||
    "";

  const resetTwoFactorChallenge = () => {
    if (requiresTwoFactor) {
      setRequiresTwoFactor(false);
      setServerError("");
    }
  };

  const onSubmit = async ({ email, password, twoFactorCode }) => {
    if (loading) return;

    if (requiresTwoFactor && !String(twoFactorCode || "").trim()) {
      setError("twoFactorCode", {
        type: "manual",
        message: "Enter the code sent to your email",
      });
      return;
    }

    setLoading(true);
    setServerError("");
    try {
      const { accessToken, refreshToken, user } = await loginApi(
        email.trim(),
        password,
        requiresTwoFactor ? twoFactorCode.trim() : undefined,
      );

      // Persist tokens + update Zustand
      await login(user, accessToken, refreshToken);
      setRequiresTwoFactor(false);

      // Fetch complete user profile to ensure all fields are populated
      // (profilePicture, phone, etc.)
      try {
        const completeUser = await getMe();
        useAuthStore.getState().setUser(completeUser);
      } catch (err) {
        // If getMe fails, proceed with the user object from login
        console.warn("Failed to fetch complete user profile after login:", err);
      }

      // Register push token (non-blocking)
      registerPushToken(user._id || user.id);

      // Navigate to main app
      router.replace("/(tabs)");
    } catch (error) {
      const status = error.response?.status;
      const code = error.response?.data?.code;
      const backendMessage = getApiMessage(error);

      if (code === "TWO_FACTOR_REQUIRED") {
        setRequiresTwoFactor(true);
        setServerError(
          backendMessage || "Enter the code we sent to your email.",
        );
        return;
      }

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

  const handleSignupLink = async () => {
    // Build website URL from env — strip /api suffix if present
    const webBaseUrl =
      process.env.EXPO_PUBLIC_WEB_URL ||
      (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

    if (webBaseUrl) {
      try {
        await Linking.openURL(webBaseUrl);
      } catch {
        showToast("Unable to open website.", "error");
      }
    } else {
      showToast("Website URL is not configured.", "error");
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
          {/* Logo wordmark — always visible */}
          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>CraftIt</Text>
            <Text style={styles.tagline}>B2B Custom Manufacturing</Text>
            {isVerifying && (
              <Text style={styles.verifyingText}>Signing you in…</Text>
            )}
          </View>

          {/* Login form — fades in smoothly once verification is done */}
          <Animated.View style={{ opacity: formOpacity }}>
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
                    onChangeText={(text) => {
                      resetTwoFactorChallenge();
                      onChange(text);
                    }}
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
                    onChangeText={(text) => {
                      resetTwoFactorChallenge();
                      onChange(text);
                    }}
                    onBlur={onBlur}
                    error={errors.password?.message}
                    iconName="lock-closed-outline"
                    secureTextEntry
                    dark
                  />
                )}
              />

              {requiresTwoFactor ? (
                <Controller
                  control={control}
                  name="twoFactorCode"
                  render={({ field: { onChange, value, onBlur } }) => (
                    <Input
                      label="Verification Code"
                      placeholder="Enter email code"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={errors.twoFactorCode?.message}
                      iconName="shield-checkmark-outline"
                      keyboardType="number-pad"
                      autoComplete="one-time-code"
                      dark
                    />
                  )}
                />
              ) : null}

              {/* Forgot password */}
              <TouchableOpacity
                style={styles.forgotBtn}
                onPress={() => router.push("/(auth)/forgot-password")}
              >
                <Text style={styles.forgotText}>Forgot password?</Text>
              </TouchableOpacity>

              {/* Login button */}
              <PrimaryButton
                title={requiresTwoFactor ? "Verify Code" : "Sign In"}
                onPress={handleSubmit(onSubmit)}
                loading={loading}
                style={{ marginTop: 8 }}
              />
            </View>

            {/* Sign up link — now opens website instead of signup screen */}
            <View style={styles.signupRow}>
              <Text style={styles.signupText}>{"Don't have an account? "}</Text>
              <TouchableOpacity onPress={handleSignupLink}>
                <Text style={styles.signupLink}>Sign up on the website →</Text>
              </TouchableOpacity>
            </View>
          </Animated.View>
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
    verifyingText: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.darkTextMuted,
      marginTop: 12,
      opacity: 0.7,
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
