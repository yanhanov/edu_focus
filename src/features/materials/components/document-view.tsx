"use dom";

import { renderAsync } from "docx-preview";
import { useEffect, useRef, useState } from "react";

import { extractDocText } from "@/features/materials/lib/doc-text";
import { extractPptText } from "@/features/materials/lib/slides-preview";
import {
  isSpreadsheetKind,
  sniffDocumentKind,
  type DocumentKind,
} from "@/features/materials/lib/document-kind";
import {
  buildExcelPreview,
  type ExcelPreview,
} from "@/features/materials/lib/excel-preview";
import {
  clampPage,
  hasReadingProgress,
  paginatePlainText,
  parseReadingProgress,
  serializeReadingProgress,
  type ReadingProgress,
} from "@/features/materials/lib/reading-progress";

type PdfPage = {
  getViewport: (params: { scale: number }) => { width: number; height: number };
  render: (params: {
    canvas: HTMLCanvasElement;
    canvasContext: CanvasRenderingContext2D;
    viewport: { width: number; height: number };
  }) => { promise: Promise<void> };
};

type PdfDocument = {
  numPages: number;
  getPage: (pageNumber: number) => Promise<PdfPage>;
  destroy: () => Promise<void> | void;
};

export type DocumentViewProps = {
  base64: string;
  extension: DocumentKind;
  scheme: "light" | "dark";
  accent: string;
  onAccent: string;
  /** Saved position to restore on open (0 = none). */
  initialPage?: number;
  initialZoomRatio?: number;
  initialSheetIndex?: number;
  initialScrollRatio?: number;
  /** Native action: persist reading progress (JSON of ReadingProgress). */
  onProgress?: (json: string) => Promise<void>;
  onError?: () => Promise<void>;
  dom?: import("expo/dom").DOMProps;
};

type Kind = DocumentKind | "";

const MIN_ZOOM_RATIO = 0.6;
const MAX_ZOOM_RATIO = 3;
/** A4 at 96 dpi. */
const A4 = { width: 794, height: 1123 };

function base64ToBytes(value: string): Uint8Array {
  const binary = atob(value);
  const bytes = new Uint8Array(binary.length);
  for (let index = 0; index < binary.length; index += 1) {
    bytes[index] = binary.charCodeAt(index);
  }
  return bytes;
}

function distance(touches: TouchList): number {
  const dx = (touches[0]?.clientX ?? 0) - (touches[1]?.clientX ?? 0);
  const dy = (touches[0]?.clientY ?? 0) - (touches[1]?.clientY ?? 0);
  return Math.hypot(dx, dy);
}

export default function DocumentView({
  base64,
  extension,
  scheme,
  accent,
  onAccent,
  initialPage = 0,
  initialZoomRatio = 0,
  initialSheetIndex = 0,
  initialScrollRatio = 0,
  onProgress,
  onError,
}: DocumentViewProps) {
  const scrollRef = useRef<HTMLDivElement>(null);
  const sizeRef = useRef<HTMLDivElement>(null);
  const zoomWrapRef = useRef<HTMLDivElement>(null);
  const stageRef = useRef<HTMLDivElement>(null);

  const onProgressRef = useRef(onProgress);
  const onErrorRef = useRef(onError);
  const initialRef = useRef({
    initialPage,
    initialZoomRatio,
    initialSheetIndex,
    initialScrollRatio,
  });
  const zoomRef = useRef(1);
  const fitRef = useRef(1);
  const kindRef = useRef<Kind>("");
  const pageElsRef = useRef<HTMLElement[]>([]);
  const currentPageRef = useRef(0);
  const totalPagesRef = useRef(0);
  const sheetIndexRef = useRef(0);
  const restoredRef = useRef(false);
  const saveTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const lastSavedRef = useRef("");

  const [zoomLabel, setZoomLabel] = useState("100%");
  const [status, setStatus] = useState("Открываем…");
  const [error, setError] = useState("");
  const [docHint, setDocHint] = useState("");
  const [excel, setExcel] = useState<ExcelPreview | null>(null);
  const [sheetIndex, setSheetIndex] = useState(0);
  const [kindState, setKindState] = useState<Kind>("");
  const [currentPage, setCurrentPageState] = useState(0);
  const [totalPages, setTotalPagesState] = useState(0);
  const [progressPct, setProgressPct] = useState(0);
  const [editingPage, setEditingPage] = useState(false);
  const [pageInput, setPageInput] = useState("");
  const dark = scheme === "dark";
  const gutter = dark ? "#141415" : "#e9e9ed";
  const ink = dark ? "#f5f5f7" : "#1d1d1f";
  const muted = dark ? "#a7abb3" : "#60646c";
  const pill = dark ? "rgba(34,34,37,0.96)" : "rgba(255,255,255,0.97)";
  const line = dark ? "rgba(255,255,255,0.14)" : "rgba(0,0,0,0.09)";
  const activeSheet = excel?.sheets[sheetIndex] ?? excel?.sheets[0] ?? null;
  const paged = totalPages > 0 && kindState !== "xlsx" && kindState !== "xls";

  useEffect(() => {
    onProgressRef.current = onProgress;
  }, [onProgress]);
  useEffect(() => {
    onErrorRef.current = onError;
  }, [onError]);

  /* ---------- progress persistence ---------- */

  const buildProgress = (): ReadingProgress => {
    const scroll = scrollRef.current;
    const maxScroll = scroll
      ? Math.max(0, scroll.scrollHeight - scroll.clientHeight)
      : 0;
    return {
      page: currentPageRef.current,
      totalPages: totalPagesRef.current,
      zoomRatio: fitRef.current > 0 ? zoomRef.current / fitRef.current : 1,
      sheetIndex: sheetIndexRef.current,
      scrollRatio:
        maxScroll > 0 && scroll ? Math.min(1, scroll.scrollTop / maxScroll) : 0,
      updatedAt: Date.now(),
    };
  };

  const emitSave = () => {
    if (!restoredRef.current || !onProgressRef.current) {
      return;
    }
    const json = serializeReadingProgress(buildProgress());
    if (json === lastSavedRef.current) {
      return;
    }
    lastSavedRef.current = json;
    void onProgressRef.current(json).catch(() => {});
  };

  const scheduleSave = () => {
    if (saveTimerRef.current) {
      clearTimeout(saveTimerRef.current);
    }
    saveTimerRef.current = setTimeout(emitSave, 450);
  };

  const setCurrentPage = (page: number) => {
    currentPageRef.current = page;
    setCurrentPageState(page);
    if (totalPagesRef.current > 0) {
      setProgressPct(Math.round((page / totalPagesRef.current) * 100));
    }
    scheduleSave();
  };

  const setTotalPages = (total: number) => {
    totalPagesRef.current = total;
    setTotalPagesState(total);
  };

  /* ---------- zoom / navigation (stable, ref-driven) ---------- */

  /** Size the scrollable spacer to the *scaled* content, so both axes scroll fully. */
  const syncScaledSize = () => {
    const wrap = zoomWrapRef.current;
    const spacer = sizeRef.current;
    if (!wrap || !spacer) {
      return;
    }
    const zoom = zoomRef.current || 1;
    spacer.style.width = `${Math.ceil(wrap.offsetWidth * zoom)}px`;
    spacer.style.height = `${Math.ceil(wrap.offsetHeight * zoom)}px`;
  };

  const applyZoom = (next: number) => {
    const scroll = scrollRef.current;
    const fit = fitRef.current || 1;
    const clamped = Math.min(
      fit * MAX_ZOOM_RATIO,
      Math.max(fit * MIN_ZOOM_RATIO, next),
    );
    const previous = zoomRef.current || 1;
    const factor = clamped / previous;
    // Content point currently under the viewport centre — keep it centred
    // after zooming, on both axes (this is what makes ←/→ panning feel right).
    const centerX = scroll ? scroll.scrollLeft + scroll.clientWidth / 2 : 0;
    const centerY = scroll ? scroll.scrollTop + scroll.clientHeight / 2 : 0;
    zoomRef.current = clamped;
    if (zoomWrapRef.current) {
      zoomWrapRef.current.style.transform = `scale(${clamped})`;
    }
    syncScaledSize();
    setZoomLabel(`${Math.round((clamped / fit) * 100)}%`);
    if (scroll && factor !== 1) {
      scroll.scrollLeft = Math.max(0, centerX * factor - scroll.clientWidth / 2);
      scroll.scrollTop = Math.max(0, centerY * factor - scroll.clientHeight / 2);
    }
    scheduleSave();
  };

  const fitTo = (pageWidth: number) => {
    const scroll = scrollRef.current;
    if (!scroll) {
      return;
    }
    const available = Math.max(1, scroll.clientWidth - 32);
    const fit = pageWidth > 0 ? Math.min(1, available / pageWidth) : 1;
    fitRef.current = fit;
    const savedRatio = initialRef.current.initialZoomRatio;
    applyZoom(savedRatio > 0 ? fit * savedRatio : fit);
  };

  const goToPage = (raw: number) => {
    const scroll = scrollRef.current;
    const page = clampPage(raw, totalPagesRef.current);
    const el = pageElsRef.current[page - 1];
    if (!scroll || !el) {
      return;
    }
    const top =
      scroll.scrollTop +
      (el.getBoundingClientRect().top - scroll.getBoundingClientRect().top) -
      12;
    scroll.scrollTo({ top: Math.max(0, top), behavior: "auto" });
    setCurrentPage(page);
    setEditingPage(false);
  };

  const markerTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  /** Briefly highlight the exact page / spot the reader left off. No banner, no buttons. */
  const markRestoredPlace = () => {
    const scroll = scrollRef.current;
    if (!scroll) {
      return;
    }
    if (markerTimerRef.current) {
      clearTimeout(markerTimerRef.current);
    }
    document.querySelectorAll(".resume-marker, .resume-pill").forEach((node) => node.remove());
    pageElsRef.current.forEach((el) => el.classList.remove("resume-flash"));

    const page = clampPage(initialRef.current.initialPage || currentPageRef.current, totalPagesRef.current);
    const el = totalPagesRef.current > 0 ? pageElsRef.current[page - 1] : undefined;
    if (el) {
      el.classList.add("resume-flash");
      const marker = document.createElement("span");
      marker.className = "resume-marker";
      marker.textContent = "Вы остановились здесь";
      el.append(marker);
      markerTimerRef.current = setTimeout(() => {
        el.classList.remove("resume-flash");
        marker.remove();
      }, 5000);
      return;
    }
    // Non-paged (Excel): pill at the top edge of the restored viewport.
    const host = scroll.parentElement;
    if (host) {
      const pillEl = document.createElement("div");
      pillEl.className = "resume-pill";
      pillEl.textContent = "Вы остановились здесь";
      pillEl.style.top = `${scroll.offsetTop + 10}px`;
      host.append(pillEl);
      markerTimerRef.current = setTimeout(() => pillEl.remove(), 5000);
    }
  };

  /** Restore saved page / scroll after content is laid out. */
  const restorePosition = () => {
    const saved = initialRef.current;
    const has = hasReadingProgress(
      parseReadingProgress(
        JSON.stringify({
          page: saved.initialPage,
          totalPages: totalPagesRef.current,
          scrollRatio: saved.initialScrollRatio,
          sheetIndex: saved.initialSheetIndex,
        }),
      ),
    );
    requestAnimationFrame(() => {
      setTimeout(() => {
        if (totalPagesRef.current > 0 && saved.initialPage > 1) {
          goToPage(saved.initialPage);
        } else if (saved.initialScrollRatio > 0.02 && scrollRef.current) {
          const scroll = scrollRef.current;
          scroll.scrollTop =
            saved.initialScrollRatio *
            Math.max(0, scroll.scrollHeight - scroll.clientHeight);
        }
        restoredRef.current = true;
        if (has) {
          markRestoredPlace();
        }
        emitSave();
      }, 60);
    });
  };

  /* ---------- scroll tracking + pinch (mounted once) ---------- */

  useEffect(() => {
    const scroll = scrollRef.current;
    if (!scroll) {
      return undefined;
    }
    let raf = 0;
    let pinchStart = 0;
    let pinchZoom = 1;

    const onScroll = () => {
      cancelAnimationFrame(raf);
      raf = requestAnimationFrame(() => {
        const els = pageElsRef.current;
        if (els.length > 0) {
          const threshold = scroll.getBoundingClientRect().top + 28;
          let current = 1;
          els.forEach((el, index) => {
            if (el.getBoundingClientRect().top <= threshold) {
              current = index + 1;
            }
          });
          if (current !== currentPageRef.current) {
            setCurrentPage(current);
          } else {
            scheduleSave();
          }
        } else {
          const max = Math.max(0, scroll.scrollHeight - scroll.clientHeight);
          setProgressPct(
            max > 0 ? Math.round((scroll.scrollTop / max) * 100) : 0,
          );
          scheduleSave();
        }
      });
    };
    const onTouchStart = (event: TouchEvent) => {
      if (event.touches.length === 2) {
        pinchStart = distance(event.touches);
        pinchZoom = zoomRef.current;
      }
    };
    const onTouchMove = (event: TouchEvent) => {
      if (event.touches.length === 2 && pinchStart > 0) {
        event.preventDefault();
        applyZoom(pinchZoom * (distance(event.touches) / pinchStart));
      }
    };
    const onTouchEnd = () => {
      pinchStart = 0;
    };
    const onDblClick = () => {
      const fit = fitRef.current || 1;
      applyZoom(zoomRef.current > fit * 1.05 ? fit : fit * 1.8);
    };

    scroll.addEventListener("scroll", onScroll, { passive: true });
    scroll.addEventListener("touchstart", onTouchStart, { passive: true });
    scroll.addEventListener("touchmove", onTouchMove, { passive: false });
    scroll.addEventListener("touchend", onTouchEnd);
    scroll.addEventListener("touchcancel", onTouchEnd);
    scroll.addEventListener("dblclick", onDblClick);
    return () => {
      cancelAnimationFrame(raf);
      scroll.removeEventListener("scroll", onScroll);
      scroll.removeEventListener("touchstart", onTouchStart);
      scroll.removeEventListener("touchmove", onTouchMove);
      scroll.removeEventListener("touchend", onTouchEnd);
      scroll.removeEventListener("touchcancel", onTouchEnd);
      scroll.removeEventListener("dblclick", onDblClick);
      if (saveTimerRef.current) {
        clearTimeout(saveTimerRef.current);
      }
      emitSave();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  /* Keep the scrollable spacer in sync as pages/sheets are laid out. */
  useEffect(() => {
    const wrap = zoomWrapRef.current;
    if (!wrap || typeof ResizeObserver === "undefined") {
      return undefined;
    }
    const observer = new ResizeObserver(() => syncScaledSize());
    observer.observe(wrap);
    syncScaledSize();
    return () => observer.disconnect();
  }, []);

  /* ---------- document rendering ---------- */

  useEffect(() => {
    const scrollNode = scrollRef.current;
    const stageNode = stageRef.current;
    const zoomWrapNode = zoomWrapRef.current;
    if (!scrollNode || !stageNode || !zoomWrapNode) {
      return undefined;
    }
    const scroll: HTMLDivElement = scrollNode;
    const stage: HTMLDivElement = stageNode;
    const zoomNode: HTMLDivElement = zoomWrapNode;
    let cancelled = false;
    let pdf: PdfDocument | null = null;
    let observer: IntersectionObserver | null = null;
    let docxStyle: HTMLStyleElement | null = null;
    let pptxStyle: HTMLStyleElement | null = null;
    let pptxRenderer: { destroy: () => void } | null = null;

    const fail = (message: string) => {
      if (!cancelled) {
        const trimmed = message.trim();
        const base = /[.!?…]$/.test(trimmed) ? trimmed : `${trimmed}.`;
        setError(`${base} Удалите запись и добавьте документ снова.`);
        setStatus("");
        setExcel(null);
        void onErrorRef.current?.().catch(() => {});
      }
    };

    const render = async () => {
      setError("");
      setStatus("Открываем…");
      setDocHint("");
      setExcel(null);
      setSheetIndex(0);
      sheetIndexRef.current = 0;
      setTotalPages(0);
      setCurrentPageState(0);
      currentPageRef.current = 0;
      setProgressPct(0);
      setEditingPage(false);
      restoredRef.current = false;
      pageElsRef.current = [];
      stage.replaceChildren();
      zoomRef.current = 1;
      zoomNode.style.transform = "scale(1)";

      let bytes: Uint8Array;
      try {
        bytes = base64ToBytes(base64);
      } catch {
        fail("Не удалось прочитать файл");
        return;
      }
      const kind = sniffDocumentKind(bytes, extension);
      kindRef.current = kind;
      setKindState(kind);

      try {
        if (isSpreadsheetKind(kind)) {
          const preview = buildExcelPreview(bytes);
          if (cancelled) {
            return;
          }
          const startSheet = Math.min(
            Math.max(0, initialRef.current.initialSheetIndex),
            Math.max(0, preview.sheets.length - 1),
          );
          setExcel(preview);
          setSheetIndex(startSheet);
          sheetIndexRef.current = startSheet;
          setStatus("");
          restorePosition();
          return;
        }
        if (kind === "pdf") {
          await renderPdf();
          return;
        }
        if (kind === "docx") {
          await renderDocx();
          return;
        }
        if (kind === "pptx") {
          await renderSlides();
          return;
        }
        renderDoc();
      } catch (cause) {
        fail(
          cause instanceof Error
            ? cause.message
            : "Не удалось открыть документ",
        );
      }

      async function renderPdf() {
        const pdfjs =
          (await import("pdfjs-dist/legacy/build/pdf.mjs")) as unknown as {
            getDocument: (source: {
              data: Uint8Array;
              useSystemFonts?: boolean;
            }) => {
              promise: Promise<PdfDocument>;
            };
          };
        const worker =
          (await import("pdfjs-dist/legacy/build/pdf.worker.min.mjs")) as {
            WorkerMessageHandler: unknown;
          };
        (
          globalThis as { pdfjsWorker?: { WorkerMessageHandler: unknown } }
        ).pdfjsWorker = {
          WorkerMessageHandler: worker.WorkerMessageHandler,
        };
        pdf = await pdfjs.getDocument({
          data: bytes.slice(),
          useSystemFonts: true,
        }).promise;
        if (cancelled || !pdf) {
          void pdf?.destroy();
          pdf = null;
          return;
        }
        const pageCount = pdf.numPages;
        const width = Math.max(1, scroll.clientWidth - 32);
        // Learn the first page's aspect so placeholders match real pages.
        const first = await pdf.getPage(1);
        const firstViewport = first.getViewport({ scale: 1 });
        const aspect = firstViewport.height / Math.max(1, firstViewport.width);
        const holders: HTMLDivElement[] = [];
        const rendered = new Set<number>();

        const paint = async (pageNumber: number) => {
          if (cancelled || rendered.has(pageNumber) || !pdf) {
            return;
          }
          rendered.add(pageNumber);
          const holder = holders[pageNumber - 1];
          if (!holder) {
            return;
          }
          const page = await pdf.getPage(pageNumber);
          if (cancelled) {
            return;
          }
          const base = page.getViewport({ scale: 1 });
          const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
          const viewport = page.getViewport({
            scale: (width / base.width) * pixelRatio,
          });
          const canvas = document.createElement("canvas");
          const context = canvas.getContext("2d");
          if (!context) {
            return;
          }
          canvas.width = viewport.width;
          canvas.height = viewport.height;
          canvas.style.width = `${width}px`;
          canvas.style.height = `${viewport.height / pixelRatio}px`;
          canvas.style.display = "block";
          canvas.style.background = "#ffffff";
          holder.style.minHeight = "";
          holder.style.height = `${viewport.height / pixelRatio}px`;
          holder.replaceChildren(canvas);
          await page.render({ canvas, canvasContext: context, viewport })
            .promise;
        };

        for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
          const holder = document.createElement("div");
          holder.className = "doc-page";
          holder.dataset.page = String(pageNumber);
          holder.style.width = `${width}px`;
          holder.style.height = `${Math.round(width * aspect)}px`;
          holders.push(holder);
          stage.append(holder);
        }
        pageElsRef.current = holders;
        setTotalPages(pageCount);
        if (pageCount > 0) {
          setCurrentPage(1);
        }
        fitTo(width);
        const startPage = clampPage(
          initialRef.current.initialPage || 1,
          pageCount,
        );
        await paint(startPage);
        if (startPage !== 1) {
          await paint(1);
        }
        if (startPage + 1 <= pageCount) {
          await paint(startPage + 1);
        }
        if (cancelled) {
          return;
        }
        setStatus("");
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const pageNumber = Number(
                  (entry.target as HTMLElement).dataset.page,
                );
                if (pageNumber > 0) {
                  void paint(pageNumber);
                }
              }
            });
          },
          { root: scroll, rootMargin: "800px 0px" },
        );
        holders.forEach((holder) => observer?.observe(holder));
        restorePosition();
      }

      async function renderDocx() {
        docxStyle = document.createElement("style");
        docxStyle.textContent = `
          .docx-wrapper { background: transparent !important; padding: 4px 0 8px !important; display: flex !important; flex-direction: column; align-items: center; }
          .docx-wrapper > section.docx { background: #fff; box-shadow: 0 2px 10px rgba(15,18,25,.16), 0 0 0 1px rgba(15,18,25,.05); border-radius: 3px; margin: 0 0 6px !important; }
        `;
        document.head.append(docxStyle);
        await renderAsync(bytes.slice(), stage, document.head, {
          className: "docx",
          inWrapper: true,
          breakPages: true,
          renderHeaders: true,
          renderFooters: true,
          useBase64URL: true,
        });
        if (cancelled) {
          return;
        }
        const sections = Array.from(
          stage.querySelectorAll<HTMLElement>("section.docx"),
        );
        // Guarantee an A4 sheet: portrait 21×29.7cm, landscape swapped.
        sections.forEach((section, index) => {
          const landscape =
            section.offsetWidth > section.offsetHeight &&
            section.offsetWidth > A4.width;
          section.style.width = landscape ? "29.7cm" : "21cm";
          section.style.minHeight = landscape ? "21cm" : "29.7cm";
          section.classList.add("doc-page");
          section.dataset.page = String(index + 1);
          section.after(pageSeparator(index + 1, sections.length));
        });
        pageElsRef.current = sections;
        setTotalPages(sections.length);
        if (sections.length > 0) {
          setCurrentPage(1);
        }
        fitTo(sections[0]?.offsetWidth || A4.width);
        setStatus("");
        restorePosition();
      }

      async function renderSlides() {
        try {
          await renderPptxCanvas();
        } catch {
          if (cancelled) {
            return;
          }
          pptxRenderer?.destroy();
          pptxRenderer = null;
          observer?.disconnect();
          observer = null;
          stage.replaceChildren();
          pageElsRef.current = [];
          await renderPptxHtml();
        }
      }

      async function renderPptxCanvas() {
        const mod = await import("pptx-browser");
        const Renderer = mod.default;
        const renderer = new Renderer();
        pptxRenderer = renderer;
        await renderer.load(bytes.slice(), (_progress, message) => {
          if (!cancelled && message) {
            setStatus(message);
          }
        });
        if (cancelled) {
          return;
        }
        if (renderer.slideCount < 1) {
          throw new Error("В презентации нет слайдов");
        }
        try {
          await renderer.loadEmbeddedFonts?.();
        } catch {
          // Embedded fonts are optional; Google substitutes load per slide.
        }
        const pageCount = renderer.slideCount;
        const displayW = Math.max(1, scroll.clientWidth - 32);
        const displayH = Math.max(
          1,
          Math.round((displayW * renderer.slideSize.cy) / renderer.slideSize.cx),
        );
        const pixelRatio = Math.min(window.devicePixelRatio || 1, 2);
        const nativeW = Math.round(renderer.slideSize.cx / 9525);
        const paintW = Math.max(
          Math.round(displayW * pixelRatio),
          Math.min(Math.max(nativeW, 960), 1920),
        );
        const holders: HTMLDivElement[] = [];
        const painted = new Set<number>();
        const paint = async (pageNumber: number) => {
          if (cancelled || painted.has(pageNumber)) {
            return;
          }
          painted.add(pageNumber);
          const holder = holders[pageNumber - 1];
          if (!holder) {
            return;
          }
          const canvas = document.createElement("canvas");
          await renderer.renderSlide(pageNumber - 1, canvas, paintW);
          if (cancelled) {
            return;
          }
          canvas.style.width = `${displayW}px`;
          canvas.style.height = `${displayH}px`;
          canvas.style.display = "block";
          canvas.style.background = "#ffffff";
          holder.replaceChildren(canvas);
        };
        for (let pageNumber = 1; pageNumber <= pageCount; pageNumber += 1) {
          const holder = document.createElement("div");
          holder.className = "doc-page slide-page";
          holder.dataset.page = String(pageNumber);
          holder.style.width = `${displayW}px`;
          holder.style.height = `${displayH}px`;
          holders.push(holder);
          stage.append(holder);
        }
        pageElsRef.current = holders;
        setTotalPages(pageCount);
        setCurrentPage(1);
        fitTo(displayW);
        const startPage = clampPage(
          initialRef.current.initialPage || 1,
          pageCount,
        );
        await paint(startPage);
        if (startPage !== 1) {
          await paint(1);
        }
        if (startPage + 1 <= pageCount) {
          await paint(startPage + 1);
        }
        if (cancelled) {
          return;
        }
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const pageNumber = Number(
                  (entry.target as HTMLElement).dataset.page,
                );
                if (pageNumber > 0) {
                  void paint(pageNumber);
                }
              }
            });
          },
          { root: scroll, rootMargin: "800px 0px" },
        );
        holders.forEach((holder) => observer?.observe(holder));
        setStatus("");
        restorePosition();
      }

      async function renderPptxHtml() {
        await ensureOfficeFonts();
        const { renderToHtml, BASE_CSS } = await import("@meshesha/pptxjs");
        const presented = await renderToHtml(bytes.slice(), {
          themeProcess: true,
          textDirection: "auto",
          measureHtmlWidth,
          onProgress: (done, total) => {
            if (!cancelled) {
              setStatus(`Слайд ${done} из ${total}…`);
            }
          },
        });
        if (cancelled) {
          return;
        }
        if (presented.slides.length === 0) {
          throw new Error("В презентации нет слайдов");
        }
        pptxStyle = document.createElement("style");
        pptxStyle.textContent = `${BASE_CSS}
          ${presented.css}
          .slide-page.pptxjs { background: #fff; }
          .slide-page.pptxjs > .slide {
            margin: 0 !important;
            box-shadow: none !important;
            width: ${presented.width}px;
            height: ${presented.height}px;
          }
        `;
        document.head.append(pptxStyle);
        const holders: HTMLDivElement[] = [];
        const painted = new Set<number>();
        const pageCount = presented.slides.length;
        const paint = (pageNumber: number) => {
          if (cancelled || painted.has(pageNumber)) {
            return;
          }
          const page = holders[pageNumber - 1];
          const slide = presented.slides[pageNumber - 1];
          if (!page || !slide) {
            return;
          }
          painted.add(pageNumber);
          page.innerHTML = slide.html;
        };
        presented.slides.forEach((_slide, index) => {
          const page = document.createElement("div");
          page.className = "doc-page slide-page pptxjs";
          page.dataset.page = String(index + 1);
          page.style.width = `${presented.width}px`;
          page.style.height = `${presented.height}px`;
          holders.push(page);
          stage.append(page);
        });
        pageElsRef.current = holders;
        setTotalPages(pageCount);
        setCurrentPage(1);
        fitTo(presented.width);
        const startPage = clampPage(
          initialRef.current.initialPage || 1,
          pageCount,
        );
        paint(startPage);
        if (startPage !== 1) {
          paint(1);
        }
        if (startPage + 1 <= pageCount) {
          paint(startPage + 1);
        }
        observer = new IntersectionObserver(
          (entries) => {
            entries.forEach((entry) => {
              if (entry.isIntersecting) {
                const pageNumber = Number(
                  (entry.target as HTMLElement).dataset.page,
                );
                if (pageNumber > 0) {
                  paint(pageNumber);
                }
              }
            });
          },
          { root: scroll, rootMargin: "800px 0px" },
        );
        holders.forEach((holder) => observer?.observe(holder));
        setStatus("");
        restorePosition();
      }

      function renderDoc() {
        const text = kind === "ppt" ? extractPptText(bytes) : extractDocText(bytes);
        if (!text) {
          throw new Error("В файле не нашлось текста");
        }
        const pages = paginatePlainText(text);
        const articles: HTMLElement[] = [];
        pages.forEach((pageText, index) => {
          const wrap = document.createElement("div");
          wrap.className = "doc-page doc-page--text";
          wrap.dataset.page = String(index + 1);
          const article = document.createElement("article");
          article.textContent = pageText;
          wrap.append(article);
          articles.push(wrap);
          stage.append(wrap);
        });
        pageElsRef.current = articles;
        setTotalPages(pages.length);
        if (pages.length > 0) {
          setCurrentPage(1);
        }
        fitTo(A4.width);
        setDocHint(
          kind === "ppt"
            ? "Старый формат PPT: показан только текст, без слайдов и оформления."
            : "Показан текст без оформления, разбит на страницы A4.",
        );
        setStatus("");
        restorePosition();
      }
    };

    void render();

    return () => {
      cancelled = true;
      observer?.disconnect();
      docxStyle?.remove();
      pptxStyle?.remove();
      pptxRenderer?.destroy();
      emitSave();
      void pdf?.destroy();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [base64, extension]);

  /* ---------- excel: fit + sheet persistence ---------- */

  const excelLayoutDoneRef = useRef(false);
  useEffect(() => {
    if (!excel) {
      return;
    }
    sheetIndexRef.current = sheetIndex;
    const table = zoomWrapRef.current?.querySelector("table");
    const width = table instanceof HTMLElement ? table.offsetWidth : 0;
    if (scrollRef.current && width > 0) {
      const available = Math.max(1, scrollRef.current.clientWidth - 32);
      const fit = Math.min(1, available / width);
      fitRef.current = fit;
      if (!excelLayoutDoneRef.current) {
        excelLayoutDoneRef.current = true;
        const savedRatio = initialRef.current.initialZoomRatio;
        applyZoom(savedRatio > 0 ? fit * savedRatio : fit);
        const ratio = initialRef.current.initialScrollRatio;
        if (ratio > 0.02) {
          requestAnimationFrame(() => {
            const scroll = scrollRef.current;
            if (scroll) {
              scroll.scrollTop =
                ratio * Math.max(0, scroll.scrollHeight - scroll.clientHeight);
            }
          });
        }
      } else {
        applyZoom(fit);
      }
    }
    scheduleSave();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [excel, sheetIndex]);

  const selectSheet = (index: number) => {
    setSheetIndex(index);
    sheetIndexRef.current = index;
    if (scrollRef.current) {
      scrollRef.current.scrollTo({ top: 0, left: 0 });
    }
    scheduleSave();
  };

  const submitPageInput = () => {
    const value = Number.parseInt(pageInput, 10);
    if (Number.isFinite(value)) {
      goToPage(value);
    } else {
      setEditingPage(false);
    }
  };

  return (
    <div
      style={{
        position: "absolute",
        inset: 0,
        display: "flex",
        flexDirection: "column",
        background: gutter,
        color: ink,
        fontFamily: "-apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif",
      }}
    >
      <style>{`
        .doc-page { position: relative; flex-shrink: 0; background: #fff; border-radius: 3px; box-shadow: 0 2px 10px rgba(15,18,25,.16), 0 0 0 1px rgba(15,18,25,.05); overflow: hidden; }
        .doc-page--text { width: 794px; min-height: 1123px; box-sizing: border-box; }
        .doc-page--text article { padding: 72px 68px 96px; color: #1d1d1f; font-size: 17px; line-height: 1.62; white-space: pre-wrap; overflow-wrap: break-word; font-family: Georgia, 'Times New Roman', serif; }
        .resume-flash { animation: resumePulse 1.1s ease-in-out 3; }
        @keyframes resumePulse { 0%,100% { box-shadow: 0 2px 10px rgba(15,18,25,.16), 0 0 0 0 transparent; } 50% { box-shadow: 0 2px 10px rgba(15,18,25,.16), 0 0 0 3px ${accent}, 0 12px 30px ${accent}66; } }
        .resume-marker { position: absolute; top: 10px; right: 10px; z-index: 5; background: ${accent}; color: ${onAccent}; font-size: 12px; font-weight: 700; padding: 6px 10px; border-radius: 999px; box-shadow: 0 6px 18px rgba(0,0,0,.22); pointer-events: none; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        .resume-pill { position: absolute; left: 50%; transform: translateX(-50%); z-index: 20; background: ${accent}; color: ${onAccent}; font-size: 12px; font-weight: 700; padding: 6px 12px; border-radius: 999px; box-shadow: 0 6px 18px rgba(0,0,0,.22); pointer-events: none; white-space: nowrap; font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif; }
        .page-sep { align-self: center; margin: 2px 0 14px; color: ${muted}; font-size: 12px; font-weight: 600; font-variant-numeric: tabular-nums; }
        .slide-page { background: #fff; }
        .excel-sheet { width: max-content; min-width: 100%; background: #fff; box-shadow: 0 2px 10px rgba(15,18,25,.14); border-radius: 4px; overflow: hidden; }
        .excel-sheet table { border-collapse: separate; border-spacing: 0; font-size: 13px; color: #1d1d1f; }
        .excel-sheet th, .excel-sheet td { border-right: 1px solid #e4e4e9; border-bottom: 1px solid #e4e4e9; padding: 7px 10px; white-space: nowrap; font-variant-numeric: tabular-nums; background: #fff; }
        .excel-sheet thead th { position: sticky; top: 0; z-index: 2; background: #f2f2f5; font-weight: 650; text-align: left; }
        .excel-sheet thead th.col-letter { top: 0; z-index: 3; background: #e9e9ee; color: #7a7e87; font-size: 11px; font-weight: 600; text-align: center; padding: 4px 8px; }
        .excel-sheet th.row-num, .excel-sheet th.corner { position: sticky; left: 0; z-index: 2; background: #e9e9ee; color: #7a7e87; font-size: 11px; font-weight: 600; text-align: center; min-width: 34px; }
        .excel-sheet thead th.row-num, .excel-sheet thead th.corner { z-index: 4; }
        .excel-sheet tbody tr:nth-child(even) td { background: #fafafb; }
        button { cursor: pointer; -webkit-tap-highlight-color: transparent; }
        button:disabled { opacity: .35; cursor: default; }
        input[type=number]::-webkit-inner-spin-button { -webkit-appearance: none; }
      `}</style>

      {/* reading progress */}
      <div style={{ height: 3, background: line, flexShrink: 0 }}>
        <div
          style={{
            height: "100%",
            width: `${Math.min(100, Math.max(0, progressPct))}%`,
            background: accent,
            transition: "width .18s ease",
          }}
        />
      </div>

      <div
        ref={scrollRef}
        style={{
          flex: 1,
          overflow: "auto",
          WebkitOverflowScrolling: "touch",
          touchAction: "pan-x pan-y",
          overscrollBehavior: "contain",
        }}
      >
        {/* Spacer carries the scaled size; the scaled layer itself is absolute,
            so the scroll area always matches what you see — no clipped left edge. */}
        <div
          ref={sizeRef}
          style={{ position: "relative", margin: "0 auto", flexShrink: 0 }}
        >
          <div
            ref={zoomWrapRef}
            style={{
              position: "absolute",
              top: 0,
              left: 0,
              width: "max-content",
              transformOrigin: "top left",
              padding: "14px 16px 30px",
              boxSizing: "border-box",
            }}
          >
            <div
              ref={stageRef}
              style={{
                display: excel ? "none" : "flex",
                flexDirection: "column",
                alignItems: "center",
                gap: 14,
              }}
            />
            {activeSheet ? (
              <div
                style={{
                  display: "flex",
                  flexDirection: "column",
                  alignItems: "center",
                  gap: 10,
                }}
              >
              {activeSheet.notice ? (
                <p
                  style={{
                    margin: 0,
                    color: muted,
                    fontSize: 13,
                    textAlign: "center",
                    padding: "0 16px",
                  }}
                >
                  {activeSheet.notice}
                </p>
              ) : null}
                <div
                  className="excel-sheet"
                  dangerouslySetInnerHTML={{ __html: activeSheet.html }}
                />
              </div>
            ) : null}
          </div>
        </div>
      </div>

      {error ? (
        <div
          style={{
            position: "absolute",
            inset: 0,
            display: "flex",
            alignItems: "center",
            justifyContent: "center",
            padding: 24,
            textAlign: "center",
            color: ink,
            background: gutter,
          }}
        >
          <p style={{ margin: 0, maxWidth: 320, lineHeight: 1.45 }}>{error}</p>
        </div>
      ) : null}

      {status && !error ? (
        <div
          style={{
            position: "absolute",
            top: 18,
            left: 0,
            right: 0,
            textAlign: "center",
            color: muted,
            fontSize: 14,
            pointerEvents: "none",
          }}
        >
          {status}
        </div>
      ) : null}

      {docHint && !error ? (
        <p
          style={{
            flexShrink: 0,
            margin: "0 16px 6px",
            color: muted,
            fontSize: 12.5,
            textAlign: "center",
          }}
        >
          {docHint}
        </p>
      ) : null}

      {excel && excel.sheets.length > 0 && !error ? (
        <div
          style={{
            flexShrink: 0,
            display: "flex",
            flexDirection: "column",
            gap: 6,
            padding: "0 12px 8px",
          }}
        >
          <div
            style={{
              flexShrink: 0,
              height: 34,
              display: "flex",
              alignItems: "center",
              overflowX: "auto",
              overflowY: "hidden",
              gap: 6,
              WebkitOverflowScrolling: "touch",
            }}
          >
            {excel.sheets.map((sheet, index) => {
              const active = index === sheetIndex;
              return (
                <button
                  key={`${sheet.name}-${index}`}
                  type="button"
                  onClick={() => selectSheet(index)}
                  style={{
                    flexShrink: 0,
                    height: 32,
                    display: "inline-flex",
                    alignItems: "center",
                    border: `1px solid ${active ? accent : line}`,
                    background: active ? accent : pill,
                    color: active ? onAccent : ink,
                    borderRadius: 999,
                    padding: "0 13px",
                    fontSize: 13,
                    lineHeight: 1,
                    fontWeight: 650,
                  }}
                >
                  {sheet.name}
                </button>
              );
            })}
          </div>
          {activeSheet ? (
            <p
              style={{
                margin: 0,
                color: muted,
                fontSize: 12,
                textAlign: "center",
                fontVariantNumeric: "tabular-nums",
              }}
            >
              {activeSheet.rows} строк · {activeSheet.cols} столбцов
            </p>
          ) : null}
        </div>
      ) : null}

      {/* bottom toolbar */}
      <div
        style={{
          flexShrink: 0,
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
          flexWrap: "nowrap",
          gap: 8,
          padding: "8px 12px calc(8px + env(safe-area-inset-bottom))",
        }}
      >
        {paged ? (
          <div
            style={{
              display: "flex",
              alignItems: "center",
              gap: 2,
              background: pill,
              border: `1px solid ${line}`,
              borderRadius: 999,
              padding: 4,
              boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
            }}
          >
            <ToolbarButton
              label="Предыдущая страница"
              disabled={currentPage <= 1}
              color={ink}
              onClick={() => goToPage(currentPageRef.current - 1)}
            >
              ‹
            </ToolbarButton>
            {editingPage ? (
              <form
                onSubmit={(event) => {
                  event.preventDefault();
                  submitPageInput();
                }}
                style={{ display: "flex", alignItems: "center", gap: 4 }}
              >
                <input
                  autoFocus
                  type="number"
                  inputMode="numeric"
                  min={1}
                  max={totalPages}
                  value={pageInput}
                  onChange={(event) => setPageInput(event.target.value)}
                  onBlur={() => setTimeout(() => setEditingPage(false), 150)}
                  aria-label="Номер страницы"
                  style={{
                    width: 52,
                    height: 34,
                    border: `1px solid ${line}`,
                    borderRadius: 999,
                    background: "transparent",
                    color: ink,
                    fontSize: 14,
                    fontWeight: 650,
                    textAlign: "center",
                    fontVariantNumeric: "tabular-nums",
                    outline: "none",
                  }}
                />
                <span style={{ color: muted, fontSize: 13 }}>
                  / {totalPages}
                </span>
                <button
                  type="submit"
                  style={{
                    border: 0,
                    borderRadius: 999,
                    background: accent,
                    color: onAccent,
                    fontSize: 13,
                    fontWeight: 650,
                    padding: "8px 11px",
                  }}
                >
                  Перейти
                </button>
              </form>
            ) : (
              <button
                type="button"
                aria-label="Перейти на страницу"
                title="Перейти на страницу"
                onClick={() => {
                  setPageInput(String(currentPageRef.current || 1));
                  setEditingPage(true);
                }}
                style={{
                  border: 0,
                  background: "transparent",
                  color: ink,
                  minWidth: 66,
                  height: 36,
                  padding: "0 8px",
                  fontSize: 14,
                  fontWeight: 650,
                  fontVariantNumeric: "tabular-nums",
                }}
              >
                {currentPage || 1} / {totalPages}
              </button>
            )}
            <ToolbarButton
              label="Следующая страница"
              disabled={currentPage >= totalPages}
              color={ink}
              onClick={() => goToPage(currentPageRef.current + 1)}
            >
              ›
            </ToolbarButton>
          </div>
        ) : null}

        <div
          style={{
            display: "flex",
            alignItems: "center",
            gap: 2,
            background: pill,
            border: `1px solid ${line}`,
            borderRadius: 999,
            padding: 4,
            boxShadow: "0 6px 20px rgba(0,0,0,0.12)",
          }}
        >
          <ToolbarButton
            label="Уменьшить"
            color={ink}
            onClick={() => applyZoom(zoomRef.current / 1.25)}
          >
            −
          </ToolbarButton>
          <button
            type="button"
            aria-label="Вписать по ширине"
            title="Вписать по ширине"
            onClick={() => applyZoom(fitRef.current || 1)}
            style={{
              border: 0,
              background: "transparent",
              color: ink,
              minWidth: 54,
              height: 36,
              fontSize: 14,
              fontWeight: 650,
              fontVariantNumeric: "tabular-nums",
            }}
          >
            {zoomLabel}
          </button>
          <ToolbarButton
            label="Увеличить"
            color={ink}
            onClick={() => applyZoom(zoomRef.current * 1.25)}
          >
            +
          </ToolbarButton>
        </div>
      </div>
    </div>
  );
}

function measureHtmlWidth(html: string): number {
  const host = document.createElement("div");
  host.className = "pptxjs";
  host.setAttribute("aria-hidden", "true");
  host.style.cssText =
    "position:absolute;left:-10000px;top:0;visibility:hidden;white-space:nowrap;pointer-events:none;";
  host.innerHTML = html;
  document.body.append(host);
  const child = host.firstElementChild as HTMLElement | null;
  if (child) {
    child.style.position = "absolute";
    child.style.whiteSpace = "nowrap";
  }
  const width = child?.getBoundingClientRect().width ?? host.offsetWidth;
  host.remove();
  return width;
}

async function ensureOfficeFonts(): Promise<void> {
  if (document.getElementById("pptx-office-fonts")) {
    await document.fonts?.ready.catch(() => undefined);
    return;
  }
  try {
    const css = await fetch(
      "https://fonts.googleapis.com/css2?family=Carlito:ital,wght@0,400;0,700;1,400;1,700&family=Caladea:ital,wght@0,400;0,700;1,400;1,700&family=Inter:ital,wght@0,400;0,600;0,700;1,400&display=swap",
    ).then((response) => {
      if (!response.ok) {
        throw new Error("fonts");
      }
      return response.text();
    });
    const style = document.createElement("style");
    style.id = "pptx-office-fonts";
    style.textContent = css
      .replace(/font-family:\s*['"]Carlito['"]/g, "font-family: 'Calibri'")
      .replace(/font-family:\s*['"]Caladea['"]/g, "font-family: 'Cambria'")
      .replace(/font-family:\s*['"]Inter['"]/g, "font-family: 'Aptos'");
    document.head.append(style);
    await document.fonts?.ready.catch(() => undefined);
  } catch {
    const style = document.createElement("style");
    style.id = "pptx-office-fonts";
    style.textContent =
      "@font-face{font-family:Calibri;src:local('Carlito'),local('Calibri'),local('Roboto')}";
    document.head.append(style);
  }
}

function pageSeparator(page: number, total: number): HTMLDivElement {
  const el = document.createElement("div");
  el.className = "page-sep";
  el.textContent = `— страница ${page} из ${total} —`;
  return el;
}

function ToolbarButton({
  label,
  onClick,
  color,
  disabled,
  children,
}: {
  label: string;
  onClick: () => void;
  color: string;
  disabled?: boolean;
  children: string;
}) {
  return (
    <button
      type="button"
      aria-label={label}
      title={label}
      disabled={disabled}
      onClick={onClick}
      style={{
        width: 38,
        height: 36,
        border: 0,
        borderRadius: 999,
        background: "transparent",
        color,
        fontSize: 24,
        lineHeight: 1,
      }}
    >
      {children}
    </button>
  );
}
