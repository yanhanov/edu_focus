import { router, useLocalSearchParams } from 'expo-router';
import { useEffect, useState } from 'react';
import { ActivityIndicator, Alert, Pressable, StyleSheet } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import DocumentView from '@/features/materials/components/document-view';
import { useMaterialLibrary } from '@/features/materials/hooks/use-materials';
import { useReadingState } from '@/features/materials/hooks/use-reading-states';
import {
  parseReadingProgress,
  readingProgressPercent,
} from '@/features/materials/lib/reading-progress';
import { saveReadingState } from '@/features/materials/lib/reading-state';
import {
  compareMaterials,
  deleteMaterial,
  formatFileSize,
  MATERIAL_KIND_LABELS,
  MAX_INLINE_VIEW_BYTES,
  materialTitle,
  readMaterialBytes,
  type MaterialFile,
} from '@/features/materials/lib/materials';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';
import { MaxContentWidth, Spacing } from '@/shared/theme/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { onAccentColor, surfaceHairline } from '@/shared/ui/elevated-surface';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';

function bytesToBase64(bytes: Uint8Array): string {
  const chunkSize = 0x8000;
  let binary = '';
  for (let index = 0; index < bytes.length; index += chunkSize) {
    const slice = bytes.subarray(index, Math.min(index + chunkSize, bytes.length));
    let chunk = '';
    for (let offset = 0; offset < slice.length; offset += 1) {
      chunk += String.fromCharCode(slice[offset] ?? 0);
    }
    binary += chunk;
  }
  return btoa(binary);
}

export default function DocumentScreen() {
  const theme = useTheme();
  const scheme = useColorScheme();
  const hairline = surfaceHairline(scheme);
  const onAccent = onAccentColor(scheme);
  const insets = useSafeAreaInsets();
  const params = useLocalSearchParams<{ fileId?: string }>();
  const fileId = typeof params.fileId === 'string' ? params.fileId : '';
  const { files, loaded } = useMaterialLibrary();
  const file = files.find((item) => item.id === fileId) ?? null;
  const { state: readingState, loaded: readingLoaded } = useReadingState(fileId);
  const [payload, setPayload] = useState<{ id: string; base64: string } | null>(null);
  const [failure, setFailure] = useState<{ id: string; message: string } | null>(null);
  const base64 = file && payload?.id === file.id ? payload.base64 : null;
  const readError = file && failure?.id === file.id ? failure.message : '';
  const tooLargeForInline = file != null && file.size > MAX_INLINE_VIEW_BYTES;

  useEffect(() => {
    if (!file || tooLargeForInline) {
      return undefined;
    }
    let cancelled = false;
    const { id, uri } = file;
    void readMaterialBytes(uri)
      .then((bytes) => {
        if (!cancelled) {
          setPayload({ id, base64: bytesToBase64(bytes) });
        }
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          const detail =
            error instanceof Error ? error.message : 'Не удалось прочитать файл. Добавьте его ещё раз.';
          setFailure({ id, message: detail });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [file, tooLargeForInline]);

  const siblings = file
    ? files.filter((item) => item.subjectKey === file.subjectKey).sort(compareMaterials)
    : [];

  const removeFile = (target: MaterialFile) => {
    Alert.alert('Удалить файл?', target.name, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          void deleteMaterial(target.id).then(() => {
            if (siblings.length <= 1) {
              router.back();
              return;
            }
            const next = siblings.find((item) => item.id !== target.id);
            if (next) {
              router.setParams({ fileId: next.id });
            }
          });
        },
      },
    ]);
  };

  if (!loaded) {
    return (
      <ThemedView style={[styles.centered, { paddingTop: insets.top }]}>
        <ActivityIndicator color={theme.accent} />
      </ThemedView>
    );
  }

  if (!file) {
    return (
      <ThemedView style={[styles.screen, { paddingTop: insets.top + Spacing.three }]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [
            styles.iconButton,
            { borderColor: hairline, backgroundColor: theme.surface },
            pressed && styles.pressed,
          ]}>
          <AppIcon ios="chevron.left" android="arrow_back" color={theme.text} size={17} />
        </Pressable>
        <ThemedText style={styles.missing}>Файл не найден</ThemedText>
      </ThemedView>
    );
  }

  const title = materialTitle(file.name, file.extension);
  const progressLabel =
    readingState && readingState.totalPages > 0 && readingState.page > 0
      ? `стр. ${readingState.page} из ${readingState.totalPages} · ${readingProgressPercent(readingState)}%`
      : readingState && readingState.scrollRatio > 0.02
        ? `прочитано ${readingProgressPercent(readingState)}%`
        : '';
  const meta = [
    MATERIAL_KIND_LABELS[file.kind],
    file.extension.toUpperCase(),
    formatFileSize(file.size),
    progressLabel,
  ]
    .filter(Boolean)
    .join(' · ');
  const inlineHint = tooLargeForInline
    ? `Файл ${formatFileSize(file.size)} слишком большой для просмотра (до ${formatFileSize(MAX_INLINE_VIEW_BYTES)}). Сожмите файл или разбейте на части.`
    : '';
  const readHint = readError
    ? `${readError.replace(/\.*$/, '')}. Удалите запись и добавьте документ снова.`
    : '';

  return (
    <ThemedView style={styles.screen}>
      <ThemedView
        style={[
          styles.topBar,
          {
            paddingTop: insets.top + Spacing.two,
            borderBottomColor: hairline,
            maxWidth: MaxContentWidth,
          },
        ]}>
        <Pressable
          onPress={() => router.back()}
          hitSlop={12}
          style={({ pressed }) => [
            styles.iconButton,
            { borderColor: hairline, backgroundColor: theme.surface },
            pressed && styles.pressed,
          ]}>
          <AppIcon ios="chevron.left" android="arrow_back" color={theme.text} size={17} />
        </Pressable>
        <ThemedView style={styles.topCenter}>
          <ThemedText style={styles.topTitle} numberOfLines={1}>
            {title}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary" numberOfLines={1}>
            {meta}
          </ThemedText>
        </ThemedView>
        <Pressable
          onPress={() => removeFile(file)}
          hitSlop={8}
          style={({ pressed }) => [
            styles.iconButton,
            { borderColor: hairline, backgroundColor: theme.surface },
            pressed && styles.pressed,
          ]}>
          <AppIcon ios="trash" android="delete" color={theme.textSecondary} size={15} />
        </Pressable>
      </ThemedView>

      <ThemedView style={styles.viewer}>
        {tooLargeForInline ? (
          <ThemedView style={styles.centered}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.errorText}>
              {inlineHint}
            </ThemedText>
          </ThemedView>
        ) : readError ? (
          <ThemedView style={styles.centered}>
            <ThemedText type="small" themeColor="textSecondary" style={styles.errorText}>
              {readHint}
            </ThemedText>
          </ThemedView>
        ) : base64 && readingLoaded ? (
          <DocumentView
            key={file.id}
            base64={base64}
            extension={file.extension}
            scheme={scheme === 'dark' ? 'dark' : 'light'}
            accent={theme.accent}
            onAccent={onAccent}
            initialPage={readingState?.page ?? 0}
            initialZoomRatio={readingState?.zoomRatio ?? 0}
            initialSheetIndex={readingState?.sheetIndex ?? 0}
            initialScrollRatio={readingState?.scrollRatio ?? 0}
            onProgress={async (json: string) => {
              const progress = parseReadingProgress(json);
              if (progress) {
                saveReadingState(file.id, progress);
              }
            }}
            dom={{
              scrollEnabled: false,
              contentInsetAdjustmentBehavior: 'never',
              style: { flex: 1 },
            }}
          />
        ) : (
          <ThemedView style={styles.centered}>
            <ActivityIndicator color={theme.accent} />
            <ThemedText type="small" themeColor="textSecondary">
              Открываем…
            </ThemedText>
          </ThemedView>
        )}
      </ThemedView>
    </ThemedView>
  );
}

const styles = StyleSheet.create({
  screen: {
    flex: 1,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  topBar: {
    width: '100%',
    alignSelf: 'center',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingHorizontal: Spacing.three,
    paddingBottom: Spacing.two,
    borderBottomWidth: StyleSheet.hairlineWidth,
    backgroundColor: 'transparent',
  },
  topCenter: {
    flex: 1,
    minWidth: 0,
    gap: 1,
    backgroundColor: 'transparent',
  },
  topTitle: {
    fontSize: 14,
    lineHeight: 18,
    fontWeight: '700',
    letterSpacing: -0.2,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 10,
    borderWidth: StyleSheet.hairlineWidth,
    alignItems: 'center',
    justifyContent: 'center',
  },
  viewer: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  missing: {
    paddingHorizontal: Spacing.four,
    paddingTop: Spacing.three,
  },
  errorText: {
    textAlign: 'center',
    maxWidth: 280,
    paddingHorizontal: Spacing.four,
  },
  pressed: {
    opacity: 0.82,
  },
});
