import React, { useMemo, useState } from "react";
import {
  AlertCircle,
  ArrowLeftRight,
  Check,
  Copy,
  Download,
  FileDown,
  Play,
  Square,
} from "lucide-react";
import type { Translations } from "../i18n";
import { containsArabic, type AssistTask, type TextDirection, type UiLanguage } from "../types";
import { countTextStats } from "../utils/imageProcessing";

interface WriterPaneProps {
  t: Translations;
  uiLang: UiLanguage;
  inputText: string;
  onChangeInputText: (next: string) => void;
  outputText: string;
  onChangeOutputText: (next: string) => void;
  task: AssistTask;
  onChangeTask: (next: AssistTask) => void;
  instruction: string;
  onChangeInstruction: (next: string) => void;
  isRunning: boolean;
  error: string | null;
  onRun: () => void;
  onStop: () => void;
  onCopyOutput: () => void;
  copied: boolean;
  onDownloadOutput: () => void;
  onUseOutputAsInput: () => void;
  extractedTextAvailable: boolean;
  onImportExtracted: () => void;
}

export function WriterPane({
  t,
  uiLang,
  inputText,
  onChangeInputText,
  outputText,
  onChangeOutputText,
  task,
  onChangeTask,
  instruction,
  onChangeInstruction,
  isRunning,
  error,
  onRun,
  onStop,
  onCopyOutput,
  copied,
  onDownloadOutput,
  onUseOutputAsInput,
  extractedTextAvailable,
  onImportExtracted,
}: WriterPaneProps) {
  const [outputDir, setOutputDir] = useState<TextDirection>("auto");

  const inputStats = useMemo(() => countTextStats(inputText), [inputText]);
  const outputStats = useMemo(() => countTextStats(outputText), [outputText]);

  const inputHasArabic = useMemo(() => containsArabic(inputText), [inputText]);
  const outputHasArabic = useMemo(() => containsArabic(outputText), [outputText]);

  const effectiveOutputDir: "rtl" | "ltr" = useMemo(() => {
    if (outputDir === "rtl") return "rtl";
    if (outputDir === "ltr") return "ltr";
    if (outputText.trim()) return outputHasArabic ? "rtl" : "ltr";
    return inputText.trim() ? (inputHasArabic ? "rtl" : "ltr") : uiLang === "ar" ? "rtl" : "ltr";
  }, [inputHasArabic, inputText, outputDir, outputHasArabic, outputText, uiLang]);

  const wordDeltaPercent = useMemo(() => {
    if (!inputStats.words || !outputStats.words || isRunning) {
      return null;
    }
    if (inputStats.words === outputStats.words) {
      return null;
    }
    return Math.round(((inputStats.words - outputStats.words) / inputStats.words) * 100);
  }, [inputStats.words, isRunning, outputStats.words]);

  const cycleDir = () => {
    setOutputDir((prev) => (prev === "auto" ? "rtl" : prev === "rtl" ? "ltr" : "auto"));
  };

  const handleQuickPrompt = (prompt: string) => {
    const trimmed = instruction.trim();
    if (!trimmed) {
      onChangeInstruction(prompt);
    } else if (!trimmed.includes(prompt)) {
      onChangeInstruction(`${trimmed} — ${prompt}`);
    }
  };

  return (
    <div className="h-full max-w-[1600px] mx-auto grid grid-cols-1 lg:grid-cols-2 gap-4 lg:gap-5 items-stretch">
      {/* Input & User Request Panel */}
      <section
        aria-label={t.writerInputTitle}
        className="flex flex-col bg-white border border-[#DFE3E8] rounded-xl overflow-hidden min-h-[480px] lg:min-h-0 lg:h-full"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#DFE3E8] bg-white shrink-0">
          <h2 className="text-sm font-semibold text-[#111318] whitespace-nowrap shrink-0">
            {t.writerInputTitle}
          </h2>

          <div className="flex items-center gap-2 shrink-0">
            {extractedTextAvailable && (
              <button
                type="button"
                onClick={onImportExtracted}
                className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-[#EFF6FF] hover:bg-[#DBEAFE] text-[#1D4ED8] text-xs font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8]"
              >
                <FileDown className="w-3.5 h-3.5" />
                {t.writerUseExtracted}
              </button>
            )}
            {inputText && (
              <button
                type="button"
                onClick={() => onChangeInputText("")}
                className="text-xs font-medium text-[#5A6270] hover:text-[#111318] transition-colors whitespace-nowrap shrink-0 px-1.5 py-1"
              >
                {t.clearText}
              </button>
            )}
          </div>
        </div>

        {/* Source text textarea */}
        <textarea
          dir={inputText.trim() ? "auto" : uiLang === "ar" ? "rtl" : "ltr"}
          value={inputText}
          onChange={(e) => onChangeInputText(e.target.value)}
          placeholder={t.writerInputPlaceholder}
          className="flex-1 w-full min-h-[200px] resize-none border-0 bg-white px-4 py-4 text-[15px] leading-7 text-[#111318] placeholder:text-[#8B93A1] focus:outline-none slim-scroll"
        />

        {/* Task selector & Custom Request bar */}
        <div className="border-t border-[#DFE3E8] bg-[#FAFBFD] p-4 space-y-3 shrink-0">
          <div
            role="tablist"
            aria-label={t.writerInstructionLabel}
            className="flex flex-wrap items-center gap-1 p-1 bg-[#EEF0F3] rounded-lg"
          >
            {t.writerTasks.map((item) => {
              const active = task === item.id;
              return (
                <button
                  key={item.id}
                  role="tab"
                  type="button"
                  aria-selected={active}
                  onClick={() => onChangeTask(item.id)}
                  className={`flex-1 min-w-fit px-2.5 py-1.5 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-[#1D4ED8] ${
                    active
                      ? "bg-white text-[#111318] shadow-[0_1px_2px_rgba(16,24,40,0.06)]"
                      : "text-[#5A6270] hover:text-[#111318]"
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </div>

          <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-2">
            <input
              type="text"
              dir="auto"
              value={instruction}
              onChange={(e) => onChangeInstruction(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter" && !e.shiftKey) {
                  e.preventDefault();
                  if (!isRunning) {
                    onRun();
                  }
                }
              }}
              aria-label={t.writerInstructionLabel}
              placeholder={t.writerInstructionPlaceholder[task]}
              className="flex-1 px-3 py-2.5 rounded-lg bg-white border border-[#D4D9E2] text-sm text-[#111318] placeholder:text-[#8B93A1] focus:outline-none focus:border-[#1D4ED8]"
            />

            {isRunning ? (
              <button
                type="button"
                onClick={onStop}
                className="inline-flex items-center justify-center gap-2 px-4 py-2.5 rounded-lg bg-[#111318] hover:bg-[#232730] text-white text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <Square className="w-3.5 h-3.5 fill-current" />
                {t.writerStop}
              </button>
            ) : (
              <button
                type="button"
                onClick={onRun}
                disabled={!inputText.trim() || (task === "custom" && !instruction.trim())}
                className="inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-lg bg-[#1D4ED8] hover:bg-[#1E40AF] text-white text-sm font-medium disabled:opacity-45 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#1D4ED8]"
              >
                <Play className="w-3.5 h-3.5 fill-current" />
                {t.writerRun}
              </button>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {t.writerQuickPrompts.map((prompt) => (
              <button
                key={prompt}
                type="button"
                onClick={() => handleQuickPrompt(prompt)}
                className="px-2.5 py-1 rounded-md bg-white hover:bg-[#EFF1F4] border border-[#E2E6EC] text-[11px] font-medium text-[#4B5360] hover:text-[#111318] transition-colors whitespace-nowrap shrink-0"
              >
                {prompt}
              </button>
            ))}
          </div>
        </div>

        {/* Footer stats */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-[#DFE3E8] bg-white text-xs text-[#5A6270] shrink-0">
          <div className="flex items-center gap-2 tabular-nums truncate">
            <span>{t.wordsLabel(inputStats.words)}</span>
            <span aria-hidden="true">·</span>
            <span>{t.charsLabel(inputStats.characters)}</span>
            <span aria-hidden="true">·</span>
            <span>{t.linesLabel(inputStats.lines)}</span>
          </div>
        </div>
      </section>

      {/* Output Result Panel */}
      <section
        aria-label={t.writerOutputTitle}
        className="flex flex-col bg-white border border-[#DFE3E8] rounded-xl overflow-hidden min-h-[480px] lg:min-h-0 lg:h-full"
      >
        <div className="flex items-center justify-between gap-3 px-4 py-3 border-b border-[#DFE3E8] bg-white shrink-0">
          <div className="flex items-center gap-2 min-w-0">
            <h2 className="text-sm font-semibold text-[#111318] whitespace-nowrap shrink-0">
              {t.writerOutputTitle}
            </h2>
            {isRunning && (
              <span className="text-xs text-[#1D4ED8] whitespace-nowrap shrink-0">
                · {t.writerRunning}
              </span>
            )}
          </div>

          <div className="flex items-center gap-1.5 shrink-0">
            <button
              type="button"
              onClick={cycleDir}
              title={t.dirTitle}
              className="px-2 py-1.5 rounded-lg text-xs font-medium text-[#4B5360] hover:text-[#111318] hover:bg-[#F5F6F8] transition-colors whitespace-nowrap shrink-0"
            >
              {outputDir === "auto" ? t.dirAuto : outputDir === "rtl" ? t.dirRtl : t.dirLtr}
            </button>

            <button
              type="button"
              onClick={onUseOutputAsInput}
              disabled={!outputText || isRunning}
              title={t.writerUseAsInput}
              className="inline-flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg text-xs font-medium text-[#3B424E] hover:text-[#111318] hover:bg-[#F5F6F8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors whitespace-nowrap shrink-0"
            >
              <ArrowLeftRight className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">{t.writerUseAsInput}</span>
            </button>

            <button
              type="button"
              onClick={onDownloadOutput}
              disabled={!outputText}
              title={t.downloadTitle}
              aria-label={t.downloadTitle}
              className="p-1.5 rounded-lg text-[#4B5360] hover:text-[#111318] hover:bg-[#F5F6F8] disabled:opacity-40 disabled:cursor-not-allowed transition-colors shrink-0"
            >
              <Download className="w-4 h-4" />
            </button>

            <button
              type="button"
              onClick={onCopyOutput}
              disabled={!outputText}
              className={`inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap shrink-0 disabled:opacity-45 disabled:cursor-not-allowed focus-visible:outline-2 focus-visible:outline-offset-1 focus-visible:outline-[#1D4ED8] ${
                copied
                  ? "bg-[#15803D] text-white"
                  : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
              }`}
            >
              {copied ? (
                <>
                  <Check className="w-3.5 h-3.5" />
                  {t.copied}
                </>
              ) : (
                <>
                  <Copy className="w-3.5 h-3.5" />
                  {t.copyText}
                </>
              )}
            </button>
          </div>
        </div>

        <div className="relative flex-1 flex flex-col min-h-[260px] overflow-hidden">
          {isRunning && !outputText ? (
            <div className="flex-1 p-5 flex flex-col justify-center gap-3">
              <p className="text-sm font-medium text-[#111318]">{t.writerRunning}</p>
              <div className="space-y-2.5 max-w-md pt-2" aria-hidden="true">
                <div className="h-3.5 w-[90%] rounded bg-[#EFF1F4] animate-pulse" />
                <div className="h-3.5 w-[76%] rounded bg-[#EFF1F4] animate-pulse" />
                <div className="h-3.5 w-[84%] rounded bg-[#EFF1F4] animate-pulse" />
              </div>
            </div>
          ) : error ? (
            <div className="flex-1 p-6 flex flex-col items-center justify-center text-center">
              <div className="w-10 h-10 rounded-xl bg-[#FEF2F2] text-[#B91C1C] flex items-center justify-center mb-3">
                <AlertCircle className="w-5 h-5" />
              </div>
              <h3 className="text-sm font-semibold text-[#111318]">{t.writerErrorTitle}</h3>
              <p className="mt-1.5 text-sm text-[#5A6270] max-w-sm">{error}</p>
              <button
                type="button"
                onClick={onRun}
                className="mt-4 px-4 py-2 rounded-lg bg-[#111318] hover:bg-[#232730] text-white text-xs font-medium transition-colors whitespace-nowrap shrink-0"
              >
                {t.tryAgain}
              </button>
            </div>
          ) : !outputText ? (
            <div className="flex-1 p-8 flex flex-col items-center justify-center text-center">
              <p className="text-sm font-medium text-[#111318]">{t.writerEmptyOutputTitle}</p>
              <p className="mt-1.5 text-xs text-[#5A6270] max-w-xs leading-relaxed">
                {t.writerEmptyOutputSubtitle}
              </p>
            </div>
          ) : (
            <textarea
              dir={outputDir === "auto" ? "auto" : effectiveOutputDir}
              value={outputText}
              onChange={(e) => onChangeOutputText(e.target.value)}
              aria-label={t.writerOutputTitle}
              className="flex-1 w-full h-full resize-none border-0 bg-white px-5 py-5 text-[15px] leading-7 text-[#111318] focus:outline-none slim-scroll"
            />
          )}
        </div>

        {/* Quiet stats footer */}
        <div className="flex items-center justify-between gap-3 px-4 py-2.5 border-t border-[#DFE3E8] bg-white text-xs text-[#5A6270] shrink-0">
          <div className="flex items-center gap-2 tabular-nums truncate">
            <span>{t.wordsLabel(outputStats.words)}</span>
            <span aria-hidden="true">·</span>
            <span>{t.charsLabel(outputStats.characters)}</span>
            <span aria-hidden="true">·</span>
            <span>{t.linesLabel(outputStats.lines)}</span>
            {wordDeltaPercent !== null && (
              <>
                <span aria-hidden="true">·</span>
                <span className="text-[#1D4ED8] font-medium">
                  {t.writerReductionLabel(wordDeltaPercent)}
                </span>
              </>
            )}
          </div>

          {outputText && (
            <button
              type="button"
              onClick={() => onChangeOutputText("")}
              className="text-xs font-medium text-[#5A6270] hover:text-[#111318] transition-colors whitespace-nowrap shrink-0"
            >
              {t.writerClearResult}
            </button>
          )}
        </div>
      </section>
    </div>
  );
}
