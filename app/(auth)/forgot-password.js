import React, { useMemo, useState, useRef } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  KeyboardAvoidingView,
  Platform,
  Animated,
} from "react-native";
import { useRouter } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";

import Input from "../../components/ui/Input";
import { PrimaryButton } from "../../components/ui/Button";
import { showToast } from "../../components/ui/Toast";
import {
  forgotPassword,
  verifyResetOtp,
  resetPassword,
} from "../../services/authService";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const emailSchema = z.object({
  email: z.string().email("Enter a valid email address"),
});

const resetSchema = z
  .object({
    otp: z.string().min(6, "Enter the verification code").max(8),
    password: z.string().min(6, "Password must be at least 6 characters"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.password === data.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function ForgotPasswordScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const [loading, setLoading] = useState(false);
  const [step, setStep] = useState("email"); // "email" | "reset"
  const [savedEmail, setSavedEmail] = useState("");

  const formOpacity = useRef(new Animated.Value(1)).current;

  const fadeTransition = (callback) => {
    Animated.timing(formOpacity, {
      toValue: 0,
      duration: 150,
      useNativeDriver: true,
    }).start(() => {
      callback();
      Animated.timing(formOpacity, {
        toValue: 1,
        duration: 150,
        useNativeDriver: true,
      }).start();
    });
  };

  const goBack = () => {
    if (step === "reset") {
      fadeTransition(() => setStep("email"));
      return;
    }
    if (router.canGoBack?.()) {
      router.back();
      return;
    }
    router.push("/(auth)/login");
  };

  const {
    control: emailControl,
    handleSubmit: handleEmailSubmit,
    formState: { errors: emailErrors },
  } = useForm({
    resolver: zodResolver(emailSchema),
    defaultValues: { email: "" },
  });

  const {
    control: resetControl,
    handleSubmit: handleResetSubmit,
    formState: { errors: resetErrors },
  } = useForm({
    resolver: zodResolver(resetSchema),
    defaultValues: { otp: "", password: "", confirmPassword: "" },
  });

  const onEmailSubmit = async ({ email }) => {
    setLoading(true);
    try {
      await forgotPassword(email);
      setSavedEmail(email);
      showToast("OTP sent. Please check your inbox.", "success");
      fadeTransition(() => setStep("reset"));
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to send reset email.";
      showToast(message, "error");
    } finally {
      setLoading(false);
    }
  };

  const onResetSubmit = async ({ otp, password, confirmPassword }) => {
    setLoading(true);
    try {
      const res = await verifyResetOtp(savedEmail, otp);
      if (res.access_token) {
        await resetPassword(res.access_token, password, confirmPassword);
        showToast("Password reset successful. Please login.", "success");
        router.replace("/(auth)/login");
      } else {
        showToast("Verification failed. Try again.", "error");
      }
    } catch (error) {
      const message =
        error.response?.data?.message ||
        error.response?.data?.error ||
        "Failed to reset password.";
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

          <Animated.View style={[styles.card, { opacity: formOpacity }]}>
            {step === "email" ? (
              <>
                <Text style={styles.heading}>Reset password</Text>
                <Text style={styles.subheading}>
                  Enter your account email and we will send you an 8-digit
                  verification code.
                </Text>

                <Controller
                  control={emailControl}
                  name="email"
                  render={({ field: { onChange, value, onBlur } }) => (
                    <Input
                      label="Email Address"
                      placeholder="you@example.com"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={emailErrors.email?.message}
                      iconName="mail-outline"
                      keyboardType="email-address"
                      autoComplete="email"
                      dark
                    />
                  )}
                />

                <PrimaryButton
                  title="Send Code"
                  onPress={handleEmailSubmit(onEmailSubmit)}
                  loading={loading}
                  style={{ marginTop: 8 }}
                />
              </>
            ) : (
              <>
                <Text style={styles.heading}>Enter Code</Text>
                <Text style={styles.subheading}>
                  We sent a verification code to {savedEmail}.
                </Text>

                <Controller
                  control={resetControl}
                  name="otp"
                  render={({ field: { onChange, value, onBlur } }) => (
                    <Input
                      label="Verification Code"
                      placeholder="Enter 8-digit code"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={resetErrors.otp?.message}
                      iconName="shield-checkmark-outline"
                      keyboardType="number-pad"
                      autoComplete="one-time-code"
                      dark
                    />
                  )}
                />

                <Controller
                  control={resetControl}
                  name="password"
                  render={({ field: { onChange, value, onBlur } }) => (
                    <Input
                      label="New Password"
                      placeholder="Enter new password"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={resetErrors.password?.message}
                      iconName="lock-closed-outline"
                      secureTextEntry
                      dark
                    />
                  )}
                />

                <Controller
                  control={resetControl}
                  name="confirmPassword"
                  render={({ field: { onChange, value, onBlur } }) => (
                    <Input
                      label="Confirm Password"
                      placeholder="Re-enter password"
                      value={value}
                      onChangeText={onChange}
                      onBlur={onBlur}
                      error={resetErrors.confirmPassword?.message}
                      iconName="lock-closed-outline"
                      secureTextEntry
                      dark
                    />
                  )}
                />

                <PrimaryButton
                  title="Reset Password"
                  onPress={handleResetSubmit(onResetSubmit)}
                  loading={loading}
                  style={{ marginTop: 8 }}
                />
              </>
            )}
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
