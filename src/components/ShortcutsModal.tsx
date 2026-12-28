import React from "react";
import { X } from "lucide-react";
import type { Translations } from "../i18n";

interface ShortcutsModalProps {
  t: Translations;
  onClose: () => void;
}

export function ShortcutsModal({ t, onClose }: ShortcutsModalProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-[#111318]/25 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-label={t.shortcutsTitle}
      onClick={onClose}
    >
      <div
        className="w-full max-w-md bg-white border border-[#DFE3E8] rounded-xl shadow-xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between px-5 py-4 border-b border-[#DFE3E8]">
          <h2 className="font-display text-base font-semibold text-[#111318]">
            {t.shortcutsTitle}
          </h2>
          <button
            type="button"
            onClick={onClose}
            aria-label={t.closeShortcuts}
            className="p-1.5 rounded-lg text-[#5A6270] hover:text-[#111318] hover:bg-[#F5F6F8] transition-colors"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 space-y-6">
          <div>
            <h3 className="text-xs font-semibold text-[#5A6270] mb-3">
              {t.keyboardShortcutsHeading}
            </h3>
            <ul className="divide-y divide-[#EEF0F3]">
              {t.shortcuts.map((item) => (
                <li key={item.label} className="flex items-center justify-between gap-4 py-2.5">
                  <span className="text-sm text-[#2A303A]">{item.label}</span>
                  <div dir="ltr" className="flex items-center gap-1 shrink-0">
                    {item.keys.map((key) => (
                      <kbd
                        key={key}
                        className="font-mono text-[11px] font-medium text-[#111318] bg-[#F5F6F8] border border-[#D4D9E2] rounded px-1.5 py-0.5 whitespace-nowrap"
                      >
                        {key}
                      </kbd>
                    ))}
                  </div>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <h3 className="text-xs font-semibold text-[#5A6270] mb-2.5">{t.tipsHeading}</h3>
            <ul className="space-y-2 text-xs text-[#4B5360] leading-relaxed list-disc ps-4">
              {t.tips.map((tip) => (
                <li key={tip}>{tip}</li>
              ))}
            </ul>
          </div>
        </div>
      </div>
    </div>
  );
}
