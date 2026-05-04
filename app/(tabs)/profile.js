import React, {
  useState,
  useRef,
  useMemo,
  useEffect,
  useCallback,
} from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
  BackHandler,
} from "react-native";
import { useSafeAreaInsets } from "react-native-safe-area-context";
import { useRouter } from "expo-router";
import * as ImagePicker from "expo-image-picker";
import { Ionicons } from "@expo/vector-icons";
import { useForm, Controller } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import BottomSheet, { BottomSheetView } from "@gorhom/bottom-sheet";

import Avatar from "../../components/ui/Avatar";
import Input from "../../components/ui/Input";
import { PrimaryButton } from "../../components/ui/Button";
import Divider from "../../components/ui/Divider";
import { showToast } from "../../components/ui/Toast";
import { useAuthStore } from "../../store/authStore";
import { useThemeStore } from "../../store/themeStore";
import {
  logout as logoutApi,
  changePassword,
} from "../../services/authService";
import { uploadFile, updateUserProfile } from "../../services/uploadService";
import { unregisterPushToken } from "../../utils/notifications";
import { fonts, sizes, radius, shadow } from "../../constants/theme";
import { useTheme } from "../../hooks/useTheme";

const pwSchema = z
  .object({
    currentPassword: z.string().min(1, "Required"),
    newPassword: z.string().min(8, "Min. 8 characters"),
    confirmNewPassword: z.string(),
  })
  .refine((d) => d.newPassword === d.confirmNewPassword, {
    message: "Passwords do not match",
    path: ["confirmNewPassword"],
  });

// Validate international phone number format (E.164 standard)
// Accepts: +[country code][10-15 digits]
const INTERNATIONAL_PHONE_REGEX = /^\+\d{10,15}$/;

function validatePhoneNumber(phone) {
  if (!phone) return true; // phone is optional
  return INTERNATIONAL_PHONE_REGEX.test(phone);
}

function formatPhoneInput(text) {
  // Remove all non-digit characters except +
  let cleaned = text.replace(/[^\d+]/g, "");

  // Ensure it starts with +
  if (!cleaned.startsWith("+")) {
    cleaned = "+" + cleaned;
  }

  // Limit to +[up to 15 digits]
  const plusSign = cleaned[0];
  const digitsOnly = cleaned.slice(1).replace(/\D/g, "").slice(0, 15);

  return plusSign + digitsOnly;
}

function MenuItem({ icon, label, onPress, destructive }) {
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <TouchableOpacity
      style={styles.menuItem}
      onPress={onPress}
      activeOpacity={0.7}
    >
      <View
        style={[styles.menuIcon, destructive && styles.menuIconDestructive]}
      >
        <Ionicons
          name={icon}
          size={20}
          color={destructive ? colors.error.text : colors.primary}
        />
      </View>
      <Text
        style={[styles.menuLabel, destructive && styles.menuLabelDestructive]}
      >
        {label}
      </Text>
      {!destructive && (
        <Ionicons
          name="chevron-forward"
          size={18}
          color={colors.textPlaceholder}
        />
      )}
    </TouchableOpacity>
  );
}

export default function ProfileScreen() {
  const insets = useSafeAreaInsets();
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);
  const router = useRouter();
  const { user, logout } = useAuthStore();
  const isDark = useThemeStore((s) => s.isDark);
  const [uploading, setUploading] = useState(false);
  const setUser = useAuthStore((s) => s.setUser);

  const pwSheetRef = useRef(null);
  const profileSheetRef = useRef(null);
  const webOnlySheetRef = useRef(null);
  const snapPoints = useMemo(() => ["50%", "75%"], []);
  const smallSnapPoints = useMemo(() => ["42%", "60%"], []);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);

  // Track which sheet is currently open for back button handling
  const activeSheetRef = useRef(null); // 'profile' | 'pw' | 'webOnly' | null

  // Android hardware back button — closes active sheet instead of navigating away
  useEffect(() => {
    const onBack = () => {
      if (activeSheetRef.current === "profile") {
        profileSheetRef.current?.close();
        return true; // consume event
      }
      if (activeSheetRef.current === "pw") {
        pwSheetRef.current?.close();
        return true;
      }
      if (activeSheetRef.current === "webOnly") {
        webOnlySheetRef.current?.close();
        return true;
      }
      return false; // let default back navigation happen
    };

    const sub = BackHandler.addEventListener("hardwareBackPress", onBack);
    return () => sub.remove();
  }, []);

  // FIX: Only read name and phone — the server's PATCH route for customers
  // only persists these two fields. City/country are shown as read-only info.
  const buildFormFromUser = (u) => ({
    name: u?.name || "",
    phone: u?.phone || "",
  });

  const [profileForm, setProfileForm] = useState(() => buildFormFromUser(user));

  useEffect(() => {
    setProfileForm(buildFormFromUser(user));
  }, [user]);

  const {
    control,
    handleSubmit,
    formState: { errors },
    reset,
  } = useForm({
    resolver: zodResolver(pwSchema),
    defaultValues: {
      currentPassword: "",
      newPassword: "",
      confirmNewPassword: "",
    },
  });

  const avatarUri = user?.profilePicture || user?.profileImage;

  const handlePickImage = async () => {
    const result = await ImagePicker.launchImageLibraryAsync({
      mediaTypes: ["images"],
      allowsEditing: true,
      aspect: [1, 1],
      quality: 0.8,
    });
    if (result.canceled) return;

    setUploading(true);
    try {
      const asset = result.assets[0];
      // FIXED: pass 'image' as fileType so server's FILE_TYPES resolves correctly
      const { url } = await uploadFile(
        { uri: asset.uri, name: "profile.jpg", type: "image/jpeg" },
        "image",
      );

      // FIXED: read userId freshly from store to avoid stale closure undefined
      const currentUserId =
        useAuthStore.getState().user?._id || useAuthStore.getState().user?.id;

      // profilePicture is now in baseAllowed on server (after api/users/[id]/route.js fix)
      await updateUserProfile(currentUserId, { profilePicture: url });
      setUser({
        ...useAuthStore.getState().user,
        profilePicture: url,
        profileImage: url,
      });
      showToast("Profile photo updated!", "success");
    } catch {
      showToast("Failed to upload photo.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    setChangingPassword(true);
    try {
      await changePassword(currentPassword, newPassword);
      pwSheetRef.current?.close();
      reset();
      showToast("Password changed successfully!", "success");
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to change password.";
      showToast(msg, "error");
    } finally {
      setChangingPassword(false);
    }
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          // FIXED: Navigate and clear local state IMMEDIATELY (optimistic logout).
          // API calls happen in the background — user doesn't wait.
          const { refreshToken, user: currentUser } = useAuthStore.getState();
          const currentUserId = currentUser?._id || currentUser?.id;

          // Unregister push token BEFORE logout() clears the auth token,
          // so the PATCH /api/users/:id call is still authenticated (no 401 log).
          if (currentUserId) {
            unregisterPushToken(currentUserId).catch(() => {});
          }

          // Clear local state and navigate instantly
          await logout();
          router.replace("/(auth)/login");

          // Fire server logout in background (non-blocking)
          if (refreshToken) {
            logoutApi(refreshToken).catch(() => {});
          }
        },
      },
    ]);
  };

  const handleWebOnlyInfo = () => {
    webOnlySheetRef.current?.expand();
  };

  const openWebsite = async () => {
    const webBaseUrl =
      process.env.EXPO_PUBLIC_WEB_URL ||
      (process.env.EXPO_PUBLIC_API_URL || "").replace(/\/api\/?$/, "");

    if (webBaseUrl) {
      try {
        await Linking.openURL(webBaseUrl);
      } catch {
        showToast("Unable to open website URL.", "error");
      }
      return;
    }

    showToast("Website URL is not configured.", "error");
  };

  const handleSaveProfile = async () => {
    if (!profileForm.name?.trim()) {
      showToast("Name is required.", "warning");
      return;
    }

    // Validate phone number format if provided
    if (profileForm.phone && !validatePhoneNumber(profileForm.phone)) {
      showToast(
        "Phone number must be in format: +923XXXXXXXXX (Pakistan numbers only)",
        "error",
      );
      return;
    }

    setSavingProfile(true);
    try {
      // FIXED: Read userId freshly at call time — never from a stale closure.
      // This prevents PATCH /api/users/undefined 403 errors.
      const currentUserId =
        useAuthStore.getState().user?._id || useAuthStore.getState().user?.id;

      if (!currentUserId) {
        showToast("Session error. Please log in again.", "error");
        return;
      }

      // FIXED: Only send fields the server actually accepts for customers:
      // "name" and "phone" (per baseAllowed in api/users/[id]/route.js).
      // Location fields are read-only on mobile — users edit them on the website.
      const payload = {
        name: profileForm.name.trim(),
        phone: profileForm.phone?.trim() || "",
      };

      await updateUserProfile(currentUserId, payload);

      // Merge into local user state
      setUser({
        ...useAuthStore.getState().user,
        name: payload.name,
        phone: payload.phone,
      });

      profileSheetRef.current?.close();
      showToast("Profile updated.", "success");
    } catch {
      showToast("Failed to update profile.", "error");
    } finally {
      setSavingProfile(false);
    }
  };

  return (
    <View style={[styles.screen, { paddingTop: insets.top }]}>
      <ScrollView
        contentContainerStyle={{ paddingBottom: 40 }}
        showsVerticalScrollIndicator={false}
      >
        {/* Profile header */}
        <View style={styles.profileHeader}>
          <TouchableOpacity onPress={handlePickImage} disabled={uploading}>
            <Avatar uri={avatarUri} name={user?.name} size="xl" />
            <View style={styles.editPhotoBtn}>
              <Ionicons name="camera" size={14} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{user?.name || "User"}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>

          {/* Read-only location info */}
          {(user?.location?.city || user?.location?.country) && (
            <Text style={styles.userLocation}>
              {[user?.location?.city, user?.location?.country]
                .filter(Boolean)
                .join(", ")}
            </Text>
          )}
        </View>

        {/* Menu */}
        <View style={[styles.menuCard, shadow.sm]}>
          <MenuItem
            icon="create-outline"
            label="Edit Profile Info"
            onPress={() => {
              setProfileForm(buildFormFromUser(user));
              profileSheetRef.current?.expand();
            }}
          />
          <Divider style={{ marginVertical: 0 }} />
          <MenuItem
            icon="heart-outline"
            label="My Wishlist"
            onPress={() => router.push("/wishlist")}
          />
          <Divider style={{ marginVertical: 0 }} />
          <MenuItem
            icon="help-circle-outline"
            label="Support & Help"
            onPress={() => router.push("/support")}
          />
          <Divider style={{ marginVertical: 0 }} />
          <MenuItem
            icon="lock-closed-outline"
            label="Change Password"
            onPress={() => pwSheetRef.current?.expand()}
          />
          <Divider style={{ marginVertical: 0 }} />
          <MenuItem
            icon="globe-outline"
            label="Continue on Website"
            onPress={handleWebOnlyInfo}
          />
        </View>

        <View style={[styles.menuCard, shadow.sm, { marginTop: 12 }]}>
          <MenuItem
            icon="log-out-outline"
            label="Log Out"
            onPress={handleLogout}
            destructive
          />
        </View>

        <Text style={styles.appVersion}>CraftIt Mobile v1.0.0</Text>
      </ScrollView>

      {/* Edit Profile bottom sheet */}
      <BottomSheet
        ref={profileSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandleIndicator}
        onChange={(index) => {
          activeSheetRef.current = index >= 0 ? "profile" : null;
        }}
      >
        <BottomSheetView style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Edit Profile Info</Text>

          <Input
            label="Name"
            value={profileForm.name}
            onChangeText={(text) =>
              setProfileForm((prev) => ({ ...prev, name: text }))
            }
            iconName="person-outline"
            dark={isDark}
          />
          <Input
            label="Phone"
            value={profileForm.phone}
            onChangeText={(text) => {
              const formatted = formatPhoneInput(text);
              setProfileForm((prev) => ({ ...prev, phone: formatted }));
            }}
            iconName="call-outline"
            keyboardType="phone-pad"
            placeholder="+923XXXXXXXXX"
            dark={isDark}
          />

          {/* Read-only location note */}
          <View style={styles.readOnlyNote}>
            <Ionicons
              name="information-circle-outline"
              size={14}
              color={colors.textSecondary}
            />
            <Text style={styles.readOnlyNoteText}>
              Other profile information can be updated on the CraftIt website.
            </Text>
          </View>

          <PrimaryButton
            title="Save Profile"
            onPress={handleSaveProfile}
            loading={savingProfile}
          />
        </BottomSheetView>
      </BottomSheet>

      {/* Change Password bottom sheet */}
      <BottomSheet
        ref={pwSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandleIndicator}
        onChange={(index) => {
          activeSheetRef.current = index >= 0 ? "pw" : null;
        }}
      >
        <BottomSheetView style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Change Password</Text>
          <Controller
            control={control}
            name="currentPassword"
            render={({ field: { onChange, value, onBlur } }) => (
              <Input
                label="Current Password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.currentPassword?.message}
                secureTextEntry
                iconName="lock-closed-outline"
                dark={isDark}
              />
            )}
          />
          <Controller
            control={control}
            name="newPassword"
            render={({ field: { onChange, value, onBlur } }) => (
              <Input
                label="New Password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.newPassword?.message}
                secureTextEntry
                iconName="lock-open-outline"
                dark={isDark}
              />
            )}
          />
          <Controller
            control={control}
            name="confirmNewPassword"
            render={({ field: { onChange, value, onBlur } }) => (
              <Input
                label="Confirm New Password"
                value={value}
                onChangeText={onChange}
                onBlur={onBlur}
                error={errors.confirmNewPassword?.message}
                secureTextEntry
                iconName="lock-open-outline"
                dark={isDark}
              />
            )}
          />
          {/* FIXED: loading state + disabled while API call is in flight */}
          <PrimaryButton
            title={changingPassword ? "Updating Password…" : "Update Password"}
            onPress={handleSubmit(handleChangePassword)}
            loading={changingPassword}
            disabled={changingPassword}
          />
        </BottomSheetView>
      </BottomSheet>

      {/* Web-only features bottom sheet */}
      <BottomSheet
        ref={webOnlySheetRef}
        index={-1}
        snapPoints={smallSnapPoints}
        enablePanDownToClose
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandleIndicator}
        onChange={(index) => {
          activeSheetRef.current = index >= 0 ? "webOnly" : null;
        }}
      >
        <BottomSheetView style={styles.sheetContent}>
          <Text style={styles.sheetTitle}>Continue on Website</Text>
          <Text style={styles.sheetBodyText}>
            The following customer actions are available on the CraftIt website:
          </Text>
          <View style={styles.sheetBulletList}>
            <Text style={styles.sheetBullet}>• Place new product orders</Text>
            <Text style={styles.sheetBullet}>
              • Join available group-buy campaigns
            </Text>
            <Text style={styles.sheetBullet}>
              • Submit post-order reviews and ratings
            </Text>
            <Text style={styles.sheetBullet}>
              • Manage account details and advanced order preferences
            </Text>
          </View>
          <PrimaryButton
            title="Continue on Website"
            onPress={openWebsite}
            style={{ marginTop: 14 }}
          />
        </BottomSheetView>
      </BottomSheet>
    </View>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    screen: { flex: 1, backgroundColor: colors.background },
    profileHeader: {
      alignItems: "center",
      paddingVertical: 28,
      borderBottomWidth: 1,
      borderBottomColor: colors.border,
      backgroundColor: colors.surface,
    },
    editPhotoBtn: {
      position: "absolute",
      bottom: 0,
      right: 0,
      width: 22,
      height: 22,
      borderRadius: 11,
      backgroundColor: colors.primary,
      alignItems: "center",
      justifyContent: "center",
      borderWidth: 2,
      borderColor: colors.surface,
    },
    userName: {
      fontFamily: fonts.display,
      fontSize: sizes["2xl"],
      color: colors.textPrimary,
      marginTop: 14,
    },
    userEmail: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textSecondary,
      marginTop: 4,
    },
    userLocation: {
      fontFamily: fonts.body,
      fontSize: sizes.sm,
      color: colors.textPlaceholder,
      marginTop: 2,
    },
    menuCard: {
      backgroundColor: colors.surface,
      borderRadius: radius.card,
      marginHorizontal: 16,
      marginTop: 16,
      borderWidth: 1,
      borderColor: colors.border,
      overflow: "hidden",
    },
    menuItem: {
      flexDirection: "row",
      alignItems: "center",
      paddingHorizontal: 16,
      paddingVertical: 14,
      gap: 12,
    },
    menuIcon: {
      width: 34,
      height: 34,
      borderRadius: 10,
      backgroundColor: colors.primary + "12",
      alignItems: "center",
      justifyContent: "center",
    },
    menuIconDestructive: { backgroundColor: colors.error.bg },
    menuLabel: {
      flex: 1,
      fontFamily: fonts.bodyMed,
      fontSize: sizes.base,
      color: colors.textBody,
    },
    menuLabelDestructive: { color: colors.error.text },
    appVersion: {
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textPlaceholder,
      textAlign: "center",
      marginTop: 24,
    },
    sheetBackground: {
      backgroundColor: colors.surface,
    },
    sheetHandleIndicator: {
      backgroundColor: colors.borderLight,
    },
    sheetContent: {
      backgroundColor: colors.surface,
      paddingHorizontal: 20,
      paddingTop: 8,
      paddingBottom: 40,
    },
    sheetTitle: {
      fontFamily: fonts.heading,
      fontSize: sizes.xl,
      color: colors.textPrimary,
      marginBottom: 20,
    },
    sheetBodyText: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textBody,
      lineHeight: sizes.base * 1.5,
    },
    sheetBulletList: {
      marginTop: 10,
      gap: 6,
    },
    sheetBullet: {
      fontFamily: fonts.body,
      fontSize: sizes.base,
      color: colors.textSecondary,
      lineHeight: sizes.base * 1.45,
    },
    readOnlyNote: {
      flexDirection: "row",
      alignItems: "flex-start",
      gap: 6,
      backgroundColor: colors.backgroundAlt,
      borderRadius: radius.sm,
      padding: 10,
      marginBottom: 16,
    },
    readOnlyNoteText: {
      flex: 1,
      fontFamily: fonts.body,
      fontSize: sizes.xs,
      color: colors.textSecondary,
      lineHeight: sizes.xs * 1.5,
    },
  });
