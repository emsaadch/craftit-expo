import { create } from "zustand";
import { DevSettings, Platform } from "react-native";
import { applyThemeMode } from "../constants/theme";
import {
  getStoredThemeModeAsync,
  getStoredThemeModeSync,
  setStoredThemeModeSync,
} from "../utils/themeStorage";

const initialMode = getStoredThemeModeSync();

applyThemeMode(initialMode);

async function reloadForThemeChange() {
  if (Platform.OS === "web") {
    if (typeof window !== "undefined" && window.location?.reload) {
      window.location.reload();
    }
    return;
  }

  if (__DEV__ && typeof DevSettings.reload === "function") {
    DevSettings.reload();
    return;
  }

  try {
    const updatesModule = await import("expo-updates");
    if (typeof updatesModule?.reloadAsync === "function") {
      await updatesModule.reloadAsync();
      return;
    }

    if (typeof updatesModule?.default?.reloadAsync === "function") {
      await updatesModule.default.reloadAsync();
      return;
    }

    throw new Error("reloadAsync is unavailable in expo-updates module");
  } catch (error) {
    if (__DEV__) {
      const message = error?.message || String(error);
      console.warn(
        "[ThemeStore] Failed to reload after theme change:",
        message,
      );
    }
  }
}

function normalizeThemeMode(mode) {
  return mode === "dark" ? "dark" : "light";
}

function getDefaultReloadBehavior() {
  const strategy = (process.env.EXPO_PUBLIC_THEME_SWITCH_STRATEGY || "")
    .trim()
    .toLowerCase();

  if (strategy === "instant") {
    return false;
  }

  if (strategy === "reload") {
    return true;
  }

  // Safe default until all screens/components are migrated to reactive styles.
  return true;
}

export const useThemeStore = create((set, get) => ({
  mode: initialMode,
  isDark: initialMode === "dark",
  isHydrated: false,

  hydrate: async () => {
    const storedMode = await getStoredThemeModeAsync();
    const resolvedMode = normalizeThemeMode(storedMode);

    applyThemeMode(resolvedMode);

    set({
      mode: resolvedMode,
      isDark: resolvedMode === "dark",
      isHydrated: true,
    });

    return resolvedMode;
  },

  setMode: async (nextMode, options = {}) => {
    const resolvedMode = normalizeThemeMode(nextMode);

    applyThemeMode(resolvedMode);
    setStoredThemeModeSync(resolvedMode);

    set({
      mode: resolvedMode,
      isDark: resolvedMode === "dark",
    });

    const shouldReload =
      typeof options.reload === "boolean"
        ? options.reload
        : getDefaultReloadBehavior();

    if (shouldReload) {
      await reloadForThemeChange();
    }

    return resolvedMode;
  },

  toggleMode: async (options = {}) => {
    const nextMode = get().mode === "dark" ? "light" : "dark";
    return get().setMode(nextMode, options);
  },
}));
