export type ExtractMode = "verbatim" | "layout" | "code" | "table";
export type UiLanguage = "ar" | "en";
export type TextDirection = "auto" | "rtl" | "ltr";
export type WorkspaceTab = "extract" | "writer";
export type AssistTask = "summarize" | "proofread" | "rewrite" | "bullets" | "custom";

export interface UncertainSpot {
  line: number;
  snippet: string;
  reason: string;
}

export interface LoadedImage {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  width: number;
  height: number;
  sizeBytes: number;
  isSample?: boolean;
}

export interface ImageJob {
  id: string;
  image: LoadedImage;
  rotation: number;
  highContrast: boolean;
  text: string;
  hasManualEdits: boolean;
  language: string;
  uncertainSpots: UncertainSpot[];
  hasVerifiedPass: boolean;
  emptyImage: boolean;
  isExtracting: boolean;
  error: string | null;
}

export type OutputScope = "current" | "all";

export interface ExtractResponse {
  exactText: string;
  language: string;
  uncertainSpots: UncertainSpot[];
  emptyImage: boolean;
}

export interface HistoryEntry {
  id: string;
  createdAt: number;
  fileName: string;
  mode: ExtractMode;
  language: string;
  text: string;
  thumbnailDataUrl: string;
  width: number;
  height: number;
  uncertainCount: number;
}

export const MODE_OPTIONS: {
  id: ExtractMode;
  label: Record<UiLanguage, string>;
  hint: Record<UiLanguage, string>;
}[] = [
  {
    id: "verbatim",
    label: { en: "Exact", ar: "دقيق" },
    hint: {
      en: "Copy every character and line break as shown.",
      ar: "نسخ كل حرف وسطْر كما يظهر في الصورة تماماً.",
    },
  },
  {
    id: "layout",
    label: { en: "Layout", ar: "التنسيق" },
    hint: {
      en: "Preserve columns, alignment, and spacing.",
      ar: "الحفاظ على الأعمدة والمحاذاة والمسافات.",
    },
  },
  {
    id: "code",
    label: { en: "Code", ar: "كود" },
    hint: {
      en: "Keep indentation, brackets, and symbols exact.",
      ar: "الحفاظ على المسافات البادئة والأقواس والرموز بدقة.",
    },
  },
  {
    id: "table",
    label: { en: "Table", ar: "جدول" },
    hint: {
      en: "Extract rows as tab-separated values for spreadsheets.",
      ar: "استخراج الصفوف كقيم مفصولة بعلامة جدولة للنسخ في الجداول.",
    },
  },
];

const ARABIC_CHAR_REGEX = /[\u0600-\u06FF\u0750-\u077F\u08A0-\u08FF]/;

export function containsArabic(text: string): boolean {
  return ARABIC_CHAR_REGEX.test(text);
}
