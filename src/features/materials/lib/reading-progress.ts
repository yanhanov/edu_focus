/**
 * Pure reading-progress shape shared by the native screen (AsyncStorage)
 * and the DOM document viewer. Keep this module free of React Native
 * imports so it can run inside the WebView.
 */
export type ReadingProgress = {
  /** 1-based page for paged documents (PDF / Word), 0 when not paged yet. */
  page: number;
  totalPages: number;
  /** Zoom relative to "fit to width" (1 = fit). 0 = not set. */
  zoomRatio: number;
  /** Active Excel sheet. */
  sheetIndex: number;
  /** Vertical scroll fraction 0..1 for non-paged content. */
  scrollRatio: number;
  updatedAt: number;
};

export const EMPTY_READING_PROGRESS: ReadingProgress = {
  page: 0,
  totalPages: 0,
  zoomRatio: 0,
  sheetIndex: 0,
  scrollRatio: 0,
  updatedAt: 0,
};

function num(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value) ? value : fallback;
}

export function normalizeReadingProgress(value: unknown): ReadingProgress {
  if (!value || typeof value !== 'object') {
    return { ...EMPTY_READING_PROGRESS };
  }
  const raw = value as Partial<ReadingProgress>;
  const totalPages = Math.max(0, Math.floor(num(raw.totalPages, 0)));
  const page = Math.min(
    totalPages > 0 ? totalPages : Number.MAX_SAFE_INTEGER,
    Math.max(0, Math.floor(num(raw.page, 0))),
  );
  return {
    page,
    totalPages,
    zoomRatio: Math.min(3, Math.max(0, num(raw.zoomRatio, 0))),
    sheetIndex: Math.max(0, Math.floor(num(raw.sheetIndex, 0))),
    scrollRatio: Math.min(1, Math.max(0, num(raw.scrollRatio, 0))),
    updatedAt: Math.max(0, num(raw.updatedAt, 0)),
  };
}

export function parseReadingProgress(json: string): ReadingProgress | null {
  try {
    return normalizeReadingProgress(JSON.parse(json) as unknown);
  } catch {
    return null;
  }
}

export function serializeReadingProgress(progress: ReadingProgress): string {
  return JSON.stringify(normalizeReadingProgress({ ...progress, updatedAt: Date.now() }));
}

export function clampPage(page: number, totalPages: number): number {
  if (totalPages <= 0) {
    return Math.max(1, Math.floor(page) || 1);
  }
  return Math.min(totalPages, Math.max(1, Math.floor(page) || 1));
}

export function readingProgressPercent(progress: ReadingProgress): number {
  if (progress.totalPages > 0 && progress.page > 0) {
    return Math.round((progress.page / progress.totalPages) * 100);
  }
  if (progress.scrollRatio > 0) {
    return Math.round(progress.scrollRatio * 100);
  }
  return 0;
}

export function hasReadingProgress(progress: ReadingProgress | null | undefined): boolean {
  if (!progress) {
    return false;
  }
  return progress.page > 1 || progress.scrollRatio > 0.02 || progress.sheetIndex > 0;
}

/** Split plain text into A4-like pages for legacy .doc rendering. */
export function paginatePlainText(text: string, charsPerPage = 2600): string[] {
  const paragraphs = text.split(/\n{2,}/);
  const pages: string[] = [];
  let current = '';

  const flush = () => {
    if (current.trim()) {
      pages.push(current.trim());
    }
    current = '';
  };

  for (const raw of paragraphs) {
    const paragraph = raw.trim();
    if (!paragraph) {
      continue;
    }
    if (paragraph.length > charsPerPage) {
      // Long paragraph: break at line / sentence boundaries.
      const chunks = paragraph.split(/(?<=[.!?…])\s+|\n/);
      for (const chunk of chunks) {
        if (current && current.length + chunk.length + 1 > charsPerPage) {
          flush();
        }
        current = current ? `${current} ${chunk}` : chunk;
      }
      current += '\n\n';
      continue;
    }
    if (current && current.length + paragraph.length + 2 > charsPerPage) {
      flush();
    }
    current = current ? `${current}\n\n${paragraph}` : paragraph;
  }
  flush();
  return pages.length > 0 ? pages : [text];
}
