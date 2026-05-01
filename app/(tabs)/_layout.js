import React, { useMemo } from "react";
import { Tabs } from "expo-router";
import { Ionicons } from "@expo/vector-icons";
import { View, Text, StyleSheet } from "react-native";
import { StatusBar } from "expo-status-bar";
import { useNotificationStore } from "../../store/notificationStore";
import { useThemeStore } from "../../store/themeStore";
import { useTheme } from "../../hooks/useTheme";
import { fonts, tabBar as tabBarTokens, tabIcons } from "../../constants/theme";

function TabIcon({ name, color, focused }) {
  return <Ionicons name={name} size={tabBarTokens.iconSize} color={color} />;
}

function NotificationIcon({ color, focused, styles }) {
  const unreadCount = useNotificationStore((s) => s.unreadCount);
  return (
    <View>
      <Ionicons
        name={
          focused
            ? tabIcons.notifications.active
            : tabIcons.notifications.inactive
        }
        size={tabBarTokens.iconSize}
        color={color}
      />
      {unreadCount > 0 && (
        <View style={styles.badge}>
          <Text style={styles.badgeText}>
            {unreadCount > 99 ? "99+" : unreadCount}
          </Text>
        </View>
      )}
    </View>
  );
}

export default function TabsLayout() {
  const isDark = useThemeStore((s) => s.isDark);
  const { colors } = useTheme();
  const styles = useMemo(() => createStyles(colors), [colors]);

  return (
    <>
      <StatusBar style={isDark ? "light" : "dark"} />
      <Tabs
        screenOptions={{
          headerShown: false,
          tabBarActiveTintColor: colors.primary,
          tabBarInactiveTintColor: colors.textSecondary,
          tabBarStyle: styles.tabBar,
          tabBarLabelStyle: styles.tabLabel,
          tabBarHideOnKeyboard: true,
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: "Explore",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                name={
                  focused ? tabIcons.explore.active : tabIcons.explore.inactive
                }
                color={color}
                focused={focused}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="orders"
          options={{
            title: "Orders",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                name={
                  focused ? tabIcons.orders.active : tabIcons.orders.inactive
                }
                color={color}
                focused={focused}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="messages"
          options={{
            title: "Messages",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                name={
                  focused
                    ? tabIcons.messages.active
                    : tabIcons.messages.inactive
                }
                color={color}
                focused={focused}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="notifications"
          options={{
            title: "Alerts",
            tabBarIcon: ({ color, focused }) => (
              <NotificationIcon
                color={color}
                focused={focused}
                styles={styles}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="profile"
          options={{
            title: "Profile",
            tabBarIcon: ({ color, focused }) => (
              <TabIcon
                name={
                  focused ? tabIcons.profile.active : tabIcons.profile.inactive
                }
                color={color}
                focused={focused}
              />
            ),
          }}
        />
      </Tabs>
    </>
  );
}

const createStyles = (colors) =>
  StyleSheet.create({
    tabBar: {
      height: tabBarTokens.height + 10,
      backgroundColor: colors.surface,
      borderTopColor: colors.border,
      borderTopWidth: 1,
      paddingBottom: 8,
      paddingTop: 4,
      elevation: 8,
      shadowColor: "#000",
      shadowOffset: { width: 0, height: -4 },
      shadowOpacity: 0.06,
      shadowRadius: 12,
    },
    tabLabel: {
      fontFamily: fonts.bodyMed,
      fontSize: 10,
    },
    badge: {
      position: "absolute",
      top: -4,
      right: -8,
      backgroundColor: colors.error.text,
      borderRadius: 8,
      minWidth: 16,
      height: 16,
      alignItems: "center",
      justifyContent: "center",
      paddingHorizontal: 3,
    },
    badgeText: {
      fontFamily: fonts.bodyBold,
      fontSize: 9,
      color: "#ffffff",
    },
  });
