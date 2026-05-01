import { getStoredThemeModeSync } from "../utils/themeStorage";

// ─────────────────────────────────────────
//  BRAND COLORS
// ─────────────────────────────────────────
const sharedColors = {
  primary: "#9333ea",
  secondary: "#6366f1",
  accent: "#f59e0b",
  lightPurple: "#a855f7",

  // Primary action gradient (use with expo-linear-gradient)
  primaryGradient: ["#9333ea", "#6366f1"],

  // Auth-specific dark tokens stay constant regardless of app theme mode
  darkBg: "#0f0623",
  darkSurface: "rgba(255,255,255,0.05)",
  darkBorder: "rgba(255,255,255,0.10)",
  darkTextHeading: "#ffffff",
  darkTextBody: "#cbd5e1",
  darkTextMuted: "#94a3b8",
  darkInputBg: "rgba(255,255,255,0.05)",
  darkInputBorder: "rgba(255,255,255,0.10)",
  darkInputText: "#ffffff",
  darkPlaceholder: "#94a3b8",
};

export const lightColors = {
  ...sharedColors,

  // ── Light Mode (main app) ───────────────
  background: "#f8fafc",
  backgroundAlt: "#f1f5f9",
  surface: "#ffffff",
  border: "#e2e8f0",
  borderLight: "#cbd5e1",
  shadowColor: "rgba(0,0,0,0.04)",

  textPrimary: "#0f172a",
  textBody: "#334155",
  textSecondary: "#64748b",
  textPlaceholder: "#94a3b8",
  textDisabled: "#94a3b8",

  inputBg: "#ffffff",
  inputBorder: "#cbd5e1",
  inputFocusBorder: "#9333ea",
  inputText: "#0f172a",

  // ── Semantic ──────────────────────────────
  success: { text: "#16a34a", bg: "rgba(22,163,74,0.08)" },
  warning: { text: "#f59e0b", bg: "rgba(245,158,11,0.08)" },
  error: { text: "#dc2626", bg: "rgba(220,38,38,0.08)" },
  info: { text: "#0ea5e9", bg: "rgba(14,165,233,0.08)" },
};

export const darkColors = {
  ...sharedColors,

  // ── Dark Mode (main app) ────────────────
  background: "#0f0623",
  backgroundAlt: "#180b34",
  surface: "#211042",
  border: "rgba(255,255,255,0.12)",
  borderLight: "rgba(255,255,255,0.20)",
  shadowColor: "rgba(0,0,0,0.35)",

  textPrimary: "#f8fafc",
  textBody: "#dbe4f3",
  textSecondary: "#a8b6cf",
  textPlaceholder: "#8b9ab4",
  textDisabled: "#6f819f",

  inputBg: "rgba(255,255,255,0.06)",
  inputBorder: "rgba(255,255,255,0.16)",
  inputFocusBorder: "#a855f7",
  inputText: "#f8fafc",

  // ── Semantic ──────────────────────────────
  success: { text: "#4ade80", bg: "rgba(74,222,128,0.18)" },
  warning: { text: "#fbbf24", bg: "rgba(251,191,36,0.18)" },
  error: { text: "#f87171", bg: "rgba(248,113,113,0.18)" },
  info: { text: "#38bdf8", bg: "rgba(56,189,248,0.18)" },
};

function normalizeThemeMode(mode) {
  return mode === "dark" ? "dark" : "light";
}

export function getThemeColors(mode = "light") {
  return normalizeThemeMode(mode) === "dark" ? darkColors : lightColors;
}

const initialMode = normalizeThemeMode(getStoredThemeModeSync());

export const colors = {
  ...getThemeColors(initialMode),
};

export function applyThemeMode(mode) {
  const nextPalette = getThemeColors(mode);
  for (const key of Object.keys(colors)) {
    delete colors[key];
  }
  Object.assign(colors, nextPalette);
  return colors;
}

// ─────────────────────────────────────────
//  TYPOGRAPHY
// ─────────────────────────────────────────
export const fonts = {
  display: "Sora_700Bold",
  heading: "Sora_600SemiBold",
  bodyBold: "DMSans_700Bold",
  bodyMed: "DMSans_500Medium",
  body: "DMSans_400Regular",
  mono: "JetBrainsMono_400Regular",
};

export const sizes = {
  xs: 12,
  sm: 13,
  base: 14,
  md: 16,
  lg: 18,
  xl: 20,
  "2xl": 24,
  "3xl": 28,
  "4xl": 32,
};

export const weights = {
  regular: "400",
  medium: "500",
  semibold: "600",
  bold: "700",
};

export const lineHeights = {
  tight: 1.2,
  normal: 1.5,
  loose: 1.8,
};

// ─────────────────────────────────────────
//  SPACING
// ─────────────────────────────────────────
export const spacing = {
  1: 4,
  2: 8,
  3: 12,
  4: 16,
  6: 24,
  8: 32,
  screenPadding: 16,
  cardPadding: 16,
};

// ─────────────────────────────────────────
//  BORDER RADIUS
// ─────────────────────────────────────────
export const radius = {
  sm: 8,
  input: 12,
  button: 12,
  card: 16,
  modal: 20,
  full: 9999,
};

// ─────────────────────────────────────────
//  ELEVATION / SHADOW (light mode only)
// ─────────────────────────────────────────
export const shadow = {
  sm: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.04,
    shadowRadius: 8,
    elevation: 2,
  },
  md: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.04,
    shadowRadius: 20,
    elevation: 4,
  },
  lg: {
    shadowColor: "#000",
    shadowOffset: { width: 0, height: 10 },
    shadowOpacity: 0.06,
    shadowRadius: 30,
    elevation: 8,
  },
};

// ─────────────────────────────────────────
//  COMPONENT TOKENS
// ─────────────────────────────────────────
export const button = {
  height: 48,
  paddingH: 16,
  borderRadius: 12,
  fontWeight: "600",
  disabledOpacity: 0.5,
  focusGlow: "rgba(147, 51, 234, 0.25)",
};

export const input = {
  height: 48,
  paddingH: 14,
  borderWidth: 1,
  borderRadius: 12,
};

export const card = {
  padding: 16,
  borderRadius: 16,
};

export const avatar = {
  sm: 24,
  md: 36,
  lg: 48,
  xl: 64,
};

export const badge = {
  height: 28,
  paddingH: 10,
  fontSize: 12,
  borderRadius: 999,
};

export const tabBar = {
  height: 60,
  iconSize: 24,
};

// ─────────────────────────────────────────
//  ICON SIZES
// ─────────────────────────────────────────
export const iconSizes = {
  sm: 16,
  md: 20,
  base: 24,
  lg: 28,
};

// ─────────────────────────────────────────
//  ANIMATION
// ─────────────────────────────────────────
export const animation = {
  duration: {
    fast: 150,
    normal: 250,
    slow: 350,
  },
};

// ─────────────────────────────────────────
//  TAB BAR ICONS (Ionicons)
// ─────────────────────────────────────────
export const tabIcons = {
  explore: {
    active: "compass",
    inactive: "compass-outline",
  },
  orders: {
    active: "receipt",
    inactive: "receipt-outline",
  },
  messages: {
    active: "chatbubble-ellipses",
    inactive: "chatbubble-ellipses-outline",
  },
  notifications: {
    active: "notifications",
    inactive: "notifications-outline",
  },
  profile: {
    active: "person-circle",
    inactive: "person-circle-outline",
  },
};

// ─────────────────────────────────────────
//  UI ICONS (Ionicons reference)
// ─────────────────────────────────────────
export const uiIcons = {
  search: "search-outline",
  filter: "options-outline",
  wishlist: "heart-outline",
  wishlistFill: "heart",
  back: "arrow-back",
  close: "close",
  chevronRight: "chevron-forward",
  chevronDown: "chevron-down",
  send: "send",
  attach: "attach",
  copy: "copy-outline",
  share: "share-social-outline",
  edit: "pencil-outline",
  trash: "trash-outline",
  eye: "eye-outline",
  eyeOff: "eye-off-outline",
  checkmark: "checkmark-circle",
  warning: "warning-outline",
  info: "information-circle-outline",
  star: "star",
  starOutline: "star-outline",
  location: "location-outline",
  calendar: "calendar-outline",
  card: "card-outline",
  logout: "log-out-outline",
  refresh: "refresh-outline",
  add: "add",
  track: "navigate-outline",
  download: "download-outline",
  rotate3d: "cube-outline",
  image: "image-outline",
  support: "help-circle-outline",
  verified: "shield-checkmark",
};

// Default export aggregates all tokens
const theme = {
  colors,
  fonts,
  sizes,
  weights,
  lineHeights,
  spacing,
  radius,
  shadow,
  button,
  input,
  card,
  avatar,
  badge,
  tabBar,
  iconSizes,
  animation,
  tabIcons,
  uiIcons,
};

export default theme;
