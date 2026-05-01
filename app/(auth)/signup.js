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
import {
  registerCustomer,
  login as loginApi,
} from "../../services/authService";
import { useAuthStore } from "../../store/authStore";
import { registerPushToken } from "../../utils/notifications";
import { fonts, sizes, radius } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const schema = z
  .object({
    name: z.string().min(2, "Name must be at least 2 characters"),
    email: z.string().email("Enter a valid email address"),
    password: z.string().min(8, "Password must be at least 8 characters"),
    confirmPassword: z.string(),
    phone: z.string().optional().or(z.literal("")),
    city: z.string().optional().or(z.literal("")),
    country: z.string().optional().or(z.literal("")),
  })
  .refine((d) => d.password === d.confirmPassword, {
    message: "Passwords do not match",
    path: ["confirmPassword"],
  });

export default function SignupScreen() {
  const router = useRouter();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const { login } = useAuthStore();
  const [loading, setLoading] = useState(false);
  const [serverError, setServerError] = useState("");

  const goToLogin = () => {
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
    defaultValues: {
      name: "",
      email: "",
      password: "",
      confirmPassword: "",
      phone: "",
      city: "",
      country: "",
    },
  });

  const onSubmit = async ({ name, email, password, phone, city, country }) => {
    setLoading(true);
    setServerError("");
    try {
      // Step 1: Register
      await registerCustomer({ name, email, password, phone, city, country });

      // Step 2: Auto-login
      const { accessToken, refreshToken, user } = await loginApi(
        email,
        password,
      );
      await login(user, accessToken, refreshToken);
      registerPushToken(user._id);
      router.replace("/(tabs)");
    } catch (error) {
      const status = error.response?.status;
      if (status === 409 || status === 400) {
        const msg = error.response?.data?.error || "Email already in use.";
        setServerError(msg);
      } else if (!error.response) {
        showToast("Unable to connect. Check your connection.", "error");
      } else {
        setServerError("Something went wrong. Please try again.");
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
          <View style={styles.topNavRow}>
            <TouchableOpacity style={styles.backBtn} onPress={goToLogin}>
              <Ionicons
                name="arrow-back"
                size={20}
                color={colors.darkTextHeading}
              />
            </TouchableOpacity>
          </View>

          <View style={styles.logoContainer}>
            <Text style={styles.logoText}>CraftIt</Text>
            <Text style={styles.tagline}>Create your account</Text>
          </View>

          {/* Card */}
          <View style={styles.card}>
            {serverError ? (
              <View style={styles.errorBox}>
                <Text style={styles.errorText}>{serverError}</Text>
              </View>
            ) : null}

            <Controller
              control={control}
              name="name"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Full Name"
                  placeholder="John Doe"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.name?.message}
                  iconName="person-outline"
                  dark
                />
              )}
            />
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
                  dark
                />
              )}
            />
            <Controller
              control={control}
              name="password"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Password"
                  placeholder="Min. 8 characters"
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
            <Controller
              control={control}
              name="confirmPassword"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Confirm Password"
                  placeholder="Re-enter password"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.confirmPassword?.message}
                  iconName="lock-closed-outline"
                  secureTextEntry
                  dark
                />
              )}
            />
            <Controller
              control={control}
              name="phone"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Phone (optional)"
                  placeholder="+92 300 0000000"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.phone?.message}
                  iconName="call-outline"
                  keyboardType="phone-pad"
                  dark
                />
              )}
            />
            <Controller
              control={control}
              name="city"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="City (optional)"
                  placeholder="Lahore"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.city?.message}
                  iconName="location-outline"
                  dark
                />
              )}
            />
            <Controller
              control={control}
              name="country"
              render={({ field: { onChange, value, onBlur } }) => (
                <Input
                  label="Country (optional)"
                  placeholder="Pakistan"
                  value={value}
                  onChangeText={onChange}
                  onBlur={onBlur}
                  error={errors.country?.message}
                  iconName="globe-outline"
                  dark
                />
              )}
            />

            <PrimaryButton
              title="Create Account"
              onPress={handleSubmit(onSubmit)}
              loading={loading}
              style={{ marginTop: 8 }}
            />

            <TouchableOpacity
              style={styles.forgotBtn}
              onPress={() => router.push("/(auth)/forgot-password")}
            >
              <Text style={styles.forgotText}>Forgot password?</Text>
            </TouchableOpacity>
          </View>

          <View style={styles.loginRow}>
            <Text style={styles.loginText}>Already have an account? </Text>
            <TouchableOpacity onPress={goToLogin}>
              <Text style={styles.loginLink}>Log in</Text>
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.darkBg },
    flex: { flex: 1 },
    scrollContent: {
      flexGrow: 1,
      paddingHorizontal: 20,
      paddingTop: 28,
      paddingBottom: 40,
    },
    topNavRow: {
      marginBottom: 8,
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
    logoContainer: { alignItems: "center", marginBottom: 28, marginTop: 8 },
    logoText: {
      fontFamily: fonts.display,
      fontSize: 36,
      color: "#ffffff",
      letterSpacing: -1,
    },
    tagline: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.darkTextMuted,
      marginTop: 4,
    },
    card: {
      backgroundColor: colors.darkSurface,
      borderRadius: radius.modal,
      borderWidth: 1,
      borderColor: colors.darkBorder,
      padding: 24,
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
      marginTop: 12,
    },
    forgotText: {
      fontFamily: fonts.bodyMed,
      fontSize: sizes.sm,
      color: colors.darkTextMuted,
    },
    loginRow: {
      flexDirection: "row",
      justifyContent: "center",
      alignItems: "center",
    },
    loginText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.darkTextMuted,
    },
    loginLink: {
      fontFamily: fonts.bodyBold,
      fontSize: sizes.base,
      color: colors.lightPurple,
    },
  });
