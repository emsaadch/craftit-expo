import React, { useEffect, useCallback } from "react";
import { Platform, View } from "react-native";
import { Stack, useRouter, useSegments } from "expo-router";
import { GestureHandlerRootView } from "react-native-gesture-handler";
import { SafeAreaProvider } from "react-native-safe-area-context";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import * as SplashScreen from "expo-splash-screen";
import {
  useFonts,
  Sora_400Regular,
  Sora_600SemiBold,
  Sora_700Bold,
} from "@expo-google-fonts/sora";
import {
  DMSans_400Regular,
  DMSans_500Medium,
  DMSans_700Bold,
} from "@expo-google-fonts/dm-sans";
import { JetBrainsMono_400Regular } from "@expo-google-fonts/jetbrains-mono";

import ToastHost, { showToast } from "../components/ui/Toast";
import LoadingOverlay from "../components/common/LoadingOverlay";
import { useTheme } from "../hooks/useTheme";
import { useAuthStore } from "../store/authStore";
import { useThemeStore } from "../store/themeStore";
import { useSSE } from "../hooks/useSSE";
import { getMe } from "../services/authService";
import { getAuthEventsUrl } from "../services/chatService";

// Keep splash visible while fonts load
SplashScreen.preventAutoHideAsync();

// Single shared QueryClient instance
const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      retry: 1,
      staleTime: 10 * 60 * 1000, // 10 minutes — users check occasionally
    },
  },
});

// ─────────────────────────────────────────
//  Auth guard — redirect based on auth state
// ─────────────────────────────────────────
function AuthGuard() {
  const router = useRouter();
  const segments = useSegments();
  const { isAuthenticated, isHydrated, isVerifying } = useAuthStore();

  useEffect(() => {
    if (!isHydrated) return;
    // Don't redirect while we're still verifying an existing session —
    // the login screen will handle showing just the logo during this time.
    if (isVerifying) return;

    const inAuthGroup = segments[0] === "(auth)";

    if (!isAuthenticated && !inAuthGroup) {
      router.replace("/(auth)/login");
    } else if (isAuthenticated && inAuthGroup) {
      router.replace("/(tabs)");
    }
  }, [isAuthenticated, isHydrated, isVerifying, router, segments]);

  return null;
}

// ─────────────────────────────────────────
//  Session invalidation SSE listener
// ─────────────────────────────────────────
function SessionWatcher() {
  const router = useRouter();
  const { isAuthenticated, logout } = useAuthStore();

  const handleSSEEvent = useCallback(
    async (event) => {
      if (event.type === "SESSION_INVALIDATED") {
        await logout();
        router.replace("/(auth)/login");
        showToast(
          "Your session has ended. Please log in again.",
          "error",
          4000,
        );
        return;
      }

      if (event.type === "SSE_UNAUTHORIZED") {
        await logout();
        router.replace("/(auth)/login");
      }
    },
    [logout, router],
  );

  useSSE(isAuthenticated ? getAuthEventsUrl() : null, handleSSEEvent, {
    enabled: isAuthenticated,
  });

  return null;
}

// ─────────────────────────────────────────
//  Root layout
// ─────────────────────────────────────────
export default function RootLayout() {
  const segments = useSegments();
  const hydrate = useAuthStore((s) => s.hydrate);
  const setUser = useAuthStore((s) => s.setUser);
  const logout = useAuthStore((s) => s.logout);
  const setVerifying = useAuthStore((s) => s.setVerifying);
  const isHydrated = useAuthStore((s) => s.isHydrated);
  const hydrateTheme = useThemeStore((s) => s.hydrate);
  const isThemeHydrated = useThemeStore((s) => s.isHydrated);
  const { colors } = useTheme();
  const inAuthGroup = segments[0] === "(auth)";

  // Load custom fonts
  const [fontsLoaded, fontError] = useFonts({
    Sora_400Regular,
    Sora_600SemiBold,
    Sora_700Bold,
    DMSans_400Regular,
    DMSans_500Medium,
    DMSans_700Bold,
    JetBrainsMono_400Regular,
  });

  // Hydrate auth on mount
  useEffect(() => {
    const initialize = async () => {
      const hasTokens = await hydrate();
      if (hasTokens) {
        // Signal that we are verifying an existing session — login screen
        // will hide its form and show only the logo during this period.
        setVerifying(true);
        try {
          const user = await getMe();
          setUser(user);
          useAuthStore.setState({ isAuthenticated: true, isVerifying: false });
        } catch (_err) {
          // Tokens invalid/expired — clear and show login form
          setVerifying(false);
          await logout();
        }
      }
      // No tokens → isVerifying stays false → login form shown immediately
    };
    initialize();
  }, [hydrate, logout, setUser, setVerifying]);

  useEffect(() => {
    hydrateTheme();
  }, [hydrateTheme]);

  const onLayoutRootView = useCallback(async () => {
    if ((fontsLoaded || fontError) && isHydrated && isThemeHydrated) {
      await SplashScreen.hideAsync();
    }
  }, [fontsLoaded, fontError, isHydrated, isThemeHydrated]);

  if (!fontsLoaded && !fontError) {
    return null;
  }

  if (!isHydrated || !isThemeHydrated) {
    return <LoadingOverlay />;
  }

  return (
    <GestureHandlerRootView style={{ flex: 1 }}>
      <SafeAreaProvider>
        <QueryClientProvider client={queryClient}>
          <View
            style={{
              flex: 1,
              backgroundColor: inAuthGroup ? colors.darkBg : colors.background,
            }}
            onLayout={onLayoutRootView}
          >
            <AuthGuard />
            <SessionWatcher />
            <Stack
              screenOptions={{
                headerShown: false,
                animation: Platform.OS === "android" ? "fade" : "simple_push",
                contentStyle: {
                  backgroundColor: inAuthGroup
                    ? colors.darkBg
                    : colors.background,
                },
              }}
            />
            <ToastHost />
          </View>
        </QueryClientProvider>
      </SafeAreaProvider>
    </GestureHandlerRootView>
  );
}
