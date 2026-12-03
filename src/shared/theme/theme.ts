/**
 * Below are the colors that are used in the app. The colors are defined in the light and dark mode.
 * There are many other ways to style your app. For example, [Nativewind](https://www.nativewind.dev/), [Tamagui](https://tamagui.dev/), [unistyles](https://unistyl.es/), etc.
 */

import "@/global.css";

import { Platform } from "react-native";

export const Colors = {
  light: {
    text: "#000000",
    background: Platform.OS === "android" ? "#F5F6F8" : "#ffffff",
    /** Inset chips, tracks, search — slightly receded vs the page */
    backgroundElement: Platform.OS === "android" ? "#E8EAED" : "#F0F0F3",
    backgroundSelected: Platform.OS === "android" ? "#DDDFE4" : "#E0E1E6",
    /** Lifted cards. On iOS this matches glass fallback; on Android it's paper white. */
    surface: Platform.OS === "android" ? "#FFFFFF" : "#F0F0F3",
    textSecondary: "#60646C",
    accent: "#1B6B4A",
    accentSoft: "#D8EFE4",
  },
  dark: {
    text: "#ffffff",
    background: Platform.OS === "android" ? "#0C0C0D" : "#000000",
    backgroundElement: Platform.OS === "android" ? "#2A2C30" : "#212225",
    backgroundSelected: Platform.OS === "android" ? "#3A3C41" : "#2E3135",
    surface: Platform.OS === "android" ? "#1C1D20" : "#212225",
    textSecondary: "#B0B4BA",
    accent: "#7DDBB3",
    accentSoft: "#1A3329",
  },
} as const;

export type ThemeColor = keyof typeof Colors.light & keyof typeof Colors.dark;

export const Fonts = Platform.select({
  ios: {
    /** iOS `UIFontDescriptorSystemDesignDefault` */
    sans: "system-ui",
    /** iOS `UIFontDescriptorSystemDesignSerif` */
    serif: "ui-serif",
    /** iOS `UIFontDescriptorSystemDesignRounded` */
    rounded: "ui-rounded",
    /** iOS `UIFontDescriptorSystemDesignMonospaced` */
    mono: "ui-monospace",
  },
  default: {
    sans: "normal",
    serif: "serif",
    rounded: "normal",
    mono: "monospace",
  },
  web: {
    sans: "var(--font-display)",
    serif: "var(--font-serif)",
    rounded: "var(--font-rounded)",
    mono: "var(--font-mono)",
  },
});

export const Spacing = {
  half: 2,
  one: 4,
  two: 8,
  three: 16,
  four: 24,
  five: 32,
  six: 64,
} as const;

export const BottomTabInset =
  Platform.select({
    ios: 64,
    android: 88,
    default: 76,
  }) ?? 76;
export const MaxContentWidth = 800;
