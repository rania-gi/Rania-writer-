import React, { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { ClipboardPaste } from "lucide-react";
import { HistoryView } from "./components/HistoryView";
import { ImagePane } from "./components/ImagePane";
import { ShortcutsModal } from "./components/ShortcutsModal";
import { TextPane } from "./components/TextPane";
import { WriterPane } from "./components/WriterPane";
import { TRANSLATIONS } from "./i18n";
import type {
  AssistTask,
  ExtractMode,
  ExtractResponse,
  HistoryEntry,
  ImageJob,
  LoadedImage,
  OutputScope,
  UiLanguage,
  WorkspaceTab,
} from "./types";
import {
  copyTextToClipboard,
  createThumbnailDataUrl,
  isSupportedImageFile,
  prepareImageForExtraction,
  readFileAsLoadedImage,
} from "./utils/imageProcessing";
import type { SampleDefinition } from "./utils/sampleImages";

const HISTORY_STORAGE_KEY = "verbatim_history_v1";
const UI_LANG_STORAGE_KEY = "verbatim_ui_lang";
const MAX_HISTORY_ITEMS = 20;
const MAX_CONCURRENT_EXTRACTIONS = 2;

function loadUiLanguage(): UiLanguage {
  try {
    const saved = localStorage.getItem(UI_LANG_STORAGE_KEY);
    if (saved === "ar" || saved === "en") {
      return saved;
    }
  } catch {
    // Ignore storage access errors
  }
  return "ar";
}

function loadHistory(): HistoryEntry[] {
  try {
    const raw = localStorage.getItem(HISTORY_STORAGE_KEY);
    if (!raw) {
      return [];
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      return [];
    }
    return parsed.slice(0, MAX_HISTORY_ITEMS).filter(
      (item): item is HistoryEntry =>
        Boolean(item && typeof item.id === "string" && typeof item.text === "string"),
    );
  } catch {
    return [];
  }
}

function saveHistory(entries: HistoryEntry[]): void {
  try {
    localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(entries.slice(0, MAX_HISTORY_ITEMS)));
  } catch {
    try {
      const compact = entries.slice(0, MAX_HISTORY_ITEMS).map((entry) => ({
        ...entry,
        thumbnailDataUrl: "",
      }));
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(compact));
    } catch {
      // Ignore storage failures in restricted contexts
    }
  }
}

function createJobFromImage(image: LoadedImage): ImageJob {
  return {
    id: image.id,
    image,
    rotation: 0,
    highContrast: false,
    text: "",
    hasManualEdits: false,
    language: "",
    uncertainSpots: [],
    hasVerifiedPass: false,
    emptyImage: false,
    isExtracting: false,
    error: null,
  };
}

export default function App() {
  const [uiLang, setUiLang] = useState<UiLanguage>(() => loadUiLanguage());
  const t = TRANSLATIONS[uiLang];

  // Multi-image extraction queue state
  const [jobs, setJobs] = useState<ImageJob[]>([]);
  const [activeJobId, setActiveJobId] = useState<string | null>(null);
  const [outputScope, setOutputScope] = useState<OutputScope>("current");
  const [includePageHeaders, setIncludePageHeaders] = useState<boolean>(true);

  const [mode, setMode] = useState<ExtractMode>("verbatim");
  const [verify, setVerify] = useState<boolean>(false);
  const [copied, setCopied] = useState<boolean>(false);
  const [copiedHistoryId, setCopiedHistoryId] = useState<string | null>(null);
  const [toast, setToast] = useState<string | null>(null);

  const [activeTab, setActiveTab] = useState<WorkspaceTab>("extract");

  // Writer (Summarize & Proofread) state
  const [writerInput, setWriterInput] = useState<string>("");
  const [writerOutput, setWriterOutput] = useState<string>("");
  const [writerTask, setWriterTask] = useState<AssistTask>("summarize");
  const [writerInstruction, setWriterInstruction] = useState<string>("");
  const [isWriterRunning, setIsWriterRunning] = useState<boolean>(false);
  const [writerError, setWriterError] = useState<string | null>(null);
  const [writerCopied, setWriterCopied] = useState<boolean>(false);

  const [history, setHistory] = useState<HistoryEntry[]>(() => loadHistory());
  const [showHistory, setShowHistory] = useState<boolean>(false);
  const [showShortcuts, setShowShortcuts] = useState<boolean>(false);
  const [isWindowDragging, setIsWindowDragging] = useState<boolean>(false);

  // Refs for concurrent extraction management
  const jobsRef = useRef<ImageJob[]>([]);
  const abortControllersRef = useRef<Map<string, AbortController>>(new Map());
  const requestTokensRef = useRef<Map<string, number>>(new Map());
  const activeCountRef = useRef<number>(0);
  const pendingQueueRef = useRef<Array<{ jobId: string; mode: ExtractMode; verify: boolean }>>([]);

  const writerRequestIdRef = useRef<number>(0);
  const writerAbortRef = useRef<AbortController | null>(null);
  const dragCounterRef = useRef<number>(0);
  const toastTimerRef = useRef<number | null>(null);
  const copiedTimerRef = useRef<number | null>(null);
  const writerCopiedTimerRef = useRef<number | null>(null);
  const copiedHistoryTimerRef = useRef<number | null>(null);

  useEffect(() => {
    jobsRef.current = jobs;
  }, [jobs]);

  useEffect(() => {
    document.documentElement.lang = uiLang;
    document.documentElement.dir = uiLang === "ar" ? "rtl" : "ltr";
    document.title =
      uiLang === "ar"
        ? "Rania writer — استخراج وتلخيص وتدقيق النصوص"
        : "Rania writer — Extract, Summarize & Edit";
    try {
      localStorage.setItem(UI_LANG_STORAGE_KEY, uiLang);
    } catch {
      // Ignore storage failures
    }
  }, [uiLang]);

  const showToast = useCallback((message: string) => {
    setToast(message);
    if (toastTimerRef.current) {
      window.clearTimeout(toastTimerRef.current);
    }
    toastTimerRef.current = window.setTimeout(() => {
      setToast(null);
    }, 3200);
  }, []);

  useEffect(() => {
    const controllers = abortControllersRef.current;
    return () => {
      controllers.forEach((ctrl) => ctrl.abort());
      controllers.clear();
      writerAbortRef.current?.abort();
      if (toastTimerRef.current) window.clearTimeout(toastTimerRef.current);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      if (writerCopiedTimerRef.current) window.clearTimeout(writerCopiedTimerRef.current);
      if (copiedHistoryTimerRef.current) window.clearTimeout(copiedHistoryTimerRef.current);
    };
  }, []);

  const activeJob = useMemo(() => {
    if (jobs.length === 0) return null;
    return jobs.find((j) => j.id === activeJobId) ?? jobs[0];
  }, [activeJobId, jobs]);

  const combinedText = useMemo(() => {
    if (jobs.length === 0) return "";
    const parts: string[] = [];
    jobs.forEach((job, idx) => {
      const trimmed = job.text.trim();
      if (!trimmed) return;
      if (includePageHeaders && jobs.length > 1) {
        parts.push(`${t.combinedPageSeparator(idx + 1, job.image.name)}\n${job.text}`);
      } else {
        parts.push(job.text);
      }
    });
    return parts.join("\n\n");
  }, [includePageHeaders, jobs, t]);

  const isAllScope = jobs.length > 1 && outputScope === "all";
  const displayedText = isAllScope ? combinedText : activeJob?.text ?? "";
  const displayedIsExtracting = isAllScope
    ? jobs.some((j) => j.isExtracting)
    : activeJob?.isExtracting ?? false;

  const updateJob = useCallback((jobId: string, patch: Partial<ImageJob>) => {
    setJobs((prev) => prev.map((job) => (job.id === jobId ? { ...job, ...patch } : job)));
  }, []);

  const persistHistoryEntry = useCallback(
    async (
      targetImage: LoadedImage,
      extractedText: string,
      usedMode: ExtractMode,
      detectedLang: string,
      spotsCount: number,
    ) => {
      if (!extractedText.trim()) {
        return;
      }
      const thumbnailDataUrl = await createThumbnailDataUrl(targetImage.dataUrl, 220);
      const entry: HistoryEntry = {
        id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
        createdAt: Date.now(),
        fileName: targetImage.name,
        mode: usedMode,
        language: detectedLang || "Auto",
        text: extractedText,
        thumbnailDataUrl,
        width: targetImage.width,
        height: targetImage.height,
        uncertainCount: spotsCount,
      };
      setHistory((prev) => {
        const next = [entry, ...prev].slice(0, MAX_HISTORY_ITEMS);
        saveHistory(next);
        return next;
      });
    },
    [],
  );

  const runJobExtraction = useCallback(
    async (
      jobId: string,
      snapshot: LoadedImage,
      rotation: number,
      highContrast: boolean,
      activeMode: ExtractMode,
      activeVerify: boolean,
    ) => {
      // Cancel any existing extraction for this same job
      abortControllersRef.current.get(jobId)?.abort();
      const controller = new AbortController();
      abortControllersRef.current.set(jobId, controller);

      const token = (requestTokensRef.current.get(jobId) ?? 0) + 1;
      requestTokensRef.current.set(jobId, token);

      const isCurrent = () => requestTokensRef.current.get(jobId) === token;

      updateJob(jobId, {
        isExtracting: true,
        error: null,
        emptyImage: false,
        uncertainSpots: [],
        hasVerifiedPass: false,
        text: "",
        hasManualEdits: false,
      });

      try {
        const prepared = await prepareImageForExtraction(snapshot, rotation, highContrast);
        if (!isCurrent() || controller.signal.aborted) {
          return;
        }

        if (!activeVerify) {
          const response = await fetch("/api/extract-stream", {
            method: "POST",
            headers: { "Content-Type": "application/json" },
            body: JSON.stringify({
              imageBase64: prepared.base64,
              mimeType: prepared.mimeType,
              mode: activeMode,
              verify: false,
            }),
            signal: controller.signal,
          });

          if (!response.ok) {
            const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
            throw new Error(errPayload.error || t.toastEmptyResultError);
          }
          if (!response.body) {
            throw new Error(t.toastEmptyResultError);
          }

          const reader = response.body.getReader();
          const decoder = new TextDecoder();
          let buffer = "";
          let accumulated = "";
          let sawDoneEmpty = false;

          while (true) {
            const { value, done } = await reader.read();
            if (done) break;
            if (!isCurrent()) return;

            buffer += decoder.decode(value, { stream: true });
            const chunks = buffer.split("\n\n");
            buffer = chunks.pop() ?? "";

            for (const chunk of chunks) {
              const line = chunk.split("\n").find((l) => l.startsWith("data:"));
              if (!line) continue;
              const jsonStr = line.slice(5).trim();
              if (!jsonStr) continue;
              let event: { type?: string; text?: string; error?: string; emptyImage?: boolean };
              try {
                event = JSON.parse(jsonStr);
              } catch {
                continue;
              }
              if (event.type === "delta" && typeof event.text === "string") {
                accumulated += event.text;
                if (isCurrent()) {
                  updateJob(jobId, { text: accumulated });
                }
              } else if (event.type === "error") {
                throw new Error(event.error || t.toastEmptyResultError);
              } else if (event.type === "done") {
                sawDoneEmpty = Boolean(event.emptyImage);
              }
            }
          }

          if (!isCurrent()) return;

          updateJob(jobId, {
            language: "Auto",
            hasVerifiedPass: false,
            emptyImage: sawDoneEmpty || !accumulated.trim(),
          });
          void persistHistoryEntry(snapshot, accumulated, activeMode, "Auto", 0);
          return;
        }

        const response = await fetch("/api/extract", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            imageBase64: prepared.base64,
            mimeType: prepared.mimeType,
            mode: activeMode,
            verify: true,
          }),
          signal: controller.signal,
        });

        const payload = (await response.json().catch(() => ({}))) as Partial<ExtractResponse> & {
          error?: string;
        };

        if (!isCurrent()) return;
        if (!response.ok) {
          throw new Error(payload.error || t.toastEmptyResultError);
        }

        const nextText = typeof payload.exactText === "string" ? payload.exactText : "";
        const nextLang = typeof payload.language === "string" ? payload.language : "Auto";
        const nextSpots = Array.isArray(payload.uncertainSpots) ? payload.uncertainSpots : [];

        updateJob(jobId, {
          text: nextText,
          hasManualEdits: false,
          language: nextLang,
          uncertainSpots: nextSpots,
          hasVerifiedPass: true,
          emptyImage: Boolean(payload.emptyImage || !nextText.trim()),
        });

        void persistHistoryEntry(snapshot, nextText, activeMode, nextLang, nextSpots.length);
      } catch (err) {
        if (!isCurrent() || (err instanceof DOMException && err.name === "AbortError")) {
          return;
        }
        updateJob(jobId, {
          error: err instanceof Error ? err.message : t.toastGenericError,
        });
      } finally {
        if (isCurrent()) {
          abortControllersRef.current.delete(jobId);
          updateJob(jobId, { isExtracting: false });
        }
      }
    },
    [persistHistoryEntry, t.toastEmptyResultError, t.toastGenericError, updateJob],
  );

  const pumpQueueRef = useRef<() => void>(() => {});

  const pumpQueue = useCallback(() => {
    while (
      activeCountRef.current < MAX_CONCURRENT_EXTRACTIONS &&
      pendingQueueRef.current.length > 0
    ) {
      const nextItem = pendingQueueRef.current.shift()!;
      const job = jobsRef.current.find((j) => j.id === nextItem.jobId);
      if (!job) {
        continue;
      }
      activeCountRef.current += 1;
      void runJobExtraction(
        job.id,
        job.image,
        job.rotation,
        job.highContrast,
        nextItem.mode,
        nextItem.verify,
      ).finally(() => {
        activeCountRef.current = Math.max(0, activeCountRef.current - 1);
        pumpQueueRef.current();
      });
    }
  }, [runJobExtraction]);

  useEffect(() => {
    pumpQueueRef.current = pumpQueue;
  }, [pumpQueue]);

  const enqueueExtraction = useCallback(
    (jobId: string, usedMode: ExtractMode, usedVerify: boolean, immediateJob?: ImageJob) => {
      // Remove any duplicate pending task for the same job
      pendingQueueRef.current = pendingQueueRef.current.filter((item) => item.jobId !== jobId);
      if (immediateJob && activeCountRef.current < MAX_CONCURRENT_EXTRACTIONS) {
        activeCountRef.current += 1;
        void runJobExtraction(
          immediateJob.id,
          immediateJob.image,
          immediateJob.rotation,
          immediateJob.highContrast,
          usedMode,
          usedVerify,
        ).finally(() => {
          activeCountRef.current = Math.max(0, activeCountRef.current - 1);
          pumpQueueRef.current();
        });
        return;
      }
      pendingQueueRef.current.push({ jobId, mode: usedMode, verify: usedVerify });
      pumpQueue();
    },
    [pumpQueue, runJobExtraction],
  );

  const handleSelectFiles = useCallback(
    async (files: File[]) => {
      const validFiles: File[] = [];
      let skippedUnsupported = false;
      let skippedTooLarge = false;

      for (const file of files) {
        if (!isSupportedImageFile(file)) {
          skippedUnsupported = true;
          continue;
        }
        if (file.size > 15 * 1024 * 1024) {
          skippedTooLarge = true;
          continue;
        }
        validFiles.push(file);
      }

      if (validFiles.length === 0) {
        if (skippedTooLarge) showToast(t.toastTooLarge);
        else if (skippedUnsupported) showToast(t.toastUnsupported);
        return;
      }
      if (skippedUnsupported) showToast(t.toastUnsupported);
      else if (skippedTooLarge) showToast(t.toastTooLarge);

      const loadedList: LoadedImage[] = [];
      for (const file of validFiles) {
        try {
          const loaded = await readFileAsLoadedImage(file);
          loadedList.push(loaded);
        } catch {
          showToast(t.toastOpenFail);
        }
      }
      if (loadedList.length === 0) return;

      const newJobs = loadedList.map(createJobFromImage);
      const nextJobs = [...jobsRef.current, ...newJobs];
      jobsRef.current = nextJobs;
      setJobs(nextJobs);
      setActiveTab("extract");
      setActiveJobId((prev) => prev ?? newJobs[0].id);
      if (newJobs.length === 1 && jobsRef.current.length === 1) {
        setOutputScope("current");
      } else if (nextJobs.length > 1) {
        setActiveJobId(newJobs[0].id);
      }

      for (const job of newJobs) {
        enqueueExtraction(job.id, mode, verify, job);
      }
    },
    [enqueueExtraction, mode, showToast, t.toastOpenFail, t.toastTooLarge, t.toastUnsupported, verify],
  );

  const handleSelectSample = useCallback(
    (sample: SampleDefinition) => {
      const loaded = sample.build();
      const newJob = createJobFromImage(loaded);
      const nextJobs = [...jobsRef.current, newJob];
      jobsRef.current = nextJobs;
      setJobs(nextJobs);
      setMode(sample.mode);
      setActiveJobId(newJob.id);
      setOutputScope("current");
      enqueueExtraction(newJob.id, sample.mode, verify, newJob);
    },
    [enqueueExtraction, verify],
  );

  const handleRemoveJob = useCallback((jobId: string) => {
    abortControllersRef.current.get(jobId)?.abort();
    abortControllersRef.current.delete(jobId);
    pendingQueueRef.current = pendingQueueRef.current.filter((item) => item.jobId !== jobId);
    requestTokensRef.current.delete(jobId);

    setJobs((prev) => {
      const idx = prev.findIndex((j) => j.id === jobId);
      const next = prev.filter((j) => j.id !== jobId);
      jobsRef.current = next;
      setActiveJobId((currentId) => {
        if (currentId !== jobId) return currentId;
        if (next.length === 0) return null;
        return next[Math.min(idx, next.length - 1)].id;
      });
      if (next.length <= 1) {
        setOutputScope("current");
      }
      return next;
    });
  }, []);

  const handleMoveJob = useCallback((jobId: string, direction: -1 | 1) => {
    setJobs((prev) => {
      const idx = prev.findIndex((j) => j.id === jobId);
      const target = idx + direction;
      if (idx < 0 || target < 0 || target >= prev.length) {
        return prev;
      }
      const next = [...prev];
      const [moved] = next.splice(idx, 1);
      next.splice(target, 0, moved);
      jobsRef.current = next;
      return next;
    });
  }, []);

  const handleClearAllJobs = useCallback(() => {
    abortControllersRef.current.forEach((ctrl) => ctrl.abort());
    abortControllersRef.current.clear();
    pendingQueueRef.current = [];
    requestTokensRef.current.clear();
    jobsRef.current = [];
    setJobs([]);
    setActiveJobId(null);
    setOutputScope("current");
  }, []);

  const handlePasteFromButton = useCallback(async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.read !== "function") {
        showToast(t.toastPasteHint);
        return;
      }
      const items = await navigator.clipboard.read();
      const files: File[] = [];
      for (const item of items) {
        const imageType = item.types.find((type) => type.startsWith("image/"));
        if (imageType) {
          const blob = await item.getType(imageType);
          const ext = imageType.split("/")[1]?.replace("jpeg", "jpg") || "png";
          files.push(new File([blob], `clipboard-${Date.now()}.${ext}`, { type: imageType }));
        }
      }
      if (files.length > 0) {
        await handleSelectFiles(files);
        return;
      }
      showToast(t.toastNoClipboardImage);
    } catch {
      showToast(t.toastPasteHint);
    }
  }, [handleSelectFiles, showToast, t.toastNoClipboardImage, t.toastPasteHint]);

  const handleCopyText = useCallback(async () => {
    if (!displayedText) return;
    const ok = await copyTextToClipboard(displayedText);
    if (ok) {
      setCopied(true);
      if (copiedTimerRef.current) window.clearTimeout(copiedTimerRef.current);
      copiedTimerRef.current = window.setTimeout(() => setCopied(false), 2000);
    } else {
      showToast(t.toastCopyFallback);
    }
  }, [displayedText, showToast, t.toastCopyFallback]);

  const handleCopyHistoryEntry = useCallback(
    async (id: string, entryText: string) => {
      const ok = await copyTextToClipboard(entryText);
      if (ok) {
        setCopiedHistoryId(id);
        if (copiedHistoryTimerRef.current) window.clearTimeout(copiedHistoryTimerRef.current);
        copiedHistoryTimerRef.current = window.setTimeout(() => setCopiedHistoryId(null), 1800);
      } else {
        showToast(t.toastCopyFail);
      }
    },
    [showToast, t.toastCopyFail],
  );

  const handleDownloadText = useCallback(() => {
    if (!displayedText) return;
    const baseName = isAllScope
      ? `rania-writer-${jobs.length}-pages`
      : activeJob?.image.name
        ? activeJob.image.name.replace(/\.[^/.]+$/, "")
        : "extracted-text";
    const blob = new Blob([displayedText], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `${baseName}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [activeJob, displayedText, isAllScope, jobs.length]);

  const handleChangeMode = useCallback(
    (nextMode: ExtractMode) => {
      setMode(nextMode);
      if (activeJob && !activeJob.isExtracting && !activeJob.hasManualEdits && !isAllScope) {
        enqueueExtraction(activeJob.id, nextMode, verify, activeJob);
      }
    },
    [activeJob, enqueueExtraction, isAllScope, verify],
  );

  const handleExtractActive = useCallback(() => {
    if (!activeJob) return;
    enqueueExtraction(activeJob.id, mode, verify, activeJob);
  }, [activeJob, enqueueExtraction, mode, verify]);

  const handleExtractAll = useCallback(() => {
    for (const job of jobsRef.current) {
      enqueueExtraction(job.id, mode, verify);
    }
  }, [enqueueExtraction, mode, verify]);

  const handleOpenHistoryEntry = useCallback((entry: HistoryEntry) => {
    setShowHistory(false);
    setActiveTab("extract");
    setMode(entry.mode);
    const loaded: LoadedImage = {
      id: `hist-${entry.id}-${Date.now()}`,
      name: entry.fileName,
      mimeType: "image/jpeg",
      dataUrl: entry.thumbnailDataUrl || "",
      width: entry.width,
      height: entry.height,
      sizeBytes: Math.floor((entry.thumbnailDataUrl.length * 3) / 4),
    };
    const job: ImageJob = {
      id: loaded.id,
      image: loaded,
      rotation: 0,
      highContrast: false,
      text: entry.text,
      hasManualEdits: true,
      language: entry.language,
      uncertainSpots: [],
      hasVerifiedPass: false,
      emptyImage: false,
      isExtracting: false,
      error: null,
    };
    setJobs((prev) => {
      const next = [...prev, job];
      jobsRef.current = next;
      return next;
    });
    setActiveJobId(job.id);
    setOutputScope("current");
  }, []);

  const handleDeleteHistoryEntry = useCallback((id: string) => {
    setHistory((prev) => {
      const next = prev.filter((item) => item.id !== id);
      saveHistory(next);
      return next;
    });
  }, []);

  const handleClearHistory = useCallback(() => {
    setHistory([]);
    saveHistory([]);
  }, []);

  // Writer handlers
  const handleStopWriter = useCallback(() => {
    writerAbortRef.current?.abort();
    writerRequestIdRef.current++;
    setIsWriterRunning(false);
  }, []);

  const handleRunWriter = useCallback(async () => {
    const trimmedInput = writerInput.trim();
    if (!trimmedInput) {
      setWriterError(t.writerNeedTextError);
      return;
    }
    if (writerTask === "custom" && !writerInstruction.trim()) {
      setWriterError(t.writerNeedInstructionError);
      return;
    }

    writerAbortRef.current?.abort();
    const controller = new AbortController();
    writerAbortRef.current = controller;
    const reqId = ++writerRequestIdRef.current;

    setIsWriterRunning(true);
    setWriterError(null);
    setWriterOutput("");

    try {
      const response = await fetch("/api/assist-stream", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          text: trimmedInput,
          task: writerTask,
          instruction: writerInstruction.trim(),
        }),
        signal: controller.signal,
      });

      if (!response.ok) {
        const errPayload = (await response.json().catch(() => ({}))) as { error?: string };
        throw new Error(errPayload.error || t.writerErrorTitle);
      }
      if (!response.body) {
        throw new Error(t.writerErrorTitle);
      }

      const reader = response.body.getReader();
      const decoder = new TextDecoder();
      let buffer = "";
      let accumulated = "";

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        if (reqId !== writerRequestIdRef.current) return;

        buffer += decoder.decode(value, { stream: true });
        const chunks = buffer.split("\n\n");
        buffer = chunks.pop() ?? "";

        for (const chunk of chunks) {
          const line = chunk.split("\n").find((l) => l.startsWith("data:"));
          if (!line) continue;
          const jsonStr = line.slice(5).trim();
          if (!jsonStr) continue;
          let event: { type?: string; text?: string; error?: string };
          try {
            event = JSON.parse(jsonStr);
          } catch {
            continue;
          }
          if (event.type === "delta" && typeof event.text === "string") {
            accumulated += event.text;
            setWriterOutput(accumulated);
          } else if (event.type === "error") {
            throw new Error(event.error || t.writerErrorTitle);
          }
        }
      }
    } catch (err) {
      if (
        reqId !== writerRequestIdRef.current ||
        (err instanceof DOMException && err.name === "AbortError")
      ) {
        return;
      }
      setWriterError(err instanceof Error ? err.message : t.writerErrorTitle);
    } finally {
      if (reqId === writerRequestIdRef.current) {
        setIsWriterRunning(false);
      }
    }
  }, [
    t.writerErrorTitle,
    t.writerNeedInstructionError,
    t.writerNeedTextError,
    writerInput,
    writerInstruction,
    writerTask,
  ]);

  const handleCopyWriterOutput = useCallback(async () => {
    if (!writerOutput) return;
    const ok = await copyTextToClipboard(writerOutput);
    if (ok) {
      setWriterCopied(true);
      if (writerCopiedTimerRef.current) window.clearTimeout(writerCopiedTimerRef.current);
      writerCopiedTimerRef.current = window.setTimeout(() => setWriterCopied(false), 2000);
    } else {
      showToast(t.toastCopyFallback);
    }
  }, [showToast, t.toastCopyFallback, writerOutput]);

  const handleDownloadWriterOutput = useCallback(() => {
    if (!writerOutput) return;
    const blob = new Blob([writerOutput], { type: "text/plain;charset=utf-8" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.href = url;
    link.download = `rania-writer-${writerTask}.txt`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  }, [writerOutput, writerTask]);

  const handlePasteTextButton = useCallback(async () => {
    try {
      if (!navigator.clipboard || typeof navigator.clipboard.readText !== "function") {
        showToast(t.toastPasteHint);
        return;
      }
      const clipText = await navigator.clipboard.readText();
      if (clipText.trim()) {
        setWriterInput(clipText);
        setWriterError(null);
      } else {
        showToast(t.toastNoClipboardText);
      }
    } catch {
      showToast(t.toastCopyFallback);
    }
  }, [showToast, t.toastCopyFallback, t.toastNoClipboardText, t.toastPasteHint]);

  const handleSendExtractedToWriter = useCallback(() => {
    const payload = isAllScope ? combinedText : activeJob?.text || combinedText;
    if (!payload.trim()) return;
    setWriterInput(payload);
    setWriterOutput("");
    setWriterError(null);
    setActiveTab("writer");
  }, [activeJob, combinedText, isAllScope]);

  // Global clipboard paste (appends images to multi-image queue)
  useEffect(() => {
    const onPaste = (e: ClipboardEvent) => {
      const items = e.clipboardData?.items;
      if (!items) return;
      const files: File[] = [];
      for (const item of Array.from(items)) {
        if (item.type.startsWith("image/")) {
          const file = item.getAsFile();
          if (file) {
            const ext = item.type.split("/")[1]?.replace("jpeg", "jpg") || "png";
            files.push(
              file.name && file.name !== "image.png"
                ? file
                : new File([file], `pasted-${Date.now()}-${files.length + 1}.${ext}`, {
                    type: item.type,
                  }),
            );
          }
        }
      }
      if (files.length > 0) {
        e.preventDefault();
        void handleSelectFiles(files);
      }
    };
    window.addEventListener("paste", onPaste);
    return () => window.removeEventListener("paste", onPaste);
  }, [handleSelectFiles]);

  // Global keyboard shortcuts
  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setShowHistory(false);
        setShowShortcuts(false);
        return;
      }
      const mod = e.ctrlKey || e.metaKey;
      if (mod && e.key === "Enter") {
        if (activeTab === "extract" && activeJob && !activeJob.isExtracting) {
          e.preventDefault();
          handleExtractActive();
          return;
        }
        if (activeTab === "writer" && writerInput.trim() && !isWriterRunning) {
          e.preventDefault();
          void handleRunWriter();
          return;
        }
      }
      if (mod && e.shiftKey && e.key.toLowerCase() === "c") {
        if (activeTab === "extract" && displayedText) {
          e.preventDefault();
          void handleCopyText();
        } else if (activeTab === "writer" && writerOutput) {
          e.preventDefault();
          void handleCopyWriterOutput();
        }
      }
    };
    window.addEventListener("keydown", onKeyDown);
    return () => window.removeEventListener("keydown", onKeyDown);
  }, [
    activeJob,
    activeTab,
    displayedText,
    handleCopyText,
    handleCopyWriterOutput,
    handleExtractActive,
    handleRunWriter,
    isWriterRunning,
    writerInput,
    writerOutput,
  ]);

  // Global window drag-and-drop (supports dropping multiple files)
  useEffect(() => {
    const hasFiles = (e: DragEvent) =>
      Boolean(e.dataTransfer && Array.from(e.dataTransfer.types).includes("Files"));

    const onDragEnter = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragCounterRef.current += 1;
      setIsWindowDragging(true);
    };
    const onDragOver = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
    };
    const onDragLeave = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      dragCounterRef.current = Math.max(0, dragCounterRef.current - 1);
      if (dragCounterRef.current === 0) {
        setIsWindowDragging(false);
      }
    };
    const onDrop = (e: DragEvent) => {
      if (!hasFiles(e)) return;
      e.preventDefault();
      dragCounterRef.current = 0;
      setIsWindowDragging(false);
      const files = e.dataTransfer?.files ? Array.from(e.dataTransfer.files) : [];
      if (files.length > 0) {
        void handleSelectFiles(files);
      }
    };

    window.addEventListener("dragenter", onDragEnter);
    window.addEventListener("dragover", onDragOver);
    window.addEventListener("dragleave", onDragLeave);
    window.addEventListener("drop", onDrop);
    return () => {
      window.removeEventListener("dragenter", onDragEnter);
      window.removeEventListener("dragover", onDragOver);
      window.removeEventListener("dragleave", onDragLeave);
      window.removeEventListener("drop", onDrop);
    };
  }, [handleSelectFiles]);

  return (
    <div
      dir={uiLang === "ar" ? "rtl" : "ltr"}
      className="min-h-screen lg:h-screen flex flex-col bg-[#F5F6F8] text-[#111318]"
    >
      {/* Top Bar Contract: 3 zones */}
      <header className="h-[60px] px-4 sm:px-6 bg-white border-b border-[#DFE3E8] flex items-center justify-between gap-4 sm:gap-8 shrink-0">
        <a
          href="#top"
          onClick={(e) => {
            e.preventDefault();
            setShowHistory(false);
            setShowShortcuts(false);
          }}
          dir="ltr"
          className="font-display text-lg font-bold tracking-tight text-[#111318] whitespace-nowrap shrink-0"
        >
          {t.brandName}
        </a>

        <nav
          aria-label="Primary"
          className="flex items-center gap-4 sm:gap-6 text-sm font-medium overflow-x-auto"
        >
          <button
            type="button"
            onClick={() => {
              setActiveTab("extract");
              setShowHistory(false);
              setShowShortcuts(false);
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              activeTab === "extract" && !showHistory && !showShortcuts
                ? "text-[#111318] underline decoration-[#1D4ED8] decoration-2 underline-offset-[20px]"
                : "text-[#5A6270] hover:text-[#111318]"
            }`}
          >
            {t.navExtract}
          </button>
          <button
            type="button"
            onClick={() => {
              setActiveTab("writer");
              setShowHistory(false);
              setShowShortcuts(false);
            }}
            className={`whitespace-nowrap shrink-0 transition-colors ${
              activeTab === "writer" && !showHistory && !showShortcuts
                ? "text-[#111318] underline decoration-[#1D4ED8] decoration-2 underline-offset-[20px]"
                : "text-[#5A6270] hover:text-[#111318]"
            }`}
          >
            {t.navWriter}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowShortcuts(false);
              setShowHistory(true);
            }}
            className="hidden md:inline text-[#5A6270] hover:text-[#111318] transition-colors whitespace-nowrap shrink-0 tabular-nums"
          >
            {history.length > 0 ? t.navRecentWithCount(history.length) : t.navRecent}
          </button>
          <button
            type="button"
            onClick={() => {
              setShowHistory(false);
              setShowShortcuts(true);
            }}
            className="hidden lg:inline text-[#5A6270] hover:text-[#111318] transition-colors whitespace-nowrap shrink-0"
          >
            {t.navShortcuts}
          </button>
          <button
            type="button"
            onClick={() => setUiLang((prev) => (prev === "ar" ? "en" : "ar"))}
            className="text-[#1D4ED8] hover:text-[#1E40AF] transition-colors whitespace-nowrap shrink-0"
          >
            {t.switchLangLabel}
          </button>
        </nav>

        <div className="flex items-center shrink-0">
          <button
            type="button"
            onClick={activeTab === "writer" ? handlePasteTextButton : handlePasteFromButton}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#111318] hover:bg-[#232730] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
          >
            <ClipboardPaste className="w-3.5 h-3.5" />
            {activeTab === "writer" ? t.pasteTextBtn : t.pasteImageBtn}
          </button>
        </div>
      </header>

      <main className="flex-1 min-h-0 p-4 sm:p-5 lg:p-6">
        {activeTab === "extract" ? (
          <div className="h-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-stretch">
            <ImagePane
              t={t}
              uiLang={uiLang}
              jobs={jobs}
              activeJobId={activeJob?.id ?? null}
              onSelectJob={(id) => {
                setActiveJobId(id);
                setOutputScope("current");
              }}
              onMoveJob={handleMoveJob}
              onRemoveJob={handleRemoveJob}
              onRotateActive={() => {
                if (!activeJob) return;
                updateJob(activeJob.id, { rotation: (activeJob.rotation + 90) % 360 });
              }}
              onToggleContrastActive={() => {
                if (!activeJob) return;
                updateJob(activeJob.id, { highContrast: !activeJob.highContrast });
              }}
              onSelectFiles={(files) => void handleSelectFiles(files)}
              onPasteRequest={() => void handlePasteFromButton()}
              onSelectSample={handleSelectSample}
              onClearAll={handleClearAllJobs}
            />

            <TextPane
              t={t}
              uiLang={uiLang}
              hasImage={Boolean(activeJob)}
              totalImages={jobs.length}
              scope={outputScope}
              onChangeScope={setOutputScope}
              includePageHeaders={includePageHeaders}
              onTogglePageHeaders={() => setIncludePageHeaders((prev) => !prev)}
              text={displayedText}
              onChangeText={(next) => {
                if (!activeJob || isAllScope) return;
                updateJob(activeJob.id, { text: next, hasManualEdits: true });
              }}
              mode={mode}
              onChangeMode={handleChangeMode}
              verify={verify}
              onToggleVerify={() => setVerify((prev) => !prev)}
              language={activeJob?.language ?? ""}
              uncertainSpots={activeJob?.uncertainSpots ?? []}
              hasVerifiedPass={activeJob?.hasVerifiedPass ?? false}
              isExtracting={displayedIsExtracting}
              error={activeJob?.error ?? null}
              emptyImage={activeJob?.emptyImage ?? false}
              onExtract={handleExtractActive}
              onExtractAll={handleExtractAll}
              onCopy={() => void handleCopyText()}
              copied={copied}
              onDownload={handleDownloadText}
              onClearText={() => {
                if (!activeJob || isAllScope) return;
                updateJob(activeJob.id, {
                  text: "",
                  hasManualEdits: false,
                  uncertainSpots: [],
                  hasVerifiedPass: false,
                });
              }}
              onSendToWriter={handleSendExtractedToWriter}
            />
          </div>
        ) : (
          <WriterPane
            t={t}
            uiLang={uiLang}
            inputText={writerInput}
            onChangeInputText={setWriterInput}
            outputText={writerOutput}
            onChangeOutputText={setWriterOutput}
            task={writerTask}
            onChangeTask={(nextTask) => {
              setWriterTask(nextTask);
              setWriterError(null);
            }}
            instruction={writerInstruction}
            onChangeInstruction={setWriterInstruction}
            isRunning={isWriterRunning}
            error={writerError}
            onRun={() => void handleRunWriter()}
            onStop={handleStopWriter}
            onCopyOutput={() => void handleCopyWriterOutput()}
            copied={writerCopied}
            onDownloadOutput={handleDownloadWriterOutput}
            onUseOutputAsInput={() => {
              if (writerOutput.trim()) {
                setWriterInput(writerOutput);
                setWriterOutput("");
                setWriterError(null);
              }
            }}
            extractedTextAvailable={Boolean(combinedText.trim())}
            onImportExtracted={() => {
              setWriterInput(combinedText);
              setWriterError(null);
            }}
          />
        )}
      </main>

      {isWindowDragging && (
        <div className="fixed inset-0 z-50 bg-[#1D4ED8]/10 backdrop-blur-[2px] flex items-center justify-center pointer-events-none p-6">
          <div className="bg-white border-2 border-dashed border-[#1D4ED8] rounded-2xl px-10 py-8 text-center shadow-lg">
            <p className="font-display text-lg font-semibold text-[#111318]">
              {t.dropAnywhereTitle}
            </p>
            <p className="mt-1 text-sm text-[#5A6270]">{t.dropAnywhereMultiSubtitle}</p>
          </div>
        </div>
      )}

      {toast && (
        <div
          role="status"
          aria-live="polite"
          className="fixed bottom-5 left-1/2 -translate-x-1/2 z-50 px-4 py-2.5 rounded-lg bg-[#111318] text-white text-xs font-medium shadow-lg whitespace-nowrap"
        >
          {toast}
        </div>
      )}

      {showHistory && (
        <HistoryView
          t={t}
          uiLang={uiLang}
          entries={history}
          onClose={() => setShowHistory(false)}
          onCopyEntry={(id, entryText) => void handleCopyHistoryEntry(id, entryText)}
          copiedId={copiedHistoryId}
          onOpenEntry={handleOpenHistoryEntry}
          onDeleteEntry={handleDeleteHistoryEntry}
          onClearAll={handleClearHistory}
        />
      )}

      {showShortcuts && <ShortcutsModal t={t} onClose={() => setShowShortcuts(false)} />}
    </div>
  );
}
