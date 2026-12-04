import { router } from 'expo-router';
import { useState } from 'react';
import { Alert, Pressable, StyleSheet } from 'react-native';

import { useMaterialLibrary } from '@/features/materials/hooks/use-materials';
import { useReadingStates } from '@/features/materials/hooks/use-reading-states';
import {
  hasReadingProgress,
  readingProgressPercent,
  type ReadingProgress,
} from '@/features/materials/lib/reading-progress';
import {
  compareMaterials,
  deleteMaterial,
  documentsLabel,
  formatFileSize,
  MATERIAL_KIND_LABELS,
  MAX_MATERIAL_BYTES,
  materialIcon,
  materialTitle,
  pickAndSaveMaterials,
  type MaterialFile,
  type MaterialKind,
} from '@/features/materials/lib/materials';
import { useColorScheme } from '@/shared/hooks/use-color-scheme';
import { useTheme } from '@/shared/hooks/use-theme';
import { Spacing } from '@/shared/theme/theme';
import { AppIcon } from '@/shared/ui/app-icon';
import { ElevatedSurface, surfaceHairline } from '@/shared/ui/elevated-surface';
import { ThemedText } from '@/shared/ui/themed-text';
import { ThemedView } from '@/shared/ui/themed-view';

type MaterialsSectionProps = {
  subjectKey: string;
};

const KINDS: MaterialKind[] = ['material', 'guide'];

export function MaterialsSection({ subjectKey }: MaterialsSectionProps) {
  const theme = useTheme();
  const hairline = surfaceHairline(useColorScheme());
  const { files } = useMaterialLibrary();
  const readingStates = useReadingStates();
  const [busyKind, setBusyKind] = useState<MaterialKind | null>(null);
  const subjectFiles = files.filter((file) => file.subjectKey === subjectKey).sort(compareMaterials);
  const hasFiles = subjectFiles.length > 0;

  const addFiles = async (kind: MaterialKind) => {
    if (busyKind) {
      return;
    }
    setBusyKind(kind);
    try {
      const { saved, rejected } = await pickAndSaveMaterials(subjectKey, kind);
      if (rejected.length > 0) {
        const body = rejected.length === 1 ? rejected[0] : rejected.join('\n\n');
        Alert.alert(
          saved.length > 0 ? 'Часть файлов не добавлена' : 'Не получилось добавить',
          body ||
            `Нужны PDF, Word, Excel или презентации до ${formatFileSize(MAX_MATERIAL_BYTES)}.`,
        );
      }
    } catch (error) {
      Alert.alert(
        'Не получилось добавить',
        error instanceof Error ? error.message : 'Попробуйте другой файл',
      );
    } finally {
      setBusyKind(null);
    }
  };

  const removeFile = (file: MaterialFile) => {
    Alert.alert('Удалить файл?', file.name, [
      { text: 'Отмена', style: 'cancel' },
      {
        text: 'Удалить',
        style: 'destructive',
        onPress: () => {
          void deleteMaterial(file.id);
        },
      },
    ]);
  };

  const openFile = (file: MaterialFile) => {
    router.push({
      pathname: '/document',
      params: { fileId: file.id },
    });
  };

  return (
    <ThemedView style={styles.block}>
      <ThemedView style={styles.header}>
        <ThemedText style={styles.title}>Документы</ThemedText>
        {hasFiles ? (
          <ThemedText type="small" themeColor="textSecondary">
            {documentsLabel(subjectFiles.length)}
          </ThemedText>
        ) : null}
      </ThemedView>

      {hasFiles ? (
        <>
          {KINDS.map((kind) => {
            const kindFiles = subjectFiles.filter((file) => file.kind === kind);
            if (kindFiles.length === 0) {
              return null;
            }
            return (
              <KindBlock
                key={kind}
                kind={kind}
                files={kindFiles}
                readingStates={readingStates}
                hairline={hairline}
                busy={busyKind === kind}
                onAdd={() => {
                  void addFiles(kind);
                }}
                onOpen={openFile}
                onDelete={removeFile}
              />
            );
          })}
          {KINDS.filter((kind) => !subjectFiles.some((file) => file.kind === kind)).map((kind) => (
            <Pressable
              key={kind}
              onPress={() => {
                void addFiles(kind);
              }}
              disabled={busyKind !== null}
              style={({ pressed }) => [styles.ghostAdd, pressed && styles.pressed, busyKind && styles.busy]}>
              <AppIcon ios="plus" android="add" color={theme.accent} size={16} />
              <ThemedText type="smallBold" style={{ color: theme.accent }}>
                {busyKind === kind
                  ? 'Открываем файлы…'
                  : kind === 'guide'
                    ? 'Добавить методичку'
                    : 'Добавить материал'}
              </ThemedText>
            </Pressable>
          ))}
        </>
      ) : (
        <ElevatedSurface hairline={hairline} style={styles.empty}>
          <ThemedView style={[styles.emptyIcon, { backgroundColor: theme.accentSoft }]}>
            <AppIcon ios="doc.text.fill" android="description" color={theme.accent} size={22} />
          </ThemedView>
          <ThemedText type="smallBold">Пока нет файлов</ThemedText>
          <ThemedText type="small" themeColor="textSecondary" style={styles.emptyHint}>
            Методичка, задание, таблица или слайды. PDF, Word, Excel и презентации открываются в приложении.
          </ThemedText>
          <ThemedView style={styles.addRow}>
            <AddButton
              label="Материал"
              icon={{ ios: 'doc.fill', android: 'description' }}
              busy={busyKind === 'material'}
              onPress={() => {
                void addFiles('material');
              }}
            />
            <AddButton
              label="Методичка"
              icon={{ ios: 'book.closed.fill', android: 'menu_book' }}
              busy={busyKind === 'guide'}
              onPress={() => {
                void addFiles('guide');
              }}
            />
          </ThemedView>
        </ElevatedSurface>
      )}
    </ThemedView>
  );
}

function KindBlock({
  kind,
  files,
  readingStates,
  hairline,
  busy,
  onAdd,
  onOpen,
  onDelete,
}: {
  kind: MaterialKind;
  files: MaterialFile[];
  readingStates: Record<string, ReadingProgress>;
  hairline: string;
  busy: boolean;
  onAdd: () => void;
  onOpen: (file: MaterialFile) => void;
  onDelete: (file: MaterialFile) => void;
}) {
  const theme = useTheme();

  return (
    <ThemedView style={styles.kindBlock}>
      <ThemedText type="smallBold" themeColor="textSecondary">
        {MATERIAL_KIND_LABELS[kind]}
      </ThemedText>
      <ElevatedSurface hairline={hairline} style={styles.list}>
        {files.map((file, index) => (
          <FileRow
            key={file.id}
            file={file}
            progress={readingStates[file.id]}
            showDivider={index < files.length - 1}
            hairline={hairline}
            onOpen={() => onOpen(file)}
            onDelete={() => onDelete(file)}
          />
        ))}
        <Pressable
          onPress={onAdd}
          disabled={busy}
          style={({ pressed }) => [
            styles.addLine,
            { borderTopColor: hairline },
            pressed && styles.pressed,
            busy && styles.busy,
          ]}>
          <AppIcon ios="plus" android="add" color={theme.accent} size={18} />
          <ThemedText type="smallBold" style={{ color: theme.accent }}>
            {busy ? 'Открываем файлы…' : 'Добавить'}
          </ThemedText>
        </Pressable>
      </ElevatedSurface>
    </ThemedView>
  );
}

function FileRow({
  file,
  progress,
  hairline,
  showDivider,
  onOpen,
  onDelete,
}: {
  file: MaterialFile;
  progress?: ReadingProgress;
  hairline: string;
  showDivider: boolean;
  onOpen: () => void;
  onDelete: () => void;
}) {
  const theme = useTheme();
  const size = formatFileSize(file.size);
  const progressLabel =
    progress && hasReadingProgress(progress)
      ? progress.totalPages > 0 && progress.page > 0
        ? `стр. ${progress.page} из ${progress.totalPages} · ${readingProgressPercent(progress)}%`
        : `прочитано ${readingProgressPercent(progress)}%`
      : progress && progress.totalPages > 0 && progress.page >= progress.totalPages
        ? 'прочитано'
        : '';
  const meta = [file.extension.toUpperCase(), size, progressLabel].filter(Boolean).join(' · ');
  const icon = materialIcon(file.extension);

  return (
    <ThemedView
      style={[
        styles.fileRow,
        showDivider && { borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: hairline },
      ]}>
      <Pressable onPress={onOpen} style={({ pressed }) => [styles.fileMain, pressed && styles.pressed]}>
        <ThemedView style={[styles.fileIcon, { backgroundColor: theme.backgroundSelected }]}>
          <AppIcon ios={icon.ios} android={icon.android} color={theme.accent} size={18} />
        </ThemedView>
        <ThemedView style={styles.fileText}>
          <ThemedText type="smallBold" numberOfLines={2}>
            {materialTitle(file.name, file.extension)}
          </ThemedText>
          <ThemedText type="small" themeColor="textSecondary">
            {meta}
          </ThemedText>
          {progress && readingProgressPercent(progress) > 0 ? (
            <ThemedView style={[styles.progressTrack, { backgroundColor: theme.backgroundSelected }]}>
              <ThemedView
                style={[
                  styles.progressFill,
                  {
                    backgroundColor: theme.accent,
                    width: `${Math.min(100, readingProgressPercent(progress))}%`,
                  },
                ]}
              />
            </ThemedView>
          ) : null}
        </ThemedView>
      </Pressable>
      <Pressable onPress={onDelete} hitSlop={10} style={({ pressed }) => pressed && styles.pressed}>
        <AppIcon ios="trash" android="delete" color={theme.textSecondary} size={18} />
      </Pressable>
    </ThemedView>
  );
}

function AddButton({
  label,
  icon,
  busy,
  onPress,
}: {
  label: string;
  icon: { ios: string; android: string };
  busy: boolean;
  onPress: () => void;
}) {
  const theme = useTheme();
  const hairline = surfaceHairline(useColorScheme());

  return (
    <Pressable
      onPress={onPress}
      disabled={busy}
      style={({ pressed }) => [
        styles.addButton,
        { borderColor: hairline, backgroundColor: theme.backgroundElement },
        pressed && styles.pressed,
        busy && styles.busy,
      ]}>
      <AppIcon ios={icon.ios} android={icon.android} color={theme.accent} size={16} />
      <ThemedText type="smallBold">{label}</ThemedText>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  block: {
    gap: Spacing.two,
    marginTop: Spacing.one,
    backgroundColor: 'transparent',
  },
  header: {
    flexDirection: 'row',
    alignItems: 'baseline',
    justifyContent: 'space-between',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  title: {
    fontSize: 20,
    lineHeight: 26,
    fontWeight: '700',
    letterSpacing: -0.25,
  },
  empty: {
    padding: Spacing.four,
    alignItems: 'center',
    gap: Spacing.two,
  },
  emptyIcon: {
    width: 48,
    height: 48,
    borderRadius: 24,
    alignItems: 'center',
    justifyContent: 'center',
  },
  emptyHint: {
    textAlign: 'center',
    maxWidth: 300,
    lineHeight: 20,
  },
  addRow: {
    flexDirection: 'row',
    gap: Spacing.two,
    marginTop: Spacing.one,
    backgroundColor: 'transparent',
  },
  addButton: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingHorizontal: Spacing.three,
    paddingVertical: Spacing.two,
    borderRadius: 999,
    borderWidth: StyleSheet.hairlineWidth,
  },
  kindBlock: {
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  list: {
    paddingHorizontal: Spacing.three,
  },
  fileRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    backgroundColor: 'transparent',
  },
  fileMain: {
    flex: 1,
    minWidth: 0,
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
  },
  fileIcon: {
    width: 36,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
  },
  fileText: {
    flex: 1,
    minWidth: 0,
    gap: 2,
    backgroundColor: 'transparent',
  },
  addLine: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.two,
    paddingVertical: Spacing.three,
    borderTopWidth: StyleSheet.hairlineWidth,
  },
  ghostAdd: {
    alignSelf: 'flex-start',
    flexDirection: 'row',
    alignItems: 'center',
    gap: Spacing.one,
    paddingVertical: Spacing.one,
    backgroundColor: 'transparent',
  },
  progressTrack: {
    height: 3,
    borderRadius: 999,
    overflow: 'hidden',
    marginTop: 4,
    backgroundColor: 'transparent',
  },
  progressFill: {
    height: '100%',
    borderRadius: 999,
  },
  pressed: {
    opacity: 0.82,
  },
  busy: {
    opacity: 0.55,
  },
});
