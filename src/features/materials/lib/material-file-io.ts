import { Directory, File, Paths } from 'expo-file-system';
import * as FileSystem from 'expo-file-system/legacy';

export function materialsDirectory(): Directory {
  const directory = new Directory(Paths.document, 'materials');
  if (!directory.exists) {
    directory.create({ idempotent: true, intermediates: true });
  }
  return directory;
}

function normalizeLocalUri(uri: string): string | null {
  const trimmed = uri.trim();
  if (!trimmed) {
    return null;
  }
  if (trimmed.startsWith('content://')) {
    return trimmed;
  }
  if (trimmed.startsWith('file://')) {
    const path = trimmed.slice('file://'.length);
    if (!path || path === '/') {
      return null;
    }
    return `file://${path.startsWith('/') ? '' : '/'}${path}`;
  }
  if (trimmed.startsWith('/')) {
    return `file://${trimmed}`;
  }
  return trimmed;
}

async function readViaFetch(uri: string): Promise<Uint8Array | null> {
  try {
    const response = await fetch(uri);
    if (!response.ok) {
      return null;
    }
    const buffer = await response.arrayBuffer();
    if (buffer.byteLength === 0) {
      return null;
    }
    return new Uint8Array(buffer);
  } catch {
    return null;
  }
}

async function readViaLegacyBase64(uri: string): Promise<Uint8Array> {
  const base64 = await FileSystem.readAsStringAsync(uri, {
    encoding: FileSystem.EncodingType.Base64,
  });
  const binary = atob(base64);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

/** Reads picker cache, content:// URIs, and persisted app files. */
export async function readUriBytes(uri: string): Promise<Uint8Array> {
  const normalized = normalizeLocalUri(uri);
  if (!normalized) {
    throw new Error('Некорректный путь к файлу');
  }

  try {
    const file = new File(normalized);
    if (file.exists && file.size > 0) {
      const buffer = await file.arrayBuffer();
      if (buffer.byteLength > 0) {
        return new Uint8Array(buffer);
      }
    }
  } catch {
    // try other strategies below
  }

  const fetched = await readViaFetch(normalized);
  if (fetched) {
    return fetched;
  }

  const info = await FileSystem.getInfoAsync(normalized);
  if (!info.exists || (info.size ?? 0) === 0) {
    throw new Error('Файл не найден на устройстве');
  }

  return readViaLegacyBase64(normalized);
}

export async function materialUriExists(uri: string): Promise<boolean> {
  const normalized = normalizeLocalUri(uri);
  if (!normalized) {
    return false;
  }
  try {
    const file = new File(normalized);
    if (file.exists && file.size > 0) {
      return true;
    }
  } catch {
    // continue
  }
  try {
    const info = await FileSystem.getInfoAsync(normalized);
    return info.exists && (info.size ?? 0) > 0;
  } catch {
    return false;
  }
}

export async function persistPickedFile(
  sourceUri: string,
  id: string,
  extension: string,
  maxBytes: number,
): Promise<{ uri: string; size: number }> {
  const source = normalizeLocalUri(sourceUri);
  if (!source) {
    throw new Error('Не удалось получить доступ к выбранному файлу');
  }

  const destination = new File(materialsDirectory(), `${id}.${extension}`);
  if (!destination.exists) {
    destination.create({ overwrite: true, intermediates: true });
  }
  const destUri = destination.uri;
  const normalizedDest = normalizeLocalUri(destUri);
  if (!normalizedDest) {
    throw new Error('Не удалось подготовить файл в памяти приложения');
  }

  try {
    await FileSystem.copyAsync({ from: source, to: normalizedDest });
    const copied = new File(normalizedDest);
    if (copied.exists && copied.size > 0) {
      const size = copied.size;
      if (size > maxBytes) {
        copied.delete();
        throw new Error('file_too_large');
      }
      return { uri: normalizedDest, size };
    }
  } catch (error) {
    if (error instanceof Error && error.message === 'file_too_large') {
      throw error;
    }
    // Fall through — copyAsync often fails on some content:// URIs.
  }

  const bytes = await readUriBytes(source);
  if (bytes.length === 0) {
    throw new Error('Файл пустой или недоступен');
  }
  if (bytes.length > maxBytes) {
    throw new Error('file_too_large');
  }

  await destination.write(bytes);
  if (!destination.exists || destination.size === 0) {
    throw new Error('Не удалось сохранить файл в память приложения');
  }

  return { uri: normalizedDest, size: bytes.length };
}