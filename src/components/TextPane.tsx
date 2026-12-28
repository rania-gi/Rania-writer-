import React, { useMemo, useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  Copy,
  Download,
  FilePenLine,
  RefreshCw,
  ShieldCheck,
  WrapText,
} from "lucide-react";
import type { Translations } from "../i18n";
import {
  containsArabic,
  MODE_OPTIONS,
  type ExtractMode,
  type OutputScope,
  type TextDirection,
  type UiLanguage,
  type UncertainSpot,
} from "../types";
import { countTextStats } from "../utils/imageProcessing";

interface TextPaneProps {
  t: Translations;
  uiLang: UiLanguage;
  hasImage: boolean;
  totalImages: number;
  scope: OutputScope;
  onChangeScope: (next: OutputScope) => void;
  includePageHeaders: boolean;
  onTogglePageHeaders: () => void;
  text: string;
  onChangeText: (next: string) => void;
  mode: ExtractMode;
  onChangeMode: (next: ExtractMode) => void;
  verify: boolean;
  onToggleVerify: () => void;
  language: string;
  uncertainSpots: UncertainSpot[];
  hasVerifiedPass: boolean;
  isExtracting: boolean;
  error: string | null;
  emptyImage: boolean;
  onExtract: () => void;
  onExtractAll: () => void;
  onCopy: () => void;
  copied: boolean;
  onDownload: () => void;
  onClearText: () => void;
  onSendToWriter: () => void;
}

export function TextPane({
  t,
  uiLang,
  hasImage,
  totalImages,
  scope,
  onChangeScope,
  includePageHeaders,
  onTogglePageHeaders,
  text,
  onChangeText,
  mode,
  onChangeMode,
  verify,
  onToggleVerify,
  language,
  uncertainSpots,
  hasVerifiedPass,
  isExtracting,
  error,
  emptyImage,
  onExtract,
  onExtractAll,
  onCopy,
  copied,
  onDownload,
  onClearText,
  onSendToWriter,
}: TextPaneProps) {
  const textareaRef = useRef<HTMLTextAreaElement>(null);
  const gutterRef = useRef<HTMLDivElement>(null);

  const [useMono, setUseMono] = useState<boolean>(true);
  const [showLineNumbers, setShowLineNumbers] = useState<boolean>(true);
  const [wrapLines, setWrapLines] = useState<boolean>(true);
  const [textDir, setTextDir] = useState<TextDirection>("auto");
  const [activeSpotIndex, setActiveSpotIndex] = useState<number | null>(null);

  const isAllView = totalImages > 1 && scope === "all";

  const stats = useMemo(() => countTextStats(text), [text]);
  const lineCount = Math.max(1, stats.lines || 1);
  const textHasArabic = useMemo(() => containsArabic(text), [text]);

  const effectiveDir: "rtl" | "ltr" = useMemo(() => {
    if (textDir === "rtl") return "rtl";
    if (textDir === "ltr") return "ltr";
    if (text.trim()) return textHasArabic ? "rtl" : "ltr";
    return uiLang === "ar" ? "rtl" : "ltr";
  }, [text, textDir, textHasArabic, uiLang]);

  const cycleDirection = () => {
    setTextDir((prev) => (prev === "auto" ? "rtl" : prev === "rtl" ? "ltr" : "auto"));
  };

  const handleScrollSync = () => {
    if (textareaRef.current && gutterRef.current) {
      gutterRef.current.scrollTop = textareaRef.current.scrollTop;
    }
  };

  const handleJumpToSpot = (spot: UncertainSpot, index: number) => {
    setActiveSpotIndex(index);
    const el = textareaRef.current;
    if (!el || !text) {
      return;
    }

    let startIdx = spot.snippet ? text.indexOf(spot.snippet) : -1;
    let endIdx = startIdx >= 0 ? startIdx + spot.snippet.length : -1;

    if (startIdx < 0) {
      const lines = text.split("\n");
      const targetLine = Math.max(0, Math.min(lines.length - 1, spot.line - 1));
      let offset = 0;
      for (let i = 0; i < targetLine; i++) {
        offset += lines[i].length + 1;
      }
      startIdx = offset;
      endIdx = offset + lines[targetLine].length;
    }

    el.focus();
    el.setSelectionRange(startIdx, endIdx);

    const lineHeight = 26;
    const targetTop = Math.max(0, (spot.line - 3) * lineHeight);
    el.scrollTop = targetTop;
    if (gutterRef.current) {
      gutterRef.current.scrollTop = targetTop;
    }
  };

  const currentModeHint = MODE_OPTIONS.find((m) => m.id === mode)?.hint[uiLang] ?? "";
  const isArabicRendering = effectiveDir === "rtl" || textHasArabic;

  return (
    <section
      aria-label={t.copyText}
      className="flex flex-col bg-white border border-[#DFE3E8] rounded-xl overflow-hidden min-h-[460px] lg:min-h-0 lg:h-full"
    >
      {/* Top toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 px-4 py-3 border-b border-[#DFE3E8] bg-white shrink-0">
        <div
          role="tablist"
          aria-label="Extraction mode"
          className="inline-flex items-center gap-0.5 p-0.5 bg-[#F5F6F8] border border-[#E6E9EE] rounded-lg"
        >
          {MODE_OPTIONS.map((option) => {
            const active = mode === option.id;
            return (
              <button
                key={option.id}
                role="tab"
                type="button"
                aria-selected={active}
                title={option.hint[uiLang]}
                onClick={() => onChangeMode(option.id)}
                className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                  active
                    ? "bg-white text-[#111318] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                    : "text-[#5A6270] hover:text-[#111318]"
                }`}
              >
                {option.label[uiLang]}
              </button>
            );
          })}
        </div>

        <div className="flex items-center gap-2 shrink-0">
          <button
            type="button"
            onClick={onToggleVerify}
            aria-pressed={verify}
            title={t.doubleCheckTitle}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium border transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
              verify
                ? "bg-[#EFF6FF] text-[#1D4ED8] border-[#BFDBFE]"
                : "bg-white text-[#5A6270] border-[#DFE3E8] hover:text-[#111318]"
            }`}
          >
            <ShieldCheck className="w-3.5 h-3.5" />
            {t.doubleCheck}
          </button>

          <button
            type="button"
            onClick={isAllView ? onExtractAll : onExtract}
            disabled={!hasImage || isExtracting}
            title={isAllView ? t.extractAllMissing : `${t.extract} (Ctrl+Enter)`}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium bg-[#F5F6F8] hover:bg-[#E9ECEF] text-[#111318] border border-[#DFE3E8] disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <RefreshCw className={`w-3.5 h-3.5 ${isExtracting ? "animate-spin" : ""}`} />
            {isExtracting
              ? t.reading
              : isAllView
                ? t.extractAllMissing
                : text
                  ? t.reExtract
                  : t.extract}
          </button>
        </div>
      </div>

      {/* Multi-image scope switcher (visible only when 2+ images loaded) */}
      {totalImages > 1 && (
        <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-[#EEF0F3] bg-white shrink-0">
          <div className="inline-flex items-center gap-0.5 p-0.5 bg-[#F5F6F8] border border-[#E6E9EE] rounded-lg">
            <button
              type="button"
              onClick={() => onChangeScope("current")}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 ${
                scope === "current"
                  ? "bg-white text-[#111318] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                  : "text-[#5A6270] hover:text-[#111318]"
              }`}
            >
              {t.scopeCurrent}
            </button>
            <button
              type="button"
              onClick={() => onChangeScope("all")}
              className={`px-2.5 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 tabular-nums ${
                scope === "all"
                  ? "bg-white text-[#111318] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                  : "text-[#5A6270] hover:text-[#111318]"
              }`}
            >
              {t.scopeAll(totalImages)}
            </button>
          </div>

          {isAllView && (
            <button
              type="button"
              onClick={onTogglePageHeaders}
              aria-pressed={includePageHeaders}
              className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                includePageHeaders
                  ? "bg-[#EFF6FF] text-[#1D4ED8]"
                  : "text-[#5A6270] hover:text-[#111318] hover:bg-[#F5F6F8]"
              }`}
            >
              {t.includePageHeaders}
            </button>
          )}
        </div>
      )}

      {/* Sub-toolbar */}
      <div className="flex items-center justify-between gap-2 px-4 py-2 border-b border-[#EEF0F3] bg-[#FAFBFD] shrink-0 overflow-x-auto">
        <div className="flex items-center gap-1 shrink-0">
          <button
            type="button"
            onClick={() => setUseMono((v) => !v)}
            title={t.monoTitle}
            className="px-2 py-1 rounded text-xs font-medium text-[#4B5360] hover:text-[#111318] hover:bg-[#ECEFF3] transition-colors whitespace-nowrap shrink-0"
          >
            {useMono ? t.mono : t.sans}
          </button>
          <span aria-hidden="true" className="text-[#CBD2DB] text-xs">
            ·
          </span>
          <button
            type="button"
            onClick={cycleDirection}
            title={t.dirTitle}
            className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              textDir !== "auto"
                ? "text-[#111318] bg-[#ECEFF3]"
                : "text-[#5A6270] hover:text-[#111318] hover:bg-[#ECEFF3]"
            }`}
          >
            {textDir === "auto" ? t.dirAuto : textDir === "rtl" ? t.dirRtl : t.dirLtr}
          </button>
          <button
            type="button"
            onClick={() => setShowLineNumbers((v) => !v)}
            aria-pressed={showLineNumbers}
            className={`px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              showLineNumbers
                ? "text-[#111318] bg-[#ECEFF3]"
                : "text-[#5A6270] hover:text-[#111318] hover:bg-[#ECEFF3]"
            }`}
          >
            {t.lines}
          </button>
          <button
            type="button"
            onClick={() => setWrapLines((v) => !v)}
            aria-pressed={wrapLines}
            title={t.wrapTitle}
            className={`inline-flex items-center gap-1 px-2 py-1 rounded text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
              wrapLines
                ? "text-[#111318] bg-[#ECEFF3]"
                : "text-[#5A6270] hover:text-[#111318] hover:bg-[#ECEFF3]"
            }`}
          >
            <WrapText className="w-3 h-3" />
            {t.wrap}
          </button>
        </div>

        <div className="flex items-center gap-1.5 shrink-0">
          <button
            type="button"
            onClick={onDownload}
            disabled={!text}
            title={t.downloadTitle}
            aria-label={t.downloadTitle}
            className="p-1.5 rounded-lg text-[#4B5360] hover:text-[#111318] hover:bg-[#ECEFF3] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
          >
            <Download className="w-4 h-4" />
          </button>
          <button
            type="button"
            onClick={onCopy}
            disabled={!text}
            className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
              copied
                ? "bg-[#15803D] text-white"
                : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
            }`}
          >
            {copied ? (
              <>
                <Check className="w-3.5 h-3.5" />
                {isAllView ? t.copiedAll : t.copied}
              </>
            ) : (
              <>
                <Copy className="w-3.5 h-3.5" />
                {isAllView ? t.copyAll : t.copyText}
              </>
            )}
          </button>
        </div>
      </div>

      {/* Main editor surface */}
      <div className="relative flex-1 flex flex-col min-h-[260px] overflow-hidden">
        {isExtracting && !text ? (
          <div className="flex-1 p-5 flex flex-col gap-3.5 justify-center bg-white">
            <div className="max-w-md space-y-2.5 w-full">
              <p className="text-sm font-medium text-[#111318]">
                {verify ? t.readingAndChecking : t.readingSimple}
              </p>
              <p className="text-xs text-[#5A6270]">{currentModeHint}</p>
              <div className="pt-3 space-y-2.5" aria-hidden="true">
                <div className="h-3.5 w-[92%] rounded bg-[#EFF1F4] animate-pulse" />
                <div className="h-3.5 w-[78%] rounded bg-[#EFF1F4] animate-pulse" />
                <div className="h-3.5 w-[86%] rounded bg-[#EFF1F4] animate-pulse" />
                <div className="h-3.5 w-[64%] rounded bg-[#EFF1F4] animate-pulse" />
              </div>
            </div>
          </div>
        ) : error && !isAllView ? (
          <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
            <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mb-3">
              <AlertCircle className="w-5 h-5" />
            </div>
            <h3 className="text-sm font-semibold text-[#111318]">{t.errorTitle}</h3>
            <p className="mt-1.5 text-sm text-[#5A6270] max-w-sm">{error}</p>
            {hasImage && (
              <button
                type="button"
                onClick={onExtract}
                className="mt-4 inline-flex items-center gap-1.5 px-4 py-2 rounded-lg bg-[#111318] hover:bg-[#232730] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                {t.tryAgain}
              </button>
            )}
          </div>
        ) : !hasImage && !text ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-white">
            <p className="text-sm font-medium text-[#111318]">{t.emptyEditorTitle}</p>
            <p className="mt-1.5 text-xs text-[#5A6270] max-w-xs leading-relaxed">
              {t.emptyEditorSubtitle}
            </p>
          </div>
        ) : emptyImage && !text && !isAllView ? (
          <div className="flex-1 p-8 flex flex-col items-center justify-center text-center bg-white">
            <p className="text-sm font-medium text-[#111318]">{t.noTextFoundTitle}</p>
            <p className="mt-1.5 text-xs text-[#5A6270] max-w-xs leading-relaxed">
              {t.noTextFoundSubtitle}
            </p>
            <button
              type="button"
              onClick={onExtract}
              className="mt-4 inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-[#F5F6F8] hover:bg-[#E9ECEF] border border-[#DFE3E8] text-xs font-medium text-[#111318] transition-colors whitespace-nowrap shrink-0"
            >
              <RefreshCw className="w-3.5 h-3.5" />
              {t.scanAgain}
            </button>
          </div>
        ) : (
          <div dir={effectiveDir} className="flex-1 flex min-h-0 overflow-hidden bg-white">
            {showLineNumbers && (
              <div
                ref={gutterRef}
                aria-hidden="true"
                className="w-10 py-4 px-2 text-center select-none overflow-hidden bg-[#FAFBFD] border-e border-[#EEF0F3] text-[12px] leading-[26px] font-mono tabular-nums text-[#8B93A1] shrink-0"
              >
                {Array.from({ length: lineCount }, (_, idx) => (
                  <div key={idx}>{idx + 1}</div>
                ))}
              </div>
            )}
            <textarea
              ref={textareaRef}
              dir={textDir === "auto" ? "auto" : effectiveDir}
              value={text}
              readOnly={isAllView}
              onChange={(e) => {
                if (!isAllView) {
                  onChangeText(e.target.value);
                  setActiveSpotIndex(null);
                }
              }}
              onScroll={handleScrollSync}
              spellCheck={false}
              autoCapitalize="off"
              autoComplete="off"
              autoCorrect="off"
              wrap={wrapLines ? "soft" : "off"}
              aria-label={isAllView ? t.copyAll : t.copyText}
              placeholder={t.textareaPlaceholder}
              className={`flex-1 w-full h-full resize-none border-0 bg-white px-4 py-4 leading-[26px] text-[#111318] placeholder:text-[#8B93A1] focus:outline-none slim-scroll ${
                isArabicRendering
                  ? useMono
                    ? "font-mono text-[15px]"
                    : "font-sans text-[15px]"
                  : useMono
                    ? "font-mono text-[14px]"
                    : "font-sans text-[14px]"
              } ${wrapLines ? "whitespace-pre-wrap" : "whitespace-pre overflow-x-auto"}`}
            />
          </div>
        )}

        {/* Verification review panel (per active image) */}
        {!isAllView && !isExtracting && !error && hasVerifiedPass && text && (
          <div className="border-t border-[#DFE3E8] bg-[#FAFBFD] shrink-0 max-h-[168px] overflow-y-auto slim-scroll">
            {uncertainSpots.length === 0 ? (
              <div className="flex items-center gap-2 px-4 py-2.5 text-xs text-[#166534]">
                <Check className="w-3.5 h-3.5 shrink-0" />
                <span>{t.verifyPassed}</span>
              </div>
            ) : (
              <div className="px-4 py-2.5">
                <div className="flex items-center justify-between gap-2 mb-1.5">
                  <span className="text-xs font-semibold text-[#92400E]">
                    {t.verifyFlagged(uncertainSpots.length)}
                  </span>
                  <span className="text-[11px] text-[#5A6270]">{t.clickToHighlight}</span>
                </div>
                <ul className="divide-y divide-[#E6E9EE]">
                  {uncertainSpots.map((spot, idx) => (
                    <li key={`${spot.line}-${idx}`}>
                      <button
                        type="button"
                        onClick={() => handleJumpToSpot(spot, idx)}
                        className={`w-full text-start py-1.5 px-1.5 -mx-1.5 rounded flex items-baseline gap-2.5 text-xs transition-colors ${
                          activeSpotIndex === idx ? "bg-[#FEF3C7]/70" : "hover:bg-[#EFF1F4]"
                        }`}
                      >
                        <span
                          dir="ltr"
                          className="font-mono tabular-nums text-[#5A6270] shrink-0"
                        >
                          L{spot.line}
                        </span>
                        <span
                          dir="auto"
                          className="font-mono text-[#111318] shrink-0 max-w-[160px] truncate"
                        >
                          {spot.snippet}
                        </span>
                        <span dir="auto" className="text-[#5A6270] truncate">
                          {spot.reason}
                        </span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            )}
          </div>
        )}
      </div>

      {/* Footer stats */}
      <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-[#DFE3E8] bg-white text-xs text-[#5A6270] shrink-0">
        <div className="flex items-center gap-2 tabular-nums truncate">
          <span>{t.wordsLabel(stats.words)}</span>
          <span aria-hidden="true">·</span>
          <span>{t.charsLabel(stats.characters)}</span>
          <span aria-hidden="true">·</span>
          <span>{t.linesLabel(stats.lines)}</span>
          {!isAllView && language && language !== "Auto" && language !== "None" && (
            <>
              <span aria-hidden="true">·</span>
              <span className="truncate">{language}</span>
            </>
          )}
        </div>

        {text && (
          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onSendToWriter}
              disabled={isExtracting && !isAllView}
              title={t.sendToWriterTitle}
              className="inline-flex items-center gap-1 text-xs font-medium text-[#1D4ED8] hover:text-[#1E40AF] disabled:opacity-45 transition-colors whitespace-nowrap shrink-0"
            >
              <FilePenLine className="w-3.5 h-3.5" />
              {isAllView ? t.sendAllToWriter : t.sendToWriter}
            </button>
            {!isAllView && (
              <button
                type="button"
                onClick={onClearText}
                className="text-xs font-medium text-[#5A6270] hover:text-[#111318] transition-colors whitespace-nowrap shrink-0"
              >
                {t.clearText}
              </button>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
