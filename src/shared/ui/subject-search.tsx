import { useEffect, useRef, useState, type ElementRef, type ReactNode } from 'react';
import { Platform, Pressable, StyleSheet, TextInput, type StyleProp, type ViewStyle } from 'react-native';
import Animated, {
  Easing,
  useAnimatedStyle,
  useSharedValue,
  withSpring,
  withTiming,
} from 'react-native-reanimated';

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
          backgroundColor: active ? theme.accentSoft : theme.surface,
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
  /** When false, the field stays in the layout but does not take focus or show the keyboard. */
  open?: boolean;
};

export function SubjectSearchBar({
  query,
  onChangeQuery,
  onClose,
  style,
  hairline: hairlineProp,
  open = true,
}: SubjectSearchBarProps) {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = hairlineProp ?? surfaceHairline(scheme);
  const inputRef = useRef<ElementRef<typeof TextInput>>(null);

  useEffect(() => {
    if (!open) {
      inputRef.current?.blur();
      return;
    }
    const timer = setTimeout(() => inputRef.current?.focus(), 220);
    return () => clearTimeout(timer);
  }, [open]);

  return (
    <ThemedView type="surface" style={[styles.bar, { borderColor: hairline }, style]}>
      <AppIcon ios="magnifyingglass" android="search" color={theme.textSecondary} size={18} />
      <TextInput
        ref={inputRef}
        value={query}
        onChangeText={onChangeQuery}
        placeholder="Предмет или преподаватель"
        placeholderTextColor={theme.textSecondary}
        style={[
          styles.input,
          { color: theme.text },
          Platform.OS === 'android' ? { includeFontPadding: false } : null,
        ]}
        autoCorrect={false}
        autoCapitalize="none"
        returnKeyType="search"
        clearButtonMode="while-editing"
        showSoftInputOnFocus={open}
        editable={open}
        importantForAutofill="no"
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

const SEARCH_BAR_HEIGHT = 52;
const SEARCH_REVEAL_SPRING = { damping: 24, stiffness: 280, mass: 0.85 };

type AnimatedRevealSlotProps = {
  visible: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
  maxHeight?: number;
};

export function AnimatedRevealSlot({
  visible,
  children,
  style,
  maxHeight = 56,
}: AnimatedRevealSlotProps) {
  const [motionReady, setMotionReady] = useState(false);
  const height = useSharedValue(visible ? maxHeight : 0);
  const opacity = useSharedValue(visible ? 1 : 0);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!motionReady) {
      return;
    }
    if (visible) {
      height.value = withSpring(maxHeight, SEARCH_REVEAL_SPRING);
      opacity.value = withTiming(1, { duration: 200, easing: Easing.out(Easing.cubic) });
    } else {
      height.value = withTiming(0, { duration: 180, easing: Easing.in(Easing.cubic) });
      opacity.value = withTiming(0, { duration: 140 });
    }
  }, [visible, maxHeight, height, opacity, motionReady]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.value,
    opacity: opacity.value,
  }));

  return (
    <Animated.View
      style={[styles.searchSlot, animatedStyle, style]}
      pointerEvents={visible ? 'auto' : 'none'}>
      {children}
    </Animated.View>
  );
}

type AnimatedSearchSlotProps = {
  open: boolean;
  children: ReactNode;
  style?: StyleProp<ViewStyle>;
};

export function AnimatedSearchSlot({ open, children, style }: AnimatedSearchSlotProps) {
  const [motionReady, setMotionReady] = useState(false);
  const height = useSharedValue(open ? SEARCH_BAR_HEIGHT : 0);
  const opacity = useSharedValue(open ? 1 : 0);
  const translateY = useSharedValue(open ? 0 : -6);

  useEffect(() => {
    const frame = requestAnimationFrame(() => setMotionReady(true));
    return () => cancelAnimationFrame(frame);
  }, []);

  useEffect(() => {
    if (!motionReady) {
      return;
    }
    if (open) {
      height.value = withSpring(SEARCH_BAR_HEIGHT, SEARCH_REVEAL_SPRING);
      opacity.value = withTiming(1, { duration: 220, easing: Easing.out(Easing.cubic) });
      translateY.value = withSpring(0, SEARCH_REVEAL_SPRING);
    } else {
      height.value = withTiming(0, { duration: 200, easing: Easing.in(Easing.cubic) });
      opacity.value = withTiming(0, { duration: 160 });
      translateY.value = withTiming(-6, { duration: 160 });
    }
  }, [open, height, opacity, translateY, motionReady]);

  const animatedStyle = useAnimatedStyle(() => ({
    height: height.value,
    opacity: opacity.value,
    transform: [{ translateY: translateY.value }],
  }));

  return (
    <Animated.View style={[styles.searchSlot, animatedStyle, style]} pointerEvents={open ? 'auto' : 'none'}>
      {children}
    </Animated.View>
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
  searchSlot: {
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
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
