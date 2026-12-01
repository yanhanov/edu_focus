/** Palettes for home-screen widgets — match app `Colors.light` / `Colors.dark`. */
export const WIDGET_THEME_LIGHT = {
  accent: '#1B6B4A',
  accentSoft: '#D8EFE4',
  text: '#000000',
  textSecondary: '#60646C',
  surface: '#FFFFFF',
  rail: '#E0E1E6',
} as const;

export const WIDGET_THEME_DARK = {
  accent: '#7DDBB3',
  accentSoft: '#1A3329',
  text: '#FFFFFF',
  textSecondary: '#B0B4BA',
  surface: '#000000',
  rail: '#2E3135',
} as const;

/**
 * Copy into widget `JSON.parse(...)` — expo-widgets only serializes the component body.
 * Imported constants are not available at widget runtime.
 */
export const WIDGET_THEMES_JSON =
  '{"light":{"accent":"#1B6B4A","accentSoft":"#D8EFE4","text":"#000000","textSecondary":"#60646C","surface":"#FFFFFF","rail":"#E0E1E6"},"dark":{"accent":"#7DDBB3","accentSoft":"#1A3329","text":"#FFFFFF","textSecondary":"#B0B4BA","surface":"#000000","rail":"#2E3135"}}';
