// contexts/ThemeContext.js
import AsyncStorage from "@react-native-async-storage/async-storage";
import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { useColorScheme } from "react-native";

const ThemeContext = createContext();

const STORAGE_KEY = "APP_THEME_MODE";

export function ThemeProvider({ children }) {
  const systemScheme = useColorScheme();
  const [mode, setMode] = useState("system");

  useEffect(() => {
    (async () => {
      const saved = await AsyncStorage.getItem(STORAGE_KEY);
      if (saved) setMode(saved);
    })();
  }, []);

  const scheme = mode === "system" ? systemScheme : mode;

  const theme = useMemo(() => {
    const isDark = scheme === "dark";
    return {
      scheme,
      isDark,
      colors: {
        background: isDark ? "#1b1b1bff" : "#F8FAFC",
        card: isDark ? "#3f3e3eff" : "#FFFFFF",
        text: isDark ? "#E5E7EB" : "#000000ff",
        testamentIcon: isDark ? '#000000ff' : '#fff',
        boldtextsignin: "#1a83c9ff",
        mutedText: isDark ? "#9CA3AF" : "#5a5b5cff",
        icon: isDark ? "#1a83c9ff" : "#000",
        primary: "#000000ff",
        primaryDark: "#ffffffff",
        tabActive: isDark ? "#FFFFFF" : "#000000",
        border: isDark ? "#555555ff" : "#E2E8F0",
        danger: "#EF4444",
        gradientButton: {
          // ✅ FIXED: Different colors for dark mode
          colors: isDark 
            ? ['#0f5576ff', '#0d7494ff', '#058596ff', '#046778ff'] // Dark blue/purple gradient
            : ['#b2cef3ff', '#A7F3D0', '#DDD6FE', '#fef3c7ff'], // Original light gradient
          start: { x: 0, y: 0 },
          end: { x: 1, y: 0 }
        },
        placeholder: isDark ? "#9CA3AF" : "#64748B",
      },
    };
  }, [scheme]);

  const setThemeMode = async (nextMode) => {
    setMode(nextMode);
    await AsyncStorage.setItem(STORAGE_KEY, nextMode);
  };

  return (
    <ThemeContext.Provider value={{ theme, mode, setThemeMode }}>
      {children}
    </ThemeContext.Provider>
  );
}

export function useTheme() {
  return useContext(ThemeContext);
}