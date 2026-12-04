/** Legacy .ppt (binary): readable UTF-16 text chunks, slide breaks unknown. */
export function extractPptText(bytes: Uint8Array): string {
  const parts: string[] = [];
  let current = '';
  const flush = () => {
    if (current.replace(/\s/g, '').length >= 24) {
      parts.push(current.trim());
    }
    current = '';
  };
  for (let offset = 0; offset + 1 < bytes.length; offset += 2) {
    const code = bytes[offset]! | ((bytes[offset + 1] ?? 0) << 8);
    const readable =
      code === 0x09 ||
      code === 0x20 ||
      (code >= 0x21 && code <= 0x7e) ||
      (code >= 0x00a0 && code <= 0x024f) ||
      (code >= 0x0400 && code <= 0x04ff);
    if (readable) {
      current += String.fromCharCode(code);
    } else if (code === 0x0d || code === 0x0a || code === 0x0b) {
      current += '\n';
    } else {
      flush();
    }
  }
  flush();
  return parts.join('\n\n');
}
