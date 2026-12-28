import React, { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  Camera,
  Check,
  ChevronLeft,
  ChevronRight,
  ClipboardPaste,
  Contrast,
  Loader2,
  Maximize2,
  Plus,
  RotateCw,
  Trash2,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import type { Translations } from "../i18n";
import type { ImageJob, UiLanguage } from "../types";
import { formatBytes } from "../utils/imageProcessing";
import { SAMPLE_IMAGES, type SampleDefinition } from "../utils/sampleImages";

interface ImagePaneProps {
  t: Translations;
  uiLang: UiLanguage;
  jobs: ImageJob[];
  activeJobId: string | null;
  onSelectJob: (id: string) => void;
  onMoveJob: (id: string, direction: -1 | 1) => void;
  onRemoveJob: (id: string) => void;
  onRotateActive: () => void;
  onToggleContrastActive: () => void;
  onSelectFiles: (files: File[]) => void;
  onPasteRequest: () => void;
  onSelectSample: (sample: SampleDefinition) => void;
  onClearAll: () => void;
}

const ZOOM_STEPS = [0.5, 0.75, 1, 1.25, 1.5, 2, 2.5, 3, 4];

export function ImagePane({
  t,
  uiLang,
  jobs,
  activeJobId,
  onSelectJob,
  onMoveJob,
  onRemoveJob,
  onRotateActive,
  onToggleContrastActive,
  onSelectFiles,
  onPasteRequest,
  onSelectSample,
  onClearAll,
}: ImagePaneProps) {
  const fileInputRef = useRef<HTMLInputElement>(null);
  const cameraInputRef = useRef<HTMLInputElement>(null);

  const [zoom, setZoom] = useState<number>(1);
  const [fitMode, setFitMode] = useState<boolean>(true);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [isDraggingOver, setIsDraggingOver] = useState<boolean>(false);
  const dragStartRef = useRef<{ x: number; y: number; originX: number; originY: number } | null>(
    null,
  );
  const [isPanning, setIsPanning] = useState<boolean>(false);

  const activeIndex = jobs.findIndex((j) => j.id === activeJobId);
  const activeJob = activeIndex >= 0 ? jobs[activeIndex] : jobs[0] ?? null;
  const image = activeJob?.image ?? null;
  const rotation = activeJob?.rotation ?? 0;
  const highContrast = activeJob?.highContrast ?? false;
  const isExtracting = activeJob?.isExtracting ?? false;

  const handleResetView = () => {
    setFitMode(true);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  useEffect(() => {
    handleResetView();
  }, [activeJobId]);

  const handleZoomIn = () => {
    setFitMode(false);
    setZoom((current) => {
      const next = ZOOM_STEPS.find((step) => step > current + 0.01);
      return next ?? ZOOM_STEPS[ZOOM_STEPS.length - 1];
    });
  };

  const handleZoomOut = () => {
    setFitMode(false);
    setZoom((current) => {
      const reversed = [...ZOOM_STEPS].reverse();
      const next = reversed.find((step) => step < current - 0.01);
      if (!next || next <= 1) {
        setPan({ x: 0, y: 0 });
      }
      return next ?? ZOOM_STEPS[0];
    });
  };

  const handleActualSize = () => {
    setFitMode(false);
    setZoom(1);
    setPan({ x: 0, y: 0 });
  };

  const handleRotateClick = () => {
    handleResetView();
    onRotateActive();
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const selected = e.target.files ? Array.from(e.target.files) : [];
    if (selected.length > 0) {
      onSelectFiles(selected);
    }
    e.target.value = "";
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const dropped = e.dataTransfer.files ? Array.from(e.dataTransfer.files) : [];
    if (dropped.length > 0) {
      onSelectFiles(dropped);
    }
  };

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!image || (fitMode && zoom === 1)) {
      return;
    }
    e.currentTarget.setPointerCapture(e.pointerId);
    dragStartRef.current = {
      x: e.clientX,
      y: e.clientY,
      originX: pan.x,
      originY: pan.y,
    };
    setIsPanning(true);
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!dragStartRef.current) {
      return;
    }
    const dx = e.clientX - dragStartRef.current.x;
    const dy = e.clientY - dragStartRef.current.y;
    setPan({
      x: dragStartRef.current.originX + dx,
      y: dragStartRef.current.originY + dy,
    });
  };

  const handlePointerUp = () => {
    dragStartRef.current = null;
    setIsPanning(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!image || (!e.ctrlKey && !e.metaKey)) {
      return;
    }
    e.preventDefault();
    if (e.deltaY < 0) {
      handleZoomIn();
    } else {
      handleZoomOut();
    }
  };

  const normalizedRot = ((rotation % 360) + 360) % 360;
  const completedCount = jobs.filter((j) => !j.isExtracting && (j.text.trim() || j.emptyImage)).length;
  const anyExtracting = jobs.some((j) => j.isExtracting);

  return (
    <section
      aria-label={t.sourceImageTitle}
      className="flex flex-col bg-white border border-[#DFE3E8] rounded-xl overflow-hidden min-h-[460px] lg:min-h-0 lg:h-full"
    >
      <input
        ref={fileInputRef}
        type="file"
        multiple
        accept="image/png,image/jpeg,image/webp,image/gif,image/bmp,image/tiff"
        className="sr-only"
        onChange={handleFileChange}
      />
      <input
        ref={cameraInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="sr-only"
        onChange={handleFileChange}
      />

      {/* Toolbar */}
      <div className="flex items-center justify-between gap-2 px-4 py-3 border-b border-[#DFE3E8] bg-white shrink-0">
        <div className="flex items-center gap-2 min-w-0">
          <h2 className="text-sm font-semibold text-[#111318] whitespace-nowrap shrink-0">
            {t.sourceImageTitle}
          </h2>
          {jobs.length > 0 && (
            <span className="text-xs text-[#5A6270] whitespace-nowrap shrink-0 tabular-nums">
              ·{" "}
              {jobs.length > 1 && anyExtracting
                ? t.multiExtractedStatus(completedCount, jobs.length)
                : t.imagesCount(jobs.length)}
            </span>
          )}
        </div>

        {image && activeJob ? (
          <div className="flex items-center gap-1 shrink-0">
            <div
              dir="ltr"
              className="flex items-center bg-[#F5F6F8] rounded-lg p-0.5 border border-[#E6E9EE]"
            >
              <button
                type="button"
                onClick={handleZoomOut}
                title={t.zoomOut}
                aria-label={t.zoomOut}
                className="p-1.5 rounded-md text-[#3B424E] hover:text-[#111318] hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                <ZoomOut className="w-3.5 h-3.5" />
              </button>
              <button
                type="button"
                onClick={fitMode ? handleActualSize : handleResetView}
                title={fitMode ? t.switchTo100 : t.fitToFrame}
                className="px-2 py-1 text-xs font-mono tabular-nums font-medium text-[#111318] hover:bg-white rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                {fitMode ? t.fit : `${Math.round(zoom * 100)}%`}
              </button>
              <button
                type="button"
                onClick={handleZoomIn}
                title={t.zoomIn}
                aria-label={t.zoomIn}
                className="p-1.5 rounded-md text-[#3B424E] hover:text-[#111318] hover:bg-white transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] whitespace-nowrap shrink-0"
              >
                <ZoomIn className="w-3.5 h-3.5" />
              </button>
            </div>

            <button
              type="button"
              onClick={handleRotateClick}
              title={t.rotate90}
              aria-label={t.rotate90}
              className="p-2 rounded-lg text-[#3B424E] hover:text-[#111318] hover:bg-[#F5F6F8] transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8] shrink-0"
            >
              <RotateCw className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onToggleContrastActive}
              aria-pressed={highContrast}
              title={highContrast ? t.contrastOriginalTitle : t.contrastBoostTitle}
              className={`inline-flex items-center gap-1.5 px-2 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                highContrast
                  ? "bg-[#111318] text-white"
                  : "text-[#3B424E] hover:text-[#111318] hover:bg-[#F5F6F8]"
              }`}
            >
              <Contrast className="w-3.5 h-3.5" />
              <span className="hidden xl:inline">{t.contrast}</span>
            </button>

            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              title={t.addMoreImages}
              className="inline-flex items-center gap-1 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#1D4ED8] bg-[#EFF6FF] hover:bg-[#DBEAFE] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
            >
              <Plus className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.addMoreImages}</span>
            </button>

            <button
              type="button"
              onClick={() => onRemoveJob(activeJob.id)}
              title={t.removeImage}
              aria-label={t.removeImage}
              className="p-2 rounded-lg text-[#5A6270] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors focus-visible:outline-2 focus-visible:outline-[#B91C1C] shrink-0"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        ) : (
          <span dir="ltr" className="text-xs text-[#5A6270] whitespace-nowrap shrink-0">
            {t.supportedFormats}
          </span>
        )}
      </div>

      {/* Multi-image thumbnail filmstrip */}
      {jobs.length > 0 && (
        <div className="flex items-center gap-2 px-3 py-2 border-b border-[#EEF0F3] bg-[#FAFBFD] overflow-x-auto slim-scroll shrink-0">
          {jobs.map((job, idx) => {
            const isSelected = job.id === activeJob?.id;
            return (
              <div
                key={job.id}
                className={`group relative w-14 h-14 rounded-lg overflow-hidden shrink-0 border transition-all ${
                  isSelected
                    ? "border-[#1D4ED8] ring-2 ring-[#1D4ED8]/20"
                    : "border-[#DFE3E8] hover:border-[#9AA3B2]"
                }`}
              >
                <button
                  type="button"
                  onClick={() => onSelectJob(job.id)}
                  title={`${t.pageLabel(idx + 1)} — ${job.image.name}`}
                  className="w-full h-full block bg-white focus:outline-none"
                >
                  <img
                    src={job.image.dataUrl}
                    alt={job.image.name}
                    className="w-full h-full object-cover"
                  />
                </button>

                {/* Page index */}
                <span className="pointer-events-none absolute bottom-0.5 start-0.5 px-1 py-0 rounded bg-[#111318]/75 text-white text-[10px] font-mono tabular-nums leading-4">
                  {idx + 1}
                </span>

                {/* Extraction status overlay */}
                {job.isExtracting ? (
                  <span className="pointer-events-none absolute top-0.5 start-0.5 w-4 h-4 rounded-full bg-[#1D4ED8] text-white flex items-center justify-center">
                    <Loader2 className="w-2.5 h-2.5 animate-spin" />
                  </span>
                ) : job.error ? (
                  <span className="pointer-events-none absolute top-0.5 start-0.5 w-4 h-4 rounded-full bg-[#B91C1C] text-white flex items-center justify-center">
                    <AlertCircle className="w-2.5 h-2.5" />
                  </span>
                ) : job.text.trim() ? (
                  <span className="pointer-events-none absolute top-0.5 start-0.5 w-4 h-4 rounded-full bg-[#15803D] text-white flex items-center justify-center">
                    <Check className="w-2.5 h-2.5" />
                  </span>
                ) : null}

                {/* Remove individual thumbnail */}
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onRemoveJob(job.id);
                  }}
                  aria-label={`${t.removeImage} ${idx + 1}`}
                  className="absolute top-0.5 end-0.5 w-4 h-4 rounded-full bg-[#111318]/75 hover:bg-[#B91C1C] text-white flex items-center justify-center opacity-0 group-hover:opacity-100 focus:opacity-100 transition-opacity"
                >
                  <X className="w-2.5 h-2.5" />
                </button>
              </div>
            );
          })}

          {/* Quick add tile right beside thumbnails */}
          <button
            type="button"
            onClick={() => fileInputRef.current?.click()}
            title={t.addMoreImages}
            aria-label={t.addMoreImages}
            className="w-14 h-14 rounded-lg border border-dashed border-[#B8C1CE] hover:border-[#1D4ED8] hover:bg-[#EFF6FF] text-[#5A6270] hover:text-[#1D4ED8] flex items-center justify-center shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <Plus className="w-5 h-5" />
          </button>

          {/* Reorder active page when 2+ images */}
          {jobs.length > 1 && activeJob && (
            <div className="ms-auto flex items-center gap-1 ps-2 shrink-0">
              <button
                type="button"
                onClick={() => onMoveJob(activeJob.id, -1)}
                disabled={activeIndex <= 0}
                title={t.moveEarlier}
                aria-label={t.moveEarlier}
                className="p-1.5 rounded-md bg-white border border-[#DFE3E8] text-[#3B424E] hover:text-[#111318] hover:bg-[#EFF1F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                {uiLang === "ar" ? (
                  <ChevronRight className="w-3.5 h-3.5" />
                ) : (
                  <ChevronLeft className="w-3.5 h-3.5" />
                )}
              </button>
              <button
                type="button"
                onClick={() => onMoveJob(activeJob.id, 1)}
                disabled={activeIndex < 0 || activeIndex >= jobs.length - 1}
                title={t.moveLater}
                aria-label={t.moveLater}
                className="p-1.5 rounded-md bg-white border border-[#DFE3E8] text-[#3B424E] hover:text-[#111318] hover:bg-[#EFF1F4] disabled:opacity-35 disabled:cursor-not-allowed transition-colors"
              >
                {uiLang === "ar" ? (
                  <ChevronLeft className="w-3.5 h-3.5" />
                ) : (
                  <ChevronRight className="w-3.5 h-3.5" />
                )}
              </button>
            </div>
          )}
        </div>
      )}

      {/* Main content area */}
      {!image ? (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
          className={`flex-1 flex flex-col items-center justify-center p-6 sm:p-10 transition-colors ${
            isDraggingOver ? "bg-[#EFF6FF]" : "bg-[#FAFBFD]"
          }`}
        >
          <div className="max-w-sm w-full flex flex-col items-center text-center">
            <div
              className={`w-12 h-12 rounded-xl flex items-center justify-center mb-5 transition-colors ${
                isDraggingOver
                  ? "bg-[#1D4ED8] text-white"
                  : "bg-white border border-[#DFE3E8] text-[#1D4ED8]"
              }`}
            >
              <Upload className="w-5 h-5" />
            </div>

            <h3 className="font-display text-lg font-semibold text-[#111318] tracking-tight text-balance">
              {isDraggingOver ? t.dropHeadingActive : t.dropHeadingIdle}
            </h3>
            <p className="mt-2 text-sm text-[#5A6270] leading-relaxed">{t.dropSubtitle}</p>

            <div className="mt-6 flex flex-wrap items-center justify-center gap-2.5">
              <button
                type="button"
                onClick={() => fileInputRef.current?.click()}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <Upload className="w-4 h-4" />
                {t.addImages}
              </button>

              <button
                type="button"
                onClick={onPasteRequest}
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F5F6F8] text-[#111318] border border-[#D4D9E2] text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <ClipboardPaste className="w-4 h-4" />
                {t.paste}
              </button>

              <button
                type="button"
                onClick={() => cameraInputRef.current?.click()}
                className="inline-flex sm:hidden items-center gap-2 px-4 py-2.5 rounded-lg bg-white hover:bg-[#F5F6F8] text-[#111318] border border-[#D4D9E2] text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <Camera className="w-4 h-4" />
                {t.camera}
              </button>
            </div>

            <p className="mt-4 text-xs text-[#5A6270]">
              {t.tipPrefix}{" "}
              <kbd
                dir="ltr"
                className="font-mono text-[11px] font-medium text-[#111318] bg-white border border-[#D4D9E2] rounded px-1.5 py-0.5 inline-block"
              >
                Ctrl+V
              </kbd>{" "}
              {t.tipOr}{" "}
              <kbd
                dir="ltr"
                className="font-mono text-[11px] font-medium text-[#111318] bg-white border border-[#D4D9E2] rounded px-1.5 py-0.5 inline-block"
              >
                ⌘V
              </kbd>{" "}
              {t.tipSuffix}
            </p>

            <div className="mt-8 pt-6 border-t border-[#E6E9EE] w-full">
              <p className="text-xs text-[#5A6270] mb-3">{t.trySample}</p>
              <div className="flex flex-wrap items-center justify-center gap-2">
                {SAMPLE_IMAGES.map((sample) => (
                  <button
                    key={sample.id}
                    type="button"
                    onClick={() => onSelectSample(sample)}
                    className="px-3 py-1.5 rounded-lg bg-white hover:bg-[#F0F2F5] border border-[#DFE3E8] text-xs font-medium text-[#2A303A] transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
                  >
                    {t.sampleLabels[sample.id] ?? sample.label}
                  </button>
                ))}
              </div>
            </div>
          </div>
        </div>
      ) : (
        <div
          onDragOver={(e) => {
            e.preventDefault();
            setIsDraggingOver(true);
          }}
          onDragLeave={() => setIsDraggingOver(false)}
          onDrop={handleDrop}
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerUp}
          onPointerCancel={handlePointerUp}
          onWheel={handleWheel}
          className={`relative flex-1 overflow-hidden light-table-surface select-none flex items-center justify-center ${
            !fitMode || zoom > 1 ? (isPanning ? "cursor-grabbing" : "cursor-grab") : "cursor-default"
          }`}
        >
          <img
            src={image.dataUrl}
            alt={image.name}
            draggable={false}
            style={{
              transform: `translate(${pan.x}px, ${pan.y}px) scale(${fitMode ? 1 : zoom}) rotate(${normalizedRot}deg)`,
              filter: highContrast ? "grayscale(100%) contrast(155%) brightness(106%)" : "none",
            }}
            className={`transition-transform duration-150 ease-out will-change-transform ${
              fitMode ? "max-w-[calc(100%-2rem)] max-h-[calc(100%-2rem)] object-contain" : "max-w-none"
            } shadow-sm bg-white ${isPanning ? "transition-none" : ""}`}
          />

          {isDraggingOver && (
            <div className="absolute inset-0 bg-[#1D4ED8]/10 backdrop-blur-[1px] flex items-center justify-center pointer-events-none">
              <div className="px-4 py-2.5 rounded-lg bg-white border border-[#1D4ED8] text-sm font-medium text-[#1D4ED8] shadow-sm">
                {t.dropToAdd}
              </div>
            </div>
          )}

          {isExtracting && (
            <div className="absolute inset-x-4 bottom-4 flex justify-center pointer-events-none">
              <div className="px-3.5 py-2 rounded-lg bg-[#111318]/90 text-white text-xs font-medium shadow-sm">
                {t.scanningImage}
              </div>
            </div>
          )}

          {!fitMode && (
            <button
              type="button"
              onClick={handleResetView}
              className="absolute bottom-3 end-3 inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/95 hover:bg-white border border-[#D4D9E2] text-xs font-medium text-[#111318] shadow-sm transition-colors whitespace-nowrap shrink-0"
            >
              <Maximize2 className="w-3.5 h-3.5" />
              {t.fitView}
            </button>
          )}
        </div>
      )}

      {/* Footer */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-[#DFE3E8] bg-white text-xs text-[#5A6270] shrink-0">
        {image ? (
          <>
            <div className="flex items-center gap-2 min-w-0 truncate tabular-nums">
              {jobs.length > 1 && (
                <>
                  <span className="whitespace-nowrap shrink-0 font-medium text-[#111318]">
                    {t.pageLabel(activeIndex + 1)}
                  </span>
                  <span aria-hidden="true">·</span>
                </>
              )}
              <span dir="ltr" className="truncate">
                {image.name}
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="whitespace-nowrap shrink-0">
                {image.width} × {image.height} px
              </span>
              <span aria-hidden="true">·</span>
              <span dir="ltr" className="whitespace-nowrap shrink-0">
                {formatBytes(image.sizeBytes)}
              </span>
              {normalizedRot !== 0 && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap shrink-0">{t.rotatedLabel(normalizedRot)}</span>
                </>
              )}
              {highContrast && (
                <>
                  <span aria-hidden="true">·</span>
                  <span className="whitespace-nowrap shrink-0">{t.highContrastLabel}</span>
                </>
              )}
            </div>

            {jobs.length > 1 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-xs font-medium text-[#5A6270] hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0"
              >
                {t.removeAllImages}
              </button>
            )}
          </>
        ) : (
          <span>{t.imageFooterIdle}</span>
        )}
      </div>
    </section>
  );
}
