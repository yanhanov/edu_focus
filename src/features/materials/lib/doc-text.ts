const FREESECT = -1;

const CYRILLIC_LANGUAGE_IDS = new Set([0x0419, 0x0422, 0x0423, 0x0402, 0x0444]);
const WESTERN_LANGUAGE_IDS = new Set([
  0x0409, 0x0809, 0x0c09, 0x1009, 0x1409, 0x1809, 0x0407, 0x040c, 0x0410, 0x040a,
]);

type DirectoryEntry = {
  name: string;
  type: number;
  start: number;
  size: number;
};

function readInt16(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getInt16(offset, true);
}

function readInt32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getInt32(offset, true);
}

function readUint16(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint16(offset, true);
}

function readUint32(bytes: Uint8Array, offset: number): number {
  return new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength).getUint32(offset, true);
}

function isOle(bytes: Uint8Array): boolean {
  return (
    bytes.length > 512 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0 &&
    bytes[4] === 0xa1 &&
    bytes[5] === 0xb1 &&
    bytes[6] === 0x1a &&
    bytes[7] === 0xe1
  );
}

function sectorOffset(sector: number, sectorSize: number): number {
  return (sector + 1) * sectorSize;
}

function readSectorChain(
  bytes: Uint8Array,
  start: number,
  fat: Int32Array,
  sectorSize: number,
  maxSectors: number,
): Uint8Array {
  const chunks: Uint8Array[] = [];
  let sector = start;
  const seen = new Set<number>();
  while (sector >= 0 && chunks.length < maxSectors) {
    if (seen.has(sector)) {
      break;
    }
    seen.add(sector);
    const offset = sectorOffset(sector, sectorSize);
    if (offset < 0 || offset + sectorSize > bytes.length) {
      break;
    }
    chunks.push(bytes.subarray(offset, offset + sectorSize));
    const next = fat[sector];
    if (next === undefined || next === sector) {
      break;
    }
    sector = next;
  }
  const out = new Uint8Array(chunks.length * sectorSize);
  chunks.forEach((chunk, index) => out.set(chunk, index * sectorSize));
  return out;
}

function sliceChain(chain: Uint8Array, size: number): Uint8Array<ArrayBuffer> {
  if (size <= 0) {
    return new Uint8Array();
  }
  const length = Math.min(size, chain.length);
  const copy = new Uint8Array(length);
  copy.set(chain.subarray(0, length));
  return copy;
}

function readDirectory(bytes: Uint8Array, sector: number, fat: Int32Array, sectorSize: number): DirectoryEntry[] {
  const raw = readSectorChain(bytes, sector, fat, sectorSize, 64);
  const entries: DirectoryEntry[] = [];
  for (let offset = 0; offset + 128 <= raw.length; offset += 128) {
    const type = raw[offset + 66] ?? 0;
    if (type !== 1 && type !== 2 && type !== 5) {
      continue;
    }
    const nameBytes = Math.max(0, readUint16(raw, offset + 64) - 2);
    const name = new TextDecoder('utf-16le')
      .decode(raw.subarray(offset, offset + Math.min(nameBytes, 64)))
      .replace(/\u0000/g, '');
    entries.push({
      name,
      type,
      start: readInt32(raw, offset + 116),
      size: Math.max(0, readInt32(raw, offset + 120)),
    });
  }
  return entries;
}

function readMiniStream(
  miniStream: Uint8Array,
  start: number,
  miniFat: Int32Array,
  miniSize: number,
  size: number,
): Uint8Array {
  const out = new Uint8Array(size);
  let sector = start;
  let written = 0;
  const seen = new Set<number>();
  while (written < size && sector >= 0) {
    if (seen.has(sector)) {
      break;
    }
    seen.add(sector);
    const offset = sector * miniSize;
    if (offset >= miniStream.length) {
      break;
    }
    const take = Math.min(miniSize, size - written, miniStream.length - offset);
    out.set(miniStream.subarray(offset, offset + take), written);
    written += take;
    const next = miniFat[sector];
    if (next === undefined || next === sector) {
      break;
    }
    sector = next;
  }
  return out;
}

function readStreams(bytes: Uint8Array): Map<string, Uint8Array> {
  const sectorShift = readInt16(bytes, 0x1e);
  const miniShift = readInt16(bytes, 0x20);
  const sectorSize = 1 << sectorShift;
  const miniSize = 1 << miniShift;
  const fatCount = readInt32(bytes, 0x2c);
  const directoryStart = readInt32(bytes, 0x30);
  const miniCutoff = readInt32(bytes, 0x38);
  const miniFatStart = readInt32(bytes, 0x3c);
  const miniFatCount = readInt32(bytes, 0x40);

  if (sectorSize !== 512 && sectorSize !== 4096) {
    throw new Error('Файл DOC повреждён');
  }

  const fatSectors: number[] = [];
  for (let index = 0; index < Math.min(fatCount, 109); index += 1) {
    fatSectors.push(readInt32(bytes, 0x4c + index * 4));
  }
  const entriesPerSector = sectorSize / 4;
  const fat = new Int32Array(fatSectors.length * entriesPerSector);
  fat.fill(FREESECT);
  fatSectors.forEach((sector, index) => {
    if (sector < 0) {
      return;
    }
    const offset = sectorOffset(sector, sectorSize);
    for (let entry = 0; entry < entriesPerSector; entry += 1) {
      fat[index * entriesPerSector + entry] = readInt32(bytes, offset + entry * 4);
    }
  });

  const directory = readDirectory(bytes, directoryStart, fat, sectorSize);
  const root = directory.find((entry) => entry.type === 5);
  const streams = new Map<string, Uint8Array>();
  if (!root) {
    return streams;
  }

  let miniFat = new Int32Array();
  let miniStream = new Uint8Array();
  if (miniFatCount > 0 && miniFatStart >= 0) {
    const miniFatSectors = readSectorChain(bytes, miniFatStart, fat, sectorSize, miniFatCount);
    miniFat = new Int32Array(miniFatSectors.length / 4);
    for (let index = 0; index < miniFat.length; index += 1) {
      miniFat[index] = readInt32(miniFatSectors, index * 4);
    }
    const rootChain = readSectorChain(bytes, root.start, fat, sectorSize, 4096);
    miniStream = sliceChain(rootChain, root.size);
  }

  for (const entry of directory) {
    if (entry.type !== 2 || !entry.name) {
      continue;
    }
    const data =
      entry.size < miniCutoff && miniFat.length > 0
        ? readMiniStream(miniStream, entry.start, miniFat, miniSize, entry.size)
        : sliceChain(readSectorChain(bytes, entry.start, fat, sectorSize, 8192), entry.size);
    streams.set(entry.name, data);
  }
  return streams;
}

function cleanupWordText(value: string): string {
  let text = value;
  let changed = true;
  while (changed) {
    changed = false;
    text = text.replace(/\u0013[^\u0013\u0014\u0015]*\u0014?([^\u0013\u0014\u0015]*)\u0015/g, (_match, body: string) => {
      changed = true;
      return body ?? '';
    });
  }
  return text
    .replace(/\u0007/g, '\t')
    .replace(/[\u000a\u000b\u000c\u000d]/g, '\n')
    .replace(/[\u0000-\u0008\u000e-\u001f]/g, '')
    .replace(/[ \t]+\n/g, '\n')
    .replace(/\n{3,}/g, '\n\n')
    .trim();
}

function decodeCompressed(bytes: Uint8Array, cyrillic: boolean): string {
  const encoding = cyrillic ? 'windows-1251' : 'windows-1252';
  try {
    return new TextDecoder(encoding).decode(bytes);
  } catch {
    return new TextDecoder('latin1').decode(bytes);
  }
}

function pieceText(word: Uint8Array, table: Uint8Array, cyrillic: boolean): string {
  if (table.length < 5 || word.length < 0x1a6) {
    return '';
  }
  let position = readUint32(word, 0x01a2);
  if (position >= table.length) {
    return '';
  }
  while (position < table.length && table[position] === 1) {
    if (position + 3 > table.length) {
      return '';
    }
    const skip = readUint16(table, position + 1);
    position += 3 + skip;
  }
  if (table[position] !== 2 || position + 5 > table.length) {
    return '';
  }
  const pieceTableSize = readUint32(table, position + 1);
  const pieces = Math.floor((pieceTableSize - 4) / 12);
  if (pieces <= 0 || pieces > 100_000) {
    return '';
  }
  const tableStart = position + 5;
  const ccpText = readUint32(word, 0x004c);
  let text = '';
  for (let index = 0; index < pieces; index += 1) {
    const startCp = readUint32(table, tableStart + index * 4);
    const endCp = readUint32(table, tableStart + (index + 1) * 4);
    const count = endCp - startCp;
    if (count <= 0 || count > 5_000_000) {
      continue;
    }
    const descriptor = tableStart + (pieces + 1) * 4 + index * 8 + 2;
    if (descriptor + 4 > table.length) {
      break;
    }
    let filePosition = readUint32(table, descriptor);
    const unicode = (filePosition & 0x40000000) === 0;
    if (!unicode) {
      filePosition = Math.floor((filePosition & 0x3fffffff) / 2);
    }
    const byteLength = count * (unicode ? 2 : 1);
    const slice = word.subarray(filePosition, filePosition + byteLength);
    text += unicode
      ? new TextDecoder('utf-16le').decode(slice)
      : decodeCompressed(slice, cyrillic);
    if (ccpText > 0 && text.length >= ccpText) {
      return text.slice(0, ccpText);
    }
  }
  return ccpText > 0 ? text.slice(0, ccpText) : text;
}

function isReadable(code: number): boolean {
  return (
    code === 0x09 ||
    code === 0x20 ||
    (code >= 0x21 && code <= 0x7e) ||
    (code >= 0x00a0 && code <= 0x024f) ||
    (code >= 0x0400 && code <= 0x04ff)
  );
}

function scanUtf16(word: Uint8Array): string {
  const parts: string[] = [];
  let current = '';
  const flush = () => {
    if (current.replace(/\s/g, '').length >= 24) {
      parts.push(current.trim());
    }
    current = '';
  };
  const start = Math.min(0x200, word.length);
  for (let offset = start; offset + 1 < word.length; offset += 2) {
    const code = word[offset]! | ((word[offset + 1] ?? 0) << 8);
    if (isReadable(code)) {
      current += String.fromCharCode(code);
      continue;
    }
    if (code === 0x0d || code === 0x0a || code === 0x0b || code === 0x07) {
      current += '\n';
      continue;
    }
    flush();
  }
  flush();
  return parts.join('\n\n');
}

function readableLength(value: string): number {
  return value.replace(/\s/g, '').length;
}

/** Plain text of a legacy Word .doc file. Formatting and images are not preserved. */
export function extractDocText(bytes: Uint8Array): string {
  if (!isOle(bytes)) {
    throw new Error('Это не файл DOC');
  }
  const streams = readStreams(bytes);
  const word = streams.get('WordDocument');
  if (!word || word.length < 0x20) {
    throw new Error('В файле нет текста Word');
  }
  const magic = readUint16(word, 0);
  if (magic !== 0xa5ec) {
    throw new Error('Этот DOC слишком старый или повреждён');
  }
  const flags = readUint16(word, 0x0a);
  if ((flags & 0x0100) !== 0 || (flags & 0x8000) !== 0) {
    throw new Error('Документ защищён паролем');
  }
  const table = streams.get((flags & 0x0200) !== 0 ? '1Table' : '0Table');
  const language = readUint16(word, 0x06);
  const cyrillic = CYRILLIC_LANGUAGE_IDS.has(language) || !WESTERN_LANGUAGE_IDS.has(language);
  const fromPieces = table ? cleanupWordText(pieceText(word, table, cyrillic)) : '';
  if (readableLength(fromPieces) >= 8) {
    return fromPieces;
  }
  const scanned = cleanupWordText(scanUtf16(word));
  if (readableLength(scanned) > readableLength(fromPieces)) {
    return scanned;
  }
  return fromPieces;
}
