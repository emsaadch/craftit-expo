import Constants from "expo-constants";
import { updateUserProfile } from "../services/uploadService";

const isExpoGo = Constants.executionEnvironment === "storeClient";

let notificationsModule = null;
let deviceModule = null;
let notificationHandlerConfigured = false;

async function getNotifications() {
  if (!notificationsModule) {
    notificationsModule = await import("expo-notifications");
  }
  return notificationsModule;
}

async function getDevice() {
  if (!deviceModule) {
    deviceModule = await import("expo-device");
  }
  return deviceModule;
}

async function ensureNotificationHandlerConfigured() {
  if (notificationHandlerConfigured || isExpoGo) return;

  const Notifications = await getNotifications();
  Notifications.setNotificationHandler({
    handleNotification: async () => ({
      shouldShowAlert: true,
      shouldPlaySound: true,
      shouldSetBadge: true,
    }),
  });

  notificationHandlerConfigured = true;
}

/**
 * Register the device for Expo push notifications and send the token to the backend.
 * Safe to call multiple times — skips if not a physical device.
 * @param {string} userId
 */
export async function registerPushToken(userId) {
  if (!userId) return;

  if (isExpoGo) {
    console.log("[Notifications] Skipping push token registration in Expo Go.");
    return;
  }

  const Device = await getDevice();

  // Only works on physical devices, not simulators/emulators
  if (!Device.isDevice) {
    console.log(
      "[Notifications] Skipping push registration on simulator/emulator",
    );
    return;
  }

  try {
    await ensureNotificationHandlerConfigured();

    const Notifications = await getNotifications();
    const { status: existingStatus } =
      await Notifications.getPermissionsAsync();
    let finalStatus = existingStatus;

    if (existingStatus !== "granted") {
      const { status } = await Notifications.requestPermissionsAsync();
      finalStatus = status;
    }

    if (finalStatus !== "granted") {
      console.log("[Notifications] Permission not granted");
      return;
    }

    const tokenData = await Notifications.getExpoPushTokenAsync();
    const pushToken = tokenData.data;

    await updateUserProfile(userId, { pushToken });
    console.log("[Notifications] Push token registered:", pushToken);
  } catch (error) {
    console.error("[Notifications] Failed to register push token:", error);
  }
}

/**
 * Unregister push notifications by clearing the token from the backend.
 * @param {string} userId
 */
export async function unregisterPushToken(userId) {
  if (!userId) {
    console.log(
      "[Notifications] Skipping unregister push token: missing user id.",
    );
    return;
  }

  try {
    await updateUserProfile(userId, { pushToken: null });
  } catch (error) {
    const status = error?.response?.status;
    if (status === 401 || status === 403) {
      console.log(
        `[Notifications] Skipping unregister push token due to auth state (${status}).`,
      );
      return;
    }
    console.error("[Notifications] Failed to unregister push token:", error);
  }
}

/**
 * Get current notification permission status.
 * @returns {'granted' | 'denied' | 'undetermined'}
 */
export async function getNotificationPermissionStatus() {
  if (isExpoGo) return "undetermined";

  try {
    const Notifications = await getNotifications();
    const { status } = await Notifications.getPermissionsAsync();
    return status;
  } catch (error) {
    console.error("[Notifications] Failed to read permission status:", error);
    return "undetermined";
  }
}
