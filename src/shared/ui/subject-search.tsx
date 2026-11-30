import { useEffect, useRef, useState, type ElementRef } from 'react';
import { Pressable, StyleSheet, TextInput, type StyleProp, type ViewStyle } from 'react-native';

import { AppIcon } from '@/shared/ui/app-icon';
import { ThemedView } from '@/shared/ui/themed-view';
import { Spacing } from '@/shared/theme/theme';
import { surfaceHairline } from '@/shared/ui/elevated-surface';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';

type SubjectSearchToggleProps = {
  active?: boolean;
  onPress: () => void;
  accessibilityLabel?: string;
  hairline?: string;
};

export function SubjectSearchToggle({
  active = false,
  onPress,
  accessibilityLabel = 'Поиск по предмету',
  hairline: hairlineProp,
}: SubjectSearchToggleProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = hairlineProp ?? surfaceHairline(scheme);

  return (
    <Pressable
      onPress={onPress}
      accessibilityLabel={accessibilityLabel}
      accessibilityRole="button"
      hitSlop={8}
      style={({ pressed }) => [
        styles.toggle,
        {
          backgroundColor: active ? theme.accentSoft : theme.backgroundElement,
          borderColor: active ? theme.accent : hairline,
        },
        pressed && styles.pressed,
      ]}>
      <AppIcon
        ios="magnifyingglass"
        android="search"
        color={active ? theme.accent : theme.textSecondary}
        size={20}
      />
    </Pressable>
  );
}

type SubjectSearchBarProps = {
  query: string;
  onChangeQuery: (value: string) => void;
  onClose: () => void;
  style?: StyleProp<ViewStyle>;
  hairline?: string;
};

export function SubjectSearchBar({
  query,
  onChangeQuery,
  onClose,
  style,
  hairline: hairlineProp,
}: SubjectSearchBarProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = hairlineProp ?? surfaceHairline(scheme);
  const inputRef = useRef<ElementRef<typeof TextInput>>(null);

  useEffect(() => {
    const timer = setTimeout(() => inputRef.current?.focus(), 80);
    return () => clearTimeout(timer);
  }, []);

  return (
    <ThemedView type="backgroundElement" style={[styles.bar, { borderColor: hairline }, style]}>
      <AppIcon ios="magnifyingglass" android="search" color={theme.textSecondary} size={18} />
      <TextInput
        ref={inputRef}
        value={query}
        onChangeText={onChangeQuery}
        placeholder="Предмет или преподаватель"
        placeholderTextColor={theme.textSecondary}
        style={[styles.input, { color: theme.text }]}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="while-editing"
      />
      <Pressable
        onPress={onClose}
        accessibilityLabel="Закрыть поиск"
        hitSlop={8}
        style={({ pressed }) => pressed && styles.pressed}>
        <AppIcon ios="xmark" android="close" color={theme.textSecondary} size={18} />
      </Pressable>
    </ThemedView>
  );
}

type UseSubjectSearchState = {
  query: string;
  setQuery: (value: string) => void;
  open: boolean;
  active: boolean;
  openSearch: () => void;
  closeSearch: () => void;
};

export function useSubjectSearch(): UseSubjectSearchState {
  const [query, setQuery] = useState('');
  const [open, setOpen] = useState(false);

  const closeSearch = () => {
    setOpen(false);
    setQuery('');
  };

  return {
    query,
    setQuery,
    open,
    active: open || query.length > 0,
    openSearch: () => setOpen(true),
    closeSearch,
  };
}

const styles = StyleSheet.create({
  toggle: {
    width: 44,
    height: 44,
    borderRadius: Spacing.three + 2,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  bar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two + 2,
    borderRadius: Spacing.four,
    borderWidth: StyleSheet.hairlineWidth,
  },
  input: {
    flex: 1,
    fontSize: 16,
    lineHeight: 22,
    paddingVertical: Spacing.one,
  },
  pressed: {
    opacity: 0.7,
  },
});
