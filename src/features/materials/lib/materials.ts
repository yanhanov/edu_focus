import AsyncStorage from '@react-native-async-storage/async-storage';
import * as DocumentPicker from 'expo-document-picker';
import { File } from 'expo-file-system';

import { DOCUMENT_KINDS, type DocumentKind } from '@/features/materials/lib/document-kind';
import {
  materialUriExists,
  persistPickedFile,
  readUriBytes,
} from '@/features/materials/lib/material-file-io';
import { deleteReadingState } from '@/features/materials/lib/reading-state';

export type MaterialKind = 'material' | 'guide';
export const MATERIAL_EXTENSIONS = DOCUMENT_KINDS;
export type MaterialExtension = DocumentKind;

export type MaterialFile = {
  id: string;
  subjectKey: string;
  kind: MaterialKind;
  name: string;
  extension: MaterialExtension;
  uri: string;
  size: number;
  addedAt: number;
};

export const MATERIAL_KIND_LABELS: Record<MaterialKind, string> = {
  material: 'Материалы',
  guide: 'Методички',
};

export const MATERIAL_MIME: Record<MaterialExtension, string> = {
  pdf: 'application/pdf',
  doc: 'application/msword',
  docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  xls: 'application/vnd.ms-excel',
  xlsx: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  ppt: 'application/vnd.ms-powerpoint',
  pptx: 'application/vnd.openxmlformats-officedocument.presentationml.presentation',
};

export function materialIcon(extension: MaterialExtension): { ios: string; android: string } {
  if (extension === 'pdf') {
    return { ios: 'doc.richtext', android: 'picture_as_pdf' };
  }
  if (extension === 'xlsx' || extension === 'xls') {
    return { ios: 'tablecells', android: 'table_chart' };
  }
  if (extension === 'pptx' || extension === 'ppt') {
    return { ios: 'rectangle.stack.fill', android: 'slideshow' };
  }
  return { ios: 'doc.text.fill', android: 'description' };
}

export function materialTitle(name: string, extension: MaterialExtension): string {
  const suffix = `.${extension}`;
  if (name.toLowerCase().endsWith(suffix)) {
    const stem = name.slice(0, -suffix.length).trim();
    return stem || name;
  }
  return name;
}

const STORAGE_KEY = 'edu-focus.materials.v1';

/** Max original file size (bytes), not Base64 on disk. */
export const MAX_MATERIAL_BYTES = 120 * 1024 * 1024;

/** Larger files are stored but not inlined into the DOM WebView. */
export const MAX_INLINE_VIEW_BYTES = 48 * 1024 * 1024;
const PICKER_TYPES = [
  MATERIAL_MIME.pdf,
  MATERIAL_MIME.doc,
  MATERIAL_MIME.docx,
  MATERIAL_MIME.xls,
  MATERIAL_MIME.xlsx,
  MATERIAL_MIME.ppt,
  MATERIAL_MIME.pptx,
];

type Listener = () => void;
const listeners = new Set<Listener>();
let cachedFiles: MaterialFile[] | null = null;

function notify() {
  listeners.forEach((listener) => listener());
}

export function subscribeMaterials(listener: Listener): () => void {
  listeners.add(listener);
  return () => {
    listeners.delete(listener);
  };
}

function createMaterialId(): string {
  return `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function isMaterialExtension(value: unknown): value is MaterialExtension {
  return typeof value === 'string' && (MATERIAL_EXTENSIONS as readonly string[]).includes(value);
}

function isMaterialFile(value: unknown): value is MaterialFile {
  if (!value || typeof value !== 'object') {
    return false;
  }
  const file = value as MaterialFile;
  return (
    typeof file.id === 'string' &&
    typeof file.subjectKey === 'string' &&
    (file.kind === 'material' || file.kind === 'guide') &&
    isMaterialExtension(file.extension) &&
    typeof file.uri === 'string' &&
    typeof file.name === 'string'
  );
}

export async function loadMaterials(): Promise<MaterialFile[]> {
  if (cachedFiles) {
    return cachedFiles;
  }
  const raw = await AsyncStorage.getItem(STORAGE_KEY);
  if (!raw) {
    cachedFiles = [];
    return cachedFiles;
  }
  try {
    const parsed = JSON.parse(raw) as unknown;
    const parsedList = Array.isArray(parsed) ? parsed.filter(isMaterialFile) : [];
    const surviving: MaterialFile[] = [];
    for (const file of parsedList) {
      if (await materialUriExists(file.uri)) {
        surviving.push(file);
      }
    }
    cachedFiles = surviving;
    if (surviving.length !== parsedList.length) {
      await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(surviving));
    }
  } catch {
    cachedFiles = [];
  }
  return cachedFiles;
}

async function persistList(files: MaterialFile[]): Promise<void> {
  cachedFiles = files;
  await AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(files));
  notify();
}

export function extensionFromName(name: string, mimeType?: string | null): MaterialExtension | null {
  const fromName = name.split('?')[0]?.split('.').pop()?.toLowerCase();
  if (fromName && isMaterialExtension(fromName)) {
    return fromName;
  }
  if (mimeType === MATERIAL_MIME.pdf) {
    return 'pdf';
  }
  if (mimeType === MATERIAL_MIME.doc || mimeType === 'application/vnd.ms-word') {
    return 'doc';
  }
  if (mimeType === MATERIAL_MIME.docx) {
    return 'docx';
  }
  if (mimeType === MATERIAL_MIME.xlsx) {
    return 'xlsx';
  }
  if (mimeType === MATERIAL_MIME.xls) {
    return 'xls';
  }
  if (mimeType === MATERIAL_MIME.pptx) {
    return 'pptx';
  }
  if (mimeType === MATERIAL_MIME.ppt) {
    return 'ppt';
  }
  return null;
}

function displayName(name: string, extension: MaterialExtension): string {
  const base = name.split(/[/\\]/).pop()?.trim();
  return base || `Документ.${extension}`;
}

async function copyIntoDocuments(
  sourceUri: string,
  extension: MaterialExtension,
): Promise<{ id: string; uri: string; size: number }> {
  const id = createMaterialId();
  let stored: { uri: string; size: number };
  try {
    stored = await persistPickedFile(sourceUri, id, extension, MAX_MATERIAL_BYTES);
  } catch (error) {
    if (error instanceof Error && error.message === 'file_too_large') {
      throw new Error(
        `Файл слишком большой. Лимит — ${formatFileSize(MAX_MATERIAL_BYTES)} (исходный размер, не размер на диске).`,
      );
    }
    throw error;
  }
  if (stored.size > MAX_MATERIAL_BYTES) {
    try {
      const file = new File(stored.uri);
      if (file.exists) {
        file.delete();
      }
    } catch {
      // ignore
    }
    throw new Error(
      `Файл ${formatFileSize(stored.size)} — лимит ${formatFileSize(MAX_MATERIAL_BYTES)}. Сожмите файл или разбейте на части.`,
    );
  }
  return { id, uri: stored.uri, size: stored.size };
}

export type PickedMaterials = {
  saved: MaterialFile[];
  rejected: string[];
};

export async function pickAndSaveMaterials(
  subjectKey: string,
  kind: MaterialKind,
): Promise<PickedMaterials> {
  const result = await DocumentPicker.getDocumentAsync({
    type: PICKER_TYPES,
    multiple: true,
    copyToCacheDirectory: true,
  });
  if (result.canceled || result.assets.length === 0) {
    return { saved: [], rejected: [] };
  }

  const saved: MaterialFile[] = [];
  const rejected: string[] = [];
  for (const asset of result.assets) {
    const extension = extensionFromName(asset.name, asset.mimeType);
    if (!extension) {
      rejected.push(asset.name);
      continue;
    }
    if (typeof asset.size === 'number' && asset.size > MAX_MATERIAL_BYTES) {
      rejected.push(
        `«${displayName(asset.name, extension)}» — ${formatFileSize(asset.size)}, лимит ${formatFileSize(MAX_MATERIAL_BYTES)}`,
      );
      continue;
    }
    try {
      const stored = await copyIntoDocuments(asset.uri, extension);
      saved.push({
        id: stored.id,
        subjectKey,
        kind,
        name: displayName(asset.name, extension),
        extension,
        uri: stored.uri,
        size: stored.size,
        addedAt: Date.now(),
      });
    } catch (error) {
      rejected.push(error instanceof Error ? error.message : asset.name);
    }
  }

  if (saved.length > 0) {
    const current = await loadMaterials();
    await persistList([...current, ...saved]);
  }
  return { saved, rejected };
}

export async function deleteMaterial(id: string): Promise<void> {
  const current = await loadMaterials();
  const target = current.find((file) => file.id === id);
  if (!target) {
    return;
  }
  try {
    const file = new File(target.uri);
    if (file.exists) {
      file.delete();
    }
  } catch {
    // The list entry is still removed if the file is already gone.
  }
  await deleteReadingState(id);
  await persistList(current.filter((file) => file.id !== id));
}

export async function readMaterialBytes(uri: string): Promise<Uint8Array> {
  if (!(await materialUriExists(uri))) {
    throw new Error('Файл не найден на устройстве. Удалите запись и добавьте документ снова.');
  }
  const bytes = await readUriBytes(uri);
  if (bytes.length === 0) {
    throw new Error('Файл пустой');
  }
  return bytes;
}

export function compareMaterials(a: MaterialFile, b: MaterialFile): number {
  if (a.kind !== b.kind) {
    return a.kind === 'material' ? -1 : 1;
  }
  return a.addedAt - b.addedAt;
}

export function formatFileSize(size: number): string {
  if (size <= 0) {
    return '';
  }
  if (size < 1024) {
    return `${size} Б`;
  }
  if (size < 1024 * 1024) {
    return `${Math.max(1, Math.round(size / 1024))} КБ`;
  }
  const megabytes = size / (1024 * 1024);
  return `${megabytes >= 10 ? Math.round(megabytes) : megabytes.toFixed(1)} МБ`;
}

export function documentsLabel(count: number): string {
  const mod10 = count % 10;
  const mod100 = count % 100;
  if (mod10 === 1 && mod100 !== 11) {
    return `${count} документ`;
  }
  if (mod10 >= 2 && mod10 <= 4 && (mod100 < 12 || mod100 > 14)) {
    return `${count} документа`;
  }
  return `${count} документов`;
}

