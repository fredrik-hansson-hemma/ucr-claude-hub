import { useState } from "react";
import { darkTheme, lightTheme, type Theme } from "@/theme";

export function useTheme(): { theme: Theme; isDark: boolean; toggle: () => void } {
  const [isDark, setIsDark] = useState(true);
  return {
    theme: isDark ? darkTheme : lightTheme,
    isDark,
    toggle: () => setIsDark((d) => !d),
  };
}
