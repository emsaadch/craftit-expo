import { useMemo } from "react";
import { getThemeColors } from "../constants/theme";
import { useThemeStore } from "../store/themeStore";

export function useTheme() {
  const mode = useThemeStore((s) => s.mode);
  const isDark = mode === "dark";

  const colors = useMemo(() => getThemeColors(mode), [mode]);

  return {
    mode,
    isDark,
    colors,
  };
}
