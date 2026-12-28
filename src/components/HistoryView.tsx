import React, { useMemo, useState } from "react";
import { ArrowUpRight, Check, Copy, Search, Trash2, X } from "lucide-react";
import type { Translations } from "../i18n";
import type { HistoryEntry, UiLanguage } from "../types";
import { countTextStats } from "../utils/imageProcessing";

interface HistoryViewProps {
  t: Translations;
  uiLang: UiLanguage;
  entries: HistoryEntry[];
  onClose: () => void;
  onCopyEntry: (id: string, text: string) => void;
  copiedId: string | null;
  onOpenEntry: (entry: HistoryEntry) => void;
  onDeleteEntry: (id: string) => void;
  onClearAll: () => void;
}

export function HistoryView({
  t,
  uiLang,
  entries,
  onClose,
  onCopyEntry,
  copiedId,
  onOpenEntry,
  onDeleteEntry,
  onClearAll,
}: HistoryViewProps) {
  const [query, setQuery] = useState("");

  const formatTime = (timestamp: number): string => {
    const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
    if (diffSec < 60) {
      return t.justNow;
    }
    const diffMin = Math.floor(diffSec / 60);
    if (diffMin < 60) {
      return t.minutesAgo(diffMin);
    }
    const diffHr = Math.floor(diffMin / 60);
    if (diffHr < 24) {
      return t.hoursAgo(diffHr);
    }
    return new Date(timestamp).toLocaleDateString(uiLang === "ar" ? "ar" : undefined, {
      month: "short",
      day: "numeric",
    });
  };

  const filtered = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!q) {
      return entries;
    }
    return entries.filter(
      (entry) =>
        entry.text.toLowerCase().includes(q) ||
        entry.fileName.toLowerCase().includes(q) ||
        entry.language.toLowerCase().includes(q),
    );
  }, [entries, query]);

  return (
    <div
      className="fixed inset-0 z-40 flex justify-end bg-[#111318]/25 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.historyTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg bg-white h-full border-s border-[#DFE3E8] flex flex-col shadow-xl"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-4 px-5 py-4 border-b border-[#DFE3E8] shrink-0">
          <div>
            <h2 className="font-display text-base font-semibold text-[#111318]">
              {t.historyTitle}
            </h2>
            <p className="text-xs text-[#5A6270] mt-0.5 tabular-nums">
              {t.historyCount(entries.length)}
            </p>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {entries.length > 0 && (
              <button
                type="button"
                onClick={onClearAll}
                className="text-xs font-medium text-[#5A6270] hover:text-[#B91C1C] transition-colors whitespace-nowrap shrink-0 px-2 py-1"
              >
                {t.clearAll}
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              aria-label={t.closeHistory}
              className="p-2 rounded-lg text-[#5A6270] hover:text-[#111318] hover:bg-[#F5F6F8] transition-colors"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        {entries.length > 0 && (
          <div className="px-5 py-3 border-b border-[#EEF0F3] shrink-0">
            <label className="relative block">
              <Search className="w-4 h-4 text-[#8B93A1] absolute start-3 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="search"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={t.searchHistoryPlaceholder}
                className="w-full ps-9 pe-3 py-2 text-sm bg-[#F5F6F8] border border-[#DFE3E8] rounded-lg text-[#111318] placeholder:text-[#8B93A1] focus:outline-none focus:bg-white focus:border-[#1D4ED8]"
              />
            </label>
          </div>
        )}

        <div className="flex-1 overflow-y-auto slim-scroll">
          {entries.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-[#111318]">{t.noHistoryTitle}</p>
              <p className="mt-1 text-xs text-[#5A6270] max-w-xs leading-relaxed">
                {t.noHistorySubtitle}
              </p>
            </div>
          ) : filtered.length === 0 ? (
            <div className="h-full flex flex-col items-center justify-center p-8 text-center">
              <p className="text-sm font-medium text-[#111318]">{t.noSearchMatches}</p>
              <p className="mt-1 text-xs text-[#5A6270]">{t.tryDifferentTerm}</p>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF0F3]">
              {filtered.map((entry) => {
                const stats = countTextStats(entry.text);
                const isCopied = copiedId === entry.id;
                return (
                  <li key={entry.id} className="p-4 hover:bg-[#FAFBFD] transition-colors">
                    <div className="flex items-start gap-3.5">
                      {entry.thumbnailDataUrl ? (
                        <img
                          src={entry.thumbnailDataUrl}
                          alt={entry.fileName}
                          className="w-16 h-16 rounded-lg object-cover border border-[#DFE3E8] bg-[#F5F6F8] shrink-0"
                        />
                      ) : (
                        <div className="w-16 h-16 rounded-lg border border-[#DFE3E8] bg-[#F5F6F8] shrink-0" />
                      )}

                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between gap-2">
                          <p dir="ltr" className="text-sm font-medium text-[#111318] truncate">
                            {entry.fileName}
                          </p>
                          <span className="text-xs text-[#5A6270] whitespace-nowrap shrink-0 tabular-nums">
                            {formatTime(entry.createdAt)}
                          </span>
                        </div>
                        <p className="mt-1 text-xs text-[#5A6270] tabular-nums">
                          {t.wordsLabel(stats.words)} · {t.charsLabel(stats.characters)} ·{" "}
                          {t.modeLabel(entry.mode)}
                          {entry.uncertainCount > 0 ? ` · ${t.flaggedCount(entry.uncertainCount)}` : ""}
                        </p>
                        <p
                          dir="auto"
                          className="mt-2 font-mono text-xs text-[#2A303A] line-clamp-2 whitespace-pre-wrap break-words"
                        >
                          {entry.text || t.emptyEntry}
                        </p>

                        <div className="mt-3 flex items-center gap-2">
                          <button
                            type="button"
                            onClick={() => onCopyEntry(entry.id, entry.text)}
                            className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                              isCopied
                                ? "bg-[#15803D] text-white"
                                : "bg-[#1D4ED8] hover:bg-[#1E40AF] text-white"
                            }`}
                          >
                            {isCopied ? (
                              <>
                                <Check className="w-3 h-3" />
                                {t.copied}
                              </>
                            ) : (
                              <>
                                <Copy className="w-3 h-3" />
                                {t.copy}
                              </>
                            )}
                          </button>

                          <button
                            type="button"
                            onClick={() => onOpenEntry(entry)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-xs font-medium text-[#111318] bg-white hover:bg-[#EFF1F4] border border-[#DFE3E8] transition-colors whitespace-nowrap shrink-0"
                          >
                            {t.open}
                            <ArrowUpRight className="w-3 h-3" />
                          </button>

                          <button
                            type="button"
                            onClick={() => onDeleteEntry(entry.id)}
                            aria-label={`${t.removeImage} ${entry.fileName}`}
                            className="ms-auto p-1.5 rounded-md text-[#8B93A1] hover:text-[#B91C1C] hover:bg-[#FEF2F2] transition-colors"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    </div>
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
