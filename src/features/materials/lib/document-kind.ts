export const DOCUMENT_KINDS = ['pdf', 'docx', 'doc', 'xlsx', 'xls', 'pptx', 'ppt'] as const;

export type DocumentKind = (typeof DOCUMENT_KINDS)[number];

const SAMPLE_HEAD = 256 * 1024;
const SAMPLE_TAIL = 64 * 1024;

function isPdf(bytes: Uint8Array): boolean {
  return bytes.length >= 4 && bytes[0] === 0x25 && bytes[1] === 0x50 && bytes[2] === 0x44 && bytes[3] === 0x46;
}

function isZip(bytes: Uint8Array): boolean {
  return bytes.length >= 2 && bytes[0] === 0x50 && bytes[1] === 0x4b;
}

function isOle(bytes: Uint8Array): boolean {
  return (
    bytes.length >= 8 &&
    bytes[0] === 0xd0 &&
    bytes[1] === 0xcf &&
    bytes[2] === 0x11 &&
    bytes[3] === 0xe0
  );
}

function sample(bytes: Uint8Array): Uint8Array {
  if (bytes.length <= SAMPLE_HEAD + SAMPLE_TAIL) {
    return bytes;
  }
  const head = bytes.subarray(0, SAMPLE_HEAD);
  const tail = bytes.subarray(bytes.length - SAMPLE_TAIL);
  const out = new Uint8Array(head.length + tail.length);
  out.set(head);
  out.set(tail, head.length);
  return out;
}

function containsBytes(haystack: Uint8Array, needle: Uint8Array): boolean {
  if (needle.length === 0 || needle.length > haystack.length) {
    return false;
  }
  outer: for (let index = 0; index <= haystack.length - needle.length; index += 1) {
    for (let offset = 0; offset < needle.length; offset += 1) {
      if (haystack[index + offset] !== needle[offset]) {
        continue outer;
      }
    }
    return true;
  }
  return false;
}

function asciiBytes(value: string): Uint8Array {
  const bytes = new Uint8Array(value.length);
  for (let index = 0; index < value.length; index += 1) {
    bytes[index] = value.charCodeAt(index) & 0xff;
  }
  return bytes;
}

function utf16LeBytes(value: string): Uint8Array {
  const bytes = new Uint8Array(value.length * 2);
  for (let index = 0; index < value.length; index += 1) {
    const code = value.charCodeAt(index);
    bytes[index * 2] = code & 0xff;
    bytes[index * 2 + 1] = code >> 8;
  }
  return bytes;
}

function sniffOle(bytes: Uint8Array, extension: DocumentKind): DocumentKind {
  const region = bytes.length > SAMPLE_HEAD ? bytes.subarray(0, SAMPLE_HEAD) : bytes;
  if (containsBytes(region, utf16LeBytes('Workbook'))) {
    return 'xls';
  }
  if (containsBytes(region, utf16LeBytes('PowerPoint'))) {
    return 'ppt';
  }
  if (containsBytes(region, utf16LeBytes('WordDocument'))) {
    return 'doc';
  }
  if (extension === 'xls' || extension === 'ppt') {
    return extension;
  }
  return 'doc';
}

function sniffZip(bytes: Uint8Array, extension: DocumentKind): DocumentKind {
  const region = sample(bytes);
  if (containsBytes(region, asciiBytes('xl/workbook'))) {
    return 'xlsx';
  }
  if (containsBytes(region, asciiBytes('ppt/presentation'))) {
    return 'pptx';
  }
  if (containsBytes(region, asciiBytes('word/document'))) {
    return 'docx';
  }
  if (extension === 'xlsx' || extension === 'xls') {
    return 'xlsx';
  }
  if (extension === 'pptx' || extension === 'ppt') {
    return 'pptx';
  }
  if (extension === 'docx' || extension === 'doc') {
    return 'docx';
  }
  return extension;
}

export function sniffDocumentKind(bytes: Uint8Array, extension: DocumentKind): DocumentKind {
  if (isPdf(bytes)) {
    return 'pdf';
  }
  if (isOle(bytes)) {
    return sniffOle(bytes, extension);
  }
  if (isZip(bytes)) {
    return sniffZip(bytes, extension);
  }
  return extension;
}

export function isSpreadsheetKind(kind: DocumentKind): boolean {
  return kind === 'xlsx' || kind === 'xls';
}

export function isSlidesKind(kind: DocumentKind): boolean {
  return kind === 'pptx' || kind === 'ppt';
}
