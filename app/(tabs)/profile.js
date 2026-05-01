import React, { useState, useRef, useMemo } from "react";
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  StyleSheet,
  Alert,
  Linking,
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
  const [profileForm, setProfileForm] = useState({
    name: user?.name || "",
    phone: user?.phone || "",
    city: user?.city || "",
    country: user?.country || "",
    address: user?.address || "",
  });

  React.useEffect(() => {
    setProfileForm({
      name: user?.name || "",
      phone: user?.phone || "",
      city: user?.city || "",
      country: user?.country || "",
      address: user?.address || "",
    });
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
      const { url } = await uploadFile({
        uri: asset.uri,
        name: "profile.jpg",
        type: "image/jpeg",
      });
      await updateUserProfile(user._id, { profileImage: url });
      setUser({ ...user, profileImage: url });
      showToast("Profile photo updated!", "success");
    } catch {
      showToast("Failed to upload photo.", "error");
    } finally {
      setUploading(false);
    }
  };

  const handleChangePassword = async ({ currentPassword, newPassword }) => {
    try {
      await changePassword(currentPassword, newPassword);
      pwSheetRef.current?.close();
      reset();
      showToast("Password changed successfully!", "success");
    } catch (err) {
      const msg = err.response?.data?.error || "Failed to change password.";
      showToast(msg, "error");
    }
  };

  const handleLogout = () => {
    Alert.alert("Log Out", "Are you sure you want to log out?", [
      { text: "Cancel", style: "cancel" },
      {
        text: "Log Out",
        style: "destructive",
        onPress: async () => {
          try {
            const { refreshToken } = useAuthStore.getState();
            if (refreshToken) await logoutApi(refreshToken);
            const currentUser = useAuthStore.getState().user;
            const currentUserId = currentUser?._id || currentUser?.id;
            if (currentUserId) {
              await unregisterPushToken(currentUserId);
            }
          } catch {}
          await logout();
          router.replace("/(auth)/login");
        },
      },
    ]);
  };

  const handleWebOnlyInfo = () => {
    webOnlySheetRef.current?.expand();
  };

  const openWebsite = async () => {
    const webBaseUrl = (process.env.EXPO_PUBLIC_API_URL || "").replace(
      /\/api\/?$/,
      "",
    );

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

    setSavingProfile(true);
    try {
      const payload = {
        name: profileForm.name.trim(),
        phone: profileForm.phone?.trim() || "",
        city: profileForm.city?.trim() || "",
        country: profileForm.country?.trim() || "",
        address: profileForm.address?.trim() || "",
      };

      await updateUserProfile(user._id, payload);
      setUser({ ...user, ...payload });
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
            <Avatar uri={user?.profileImage} name={user?.name} size="xl" />
            <View style={styles.editPhotoBtn}>
              <Ionicons name="camera" size={14} color="#fff" />
            </View>
          </TouchableOpacity>
          <Text style={styles.userName}>{user?.name || "User"}</Text>
          <Text style={styles.userEmail}>{user?.email}</Text>
        </View>

        {/* Menu */}
        <View style={[styles.menuCard, shadow.sm]}>
          <MenuItem
            icon="create-outline"
            label="Edit Profile Info"
            onPress={() => profileSheetRef.current?.expand()}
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

      {/* Change password bottom sheet */}
      <BottomSheet
        ref={profileSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandleIndicator}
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
            onChangeText={(text) =>
              setProfileForm((prev) => ({ ...prev, phone: text }))
            }
            iconName="call-outline"
            keyboardType="phone-pad"
            dark={isDark}
          />
          <Input
            label="City"
            value={profileForm.city}
            onChangeText={(text) =>
              setProfileForm((prev) => ({ ...prev, city: text }))
            }
            iconName="location-outline"
            dark={isDark}
          />
          <Input
            label="Country"
            value={profileForm.country}
            onChangeText={(text) =>
              setProfileForm((prev) => ({ ...prev, country: text }))
            }
            iconName="flag-outline"
            dark={isDark}
          />
          <Input
            label="Saved Address"
            value={profileForm.address}
            onChangeText={(text) =>
              setProfileForm((prev) => ({ ...prev, address: text }))
            }
            iconName="home-outline"
            dark={isDark}
          />
          <PrimaryButton
            title="Save Profile"
            onPress={handleSaveProfile}
            loading={savingProfile}
          />
        </BottomSheetView>
      </BottomSheet>

      <BottomSheet
        ref={pwSheetRef}
        index={-1}
        snapPoints={snapPoints}
        enablePanDownToClose
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandleIndicator}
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
          <PrimaryButton
            title="Update Password"
            onPress={handleSubmit(handleChangePassword)}
          />
        </BottomSheetView>
      </BottomSheet>

      <BottomSheet
        ref={webOnlySheetRef}
        index={-1}
        snapPoints={smallSnapPoints}
        enablePanDownToClose
        backgroundStyle={styles.sheetBackground}
        handleIndicatorStyle={styles.sheetHandleIndicator}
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
  });
