import Constants from "expo-constants";
import * as SecureStore from "expo-secure-store";
import { Platform } from "react-native";

const THEME_MODE_KEY = "app-theme-mode";
const isExpoGo = Constants.executionEnvironment === "storeClient";

function createMMKVStorage() {
  if (Platform.OS === "web" || isExpoGo) {
    return null;
  }

  try {
    const { MMKV } = require("react-native-mmkv");
    return new MMKV({ id: "theme-mode" });
  } catch (error) {
    if (__DEV__) {
      const message = error?.message || String(error);
      console.log("[ThemeStorage] MMKV unavailable:", message);
    }
    return null;
  }
}

const mmkvStorage = createMMKVStorage();

function normalizeThemeMode(mode) {
  return mode === "dark" ? "dark" : "light";
}

export function getStoredThemeModeSync() {
  if (Platform.OS === "web") {
    try {
      return normalizeThemeMode(window?.localStorage?.getItem(THEME_MODE_KEY));
    } catch (_error) {
      return "light";
    }
  }

  if (mmkvStorage) {
    return normalizeThemeMode(mmkvStorage.getString(THEME_MODE_KEY));
  }

  try {
    return normalizeThemeMode(SecureStore.getItem(THEME_MODE_KEY));
  } catch (_error) {
    return "light";
  }
}

export async function getStoredThemeModeAsync() {
  return getStoredThemeModeSync();
}

export function setStoredThemeModeSync(mode) {
  const normalizedMode = normalizeThemeMode(mode);

  if (Platform.OS === "web") {
    try {
      window?.localStorage?.setItem(THEME_MODE_KEY, normalizedMode);
    } catch (_error) {}
    return;
  }

  if (mmkvStorage) {
    mmkvStorage.set(THEME_MODE_KEY, normalizedMode);
    return;
  }

  try {
    SecureStore.setItem(THEME_MODE_KEY, normalizedMode);
  } catch (_error) {}
}

export async function setStoredThemeModeAsync(mode) {
  setStoredThemeModeSync(mode);
}
