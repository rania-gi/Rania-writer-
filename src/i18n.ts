import type { AssistTask, ExtractMode, UiLanguage } from "./types";

export interface Translations {
  brandName: string;
  navExtract: string;
  navWriter: string;
  navRecent: string;
  navRecentWithCount: (count: number) => string;
  navShortcuts: string;
  switchLangLabel: string;
  pasteImageBtn: string;
  pasteTextBtn: string;
  sourceImageTitle: string;
  zoomOut: string;
  zoomIn: string;
  fit: string;
  fitView: string;
  switchTo100: string;
  fitToFrame: string;
  rotate90: string;
  contrast: string;
  contrastOriginalTitle: string;
  contrastBoostTitle: string;
  replace: string;
  removeImage: string;
  supportedFormats: string;
  dropHeadingIdle: string;
  dropHeadingActive: string;
  dropSubtitle: string;
  chooseImage: string;
  paste: string;
  camera: string;
  tipPrefix: string;
  tipOr: string;
  tipSuffix: string;
  trySample: string;
  dropToReplace: string;
  scanningImage: string;
  rotatedLabel: (deg: number) => string;
  highContrastLabel: string;
  imageFooterIdle: string;
  doubleCheck: string;
  doubleCheckTitle: string;
  extract: string;
  reExtract: string;
  reading: string;
  mono: string;
  sans: string;
  monoTitle: string;
  lines: string;
  wrap: string;
  wrapTitle: string;
  dirAuto: string;
  dirRtl: string;
  dirLtr: string;
  dirTitle: string;
  downloadTitle: string;
  copyText: string;
  copied: string;
  sendToWriter: string;
  sendToWriterTitle: string;
  readingAndChecking: string;
  readingSimple: string;
  errorTitle: string;
  tryAgain: string;
  emptyEditorTitle: string;
  emptyEditorSubtitle: string;
  noTextFoundTitle: string;
  noTextFoundSubtitle: string;
  scanAgain: string;
  textareaPlaceholder: string;
  verifyPassed: string;
  verifyFlagged: (count: number) => string;
  clickToHighlight: string;
  wordsLabel: (count: number) => string;
  charsLabel: (count: number) => string;
  linesLabel: (count: number) => string;
  clearText: string;
  dropAnywhereTitle: string;
  dropAnywhereSubtitle: string;
  historyTitle: string;
  historyCount: (count: number) => string;
  clearAll: string;
  closeHistory: string;
  searchHistoryPlaceholder: string;
  noHistoryTitle: string;
  noHistorySubtitle: string;
  noSearchMatches: string;
  tryDifferentTerm: string;
  flaggedCount: (count: number) => string;
  emptyEntry: string;
  copy: string;
  open: string;
  shortcutsTitle: string;
  closeShortcuts: string;
  keyboardShortcutsHeading: string;
  tipsHeading: string;
  shortcuts: { keys: string[]; label: string }[];
  tips: string[];
  modeLabel: (mode: ExtractMode) => string;
  sampleLabels: Record<string, string>;
  toastUnsupported: string;
  toastTooLarge: string;
  toastPasteHint: string;
  toastNoClipboardImage: string;
  toastCopyFallback: string;
  toastCopyFail: string;
  toastOpenFail: string;
  toastGenericError: string;
  toastEmptyResultError: string;
  toastNoClipboardText: string;
  justNow: string;
  minutesAgo: (m: number) => string;
  hoursAgo: (h: number) => string;
  // Writer / Summarize & Proofread
  writerInputTitle: string;
  writerOutputTitle: string;
  writerUseExtracted: string;
  writerInputPlaceholder: string;
  writerInstructionLabel: string;
  writerInstructionPlaceholder: Record<AssistTask, string>;
  writerTasks: { id: AssistTask; label: string }[];
  writerQuickPrompts: string[];
  writerRun: string;
  writerRunning: string;
  writerStop: string;
  writerEmptyOutputTitle: string;
  writerEmptyOutputSubtitle: string;
  writerUseAsInput: string;
  writerClearResult: string;
  writerErrorTitle: string;
  writerReductionLabel: (percent: number) => string;
  writerNeedTextError: string;
  writerNeedInstructionError: string;
  // Multi-image
  addImages: string;
  addMoreImages: string;
  removeAllImages: string;
  imagesCount: (count: number) => string;
  scopeCurrent: string;
  scopeAll: (count: number) => string;
  copyAll: string;
  copiedAll: string;
  moveEarlier: string;
  moveLater: string;
  pageLabel: (num: number) => string;
  dropToAdd: string;
  combinedPageSeparator: (num: number, name: string) => string;
  sendAllToWriter: string;
  extractAllMissing: string;
  includePageHeaders: string;
  dropAnywhereMultiSubtitle: string;
  multiExtractedStatus: (done: number, total: number) => string;
}

export const TRANSLATIONS: Record<UiLanguage, Translations> = {
  en: {
    brandName: "Rania writer",
    navExtract: "Extract text",
    navWriter: "Summarize & Edit",
    navRecent: "Recent",
    navRecentWithCount: (count) => `Recent (${count})`,
    navShortcuts: "Shortcuts",
    switchLangLabel: "العربية",
    pasteImageBtn: "Paste image",
    pasteTextBtn: "Paste text",
    sourceImageTitle: "Source image",
    zoomOut: "Zoom out",
    zoomIn: "Zoom in",
    fit: "Fit",
    fitView: "Fit view",
    switchTo100: "Switch to 100% view",
    fitToFrame: "Fit image to frame",
    rotate90: "Rotate 90° clockwise",
    contrast: "Contrast",
    contrastOriginalTitle: "Show original colors",
    contrastBoostTitle: "Boost contrast for faint scans (also applied on re-extract)",
    replace: "Replace",
    removeImage: "Remove image",
    supportedFormats: "PNG, JPG, WebP, GIF",
    dropHeadingIdle: "Drop an image or screenshot",
    dropHeadingActive: "Drop image to extract",
    dropSubtitle:
      "Reads Arabic, English, printed text, receipts, notes, tables, and code character for character so you can copy it without mistakes.",
    chooseImage: "Choose image",
    paste: "Paste",
    camera: "Camera",
    tipPrefix: "Tip: press",
    tipOr: "or",
    tipSuffix: "anywhere to paste a screenshot.",
    trySample: "Or test accuracy with a sample image",
    dropToReplace: "Drop to replace image",
    scanningImage: "Scanning image characters…",
    rotatedLabel: (deg) => `Rotated ${deg}°`,
    highContrastLabel: "High contrast",
    imageFooterIdle: "Up to 15 MB · Images are never stored on our servers",
    doubleCheck: "Double-check",
    doubleCheckTitle: "Run a second verification pass and flag any blurry or ambiguous characters",
    extract: "Extract",
    reExtract: "Re-extract",
    reading: "Reading…",
    mono: "Mono",
    sans: "Sans",
    monoTitle: "Toggle monospace font to distinguish 0 vs O and 1 vs l",
    lines: "Lines",
    wrap: "Wrap",
    wrapTitle: "Toggle line wrapping",
    dirAuto: "Auto",
    dirRtl: "RTL",
    dirLtr: "LTR",
    dirTitle: "Text direction (Auto / Right-to-Left / Left-to-Right)",
    downloadTitle: "Download as .txt file",
    copyText: "Copy text",
    copied: "Copied",
    sendToWriter: "Summarize / Edit",
    sendToWriterTitle: "Send extracted text to Summarize & Proofread",
    readingAndChecking: "Reading and double-checking every character…",
    readingSimple: "Reading text from image…",
    errorTitle: "Extraction did not complete",
    tryAgain: "Try again",
    emptyEditorTitle: "Extracted text will appear here",
    emptyEditorSubtitle:
      "Add an image on the left. Text is copied verbatim — Arabic diacritics, typos, numbers, and punctuation stay untouched.",
    noTextFoundTitle: "No readable text found",
    noTextFoundSubtitle:
      "Try rotating the image, turning on High contrast, or uploading a clearer close-up.",
    scanAgain: "Scan again",
    textareaPlaceholder: "Click Extract to read text from the image…",
    verifyPassed: "Double-check complete — no blurry or ambiguous characters flagged.",
    verifyFlagged: (count) =>
      `Check ${count} ambiguous ${count === 1 ? "spot" : "spots"} against the image`,
    clickToHighlight: "Click a row to highlight",
    wordsLabel: (count) => `${count} ${count === 1 ? "word" : "words"}`,
    charsLabel: (count) => `${count} ${count === 1 ? "character" : "characters"}`,
    linesLabel: (count) => `${count} ${count === 1 ? "line" : "lines"}`,
    clearText: "Clear text",
    dropAnywhereTitle: "Drop your image anywhere",
    dropAnywhereSubtitle: "We will extract the text verbatim as soon as you release.",
    historyTitle: "Recent extractions",
    historyCount: (count) => `${count} saved locally in this browser`,
    clearAll: "Clear all",
    closeHistory: "Close history",
    searchHistoryPlaceholder: "Search extracted text or filename…",
    noHistoryTitle: "No extractions yet",
    noHistorySubtitle:
      "Every image you extract is saved here locally so you can re-copy the text anytime.",
    noSearchMatches: "No matching entries",
    tryDifferentTerm: "Try a different search term.",
    flaggedCount: (count) => `${count} flagged`,
    emptyEntry: "(Empty)",
    copy: "Copy",
    open: "Open",
    shortcutsTitle: "Shortcuts and accuracy tips",
    closeShortcuts: "Close shortcuts",
    keyboardShortcutsHeading: "Keyboard shortcuts",
    tipsHeading: "For zero-error results",
    shortcuts: [
      { keys: ["Ctrl / ⌘", "V"], label: "Paste an image or screenshot from clipboard" },
      { keys: ["Ctrl / ⌘", "Enter"], label: "Run extraction or summarize/proofread" },
      { keys: ["Ctrl / ⌘", "Shift", "C"], label: "Copy extracted text to clipboard" },
      { keys: ["Ctrl / ⌘", "Scroll"], label: "Zoom in and out on the source image" },
      { keys: ["Esc"], label: "Close open drawer or dialog" },
    ],
    tips: [
      "Supports Arabic (including tashkeel, hamza forms, and Arabic-Indic digits) and mixed Arabic/English text.",
      "Click Summarize / Edit after extracting to condense or proofread the text instantly.",
      "Turn on Double-check for receipts, IDs, or codes with 0/O, 1/l/I, or dotted Arabic letter lookalikes.",
      "Use Rotate if a photo is sideways, and toggle Contrast before re-extracting faint scans.",
    ],
    modeLabel: (mode) =>
      mode === "verbatim"
        ? "Exact"
        : mode === "layout"
          ? "Layout"
          : mode === "code"
            ? "Code"
            : "Table",
    sampleLabels: {
      arabic: "Arabic note",
      receipt: "Receipt",
      code: "Code snippet",
      note: "Printed note",
    },
    toastUnsupported: "Please choose a PNG, JPEG, WebP, GIF, BMP, or TIFF image.",
    toastTooLarge: "Image must be 15 MB or smaller.",
    toastPasteHint: "Press Ctrl+V (or ⌘V) to paste an image from your clipboard.",
    toastNoClipboardImage: "No image found on your clipboard yet.",
    toastCopyFallback: "Could not copy automatically. Select the text and press Ctrl+C.",
    toastCopyFail: "Could not copy to clipboard.",
    toastOpenFail: "Could not open image file.",
    toastGenericError: "Something went wrong while reading the image.",
    toastEmptyResultError: "Could not extract text from this image.",
    toastNoClipboardText: "No text found on your clipboard yet.",
    justNow: "Just now",
    minutesAgo: (m) => `${m}m ago`,
    hoursAgo: (h) => `${h}h ago`,
    writerInputTitle: "Source text",
    writerOutputTitle: "Result",
    writerUseExtracted: "Use extracted text",
    writerInputPlaceholder: "Paste or write the text you want to summarize, proofread, or edit…",
    writerInstructionLabel: "Your request",
    writerInstructionPlaceholder: {
      summarize: "e.g., Summarize in 3 concise sentences focusing on numbers and dates…",
      proofread: "e.g., Fix spelling, grammar, and punctuation while keeping the original tone…",
      rewrite: "e.g., Make it clearer, smoother, and more professional…",
      bullets: "e.g., Extract the 5 most important points only…",
      custom: "Write exactly what you want done with this text…",
    },
    writerTasks: [
      { id: "summarize", label: "Summarize" },
      { id: "proofread", label: "Proofread" },
      { id: "rewrite", label: "Polish" },
      { id: "bullets", label: "Key points" },
      { id: "custom", label: "Custom" },
    ],
    writerQuickPrompts: [
      "Very short (2 sentences)",
      "Keep all numbers & dates",
      "Formal tone",
      "Fix spelling only",
    ],
    writerRun: "Run now",
    writerRunning: "Writing…",
    writerStop: "Stop",
    writerEmptyOutputTitle: "Your summary or edited text will appear here",
    writerEmptyOutputSubtitle:
      "Choose Summarize, Proofread, or type any custom request — results stream in immediately.",
    writerUseAsInput: "Use as input",
    writerClearResult: "Clear result",
    writerErrorTitle: "Could not complete request",
    writerReductionLabel: (percent) =>
      percent > 0 ? `${percent}% shorter` : `${Math.abs(percent)}% longer`,
    writerNeedTextError: "Please paste or enter some text first.",
    writerNeedInstructionError: "Please type your custom instruction first.",
    addImages: "Add images",
    addMoreImages: "Add more",
    removeAllImages: "Remove all",
    imagesCount: (count) => `${count} ${count === 1 ? "image" : "images"}`,
    scopeCurrent: "This image",
    scopeAll: (count) => `All (${count})`,
    copyAll: "Copy all",
    copiedAll: "All copied",
    moveEarlier: "Move earlier",
    moveLater: "Move later",
    pageLabel: (num) => `Page ${num}`,
    dropToAdd: "Drop to add images",
    combinedPageSeparator: (num, name) => `--- Page ${num}: ${name} ---`,
    sendAllToWriter: "Summarize all",
    extractAllMissing: "Re-extract all",
    includePageHeaders: "Page labels",
    dropAnywhereMultiSubtitle: "All dropped images will be queued and read in parallel.",
    multiExtractedStatus: (done, total) => `${done} of ${total} read`,
  },
  ar: {
    brandName: "Rania writer",
    navExtract: "استخراج نص",
    navWriter: "تلخيص وتدقيق",
    navRecent: "السجل",
    navRecentWithCount: (count) => `السجل (${count})`,
    navShortcuts: "الاختصارات",
    switchLangLabel: "English",
    pasteImageBtn: "لصق صورة",
    pasteTextBtn: "لصق نص",
    sourceImageTitle: "الصورة الأصلية",
    zoomOut: "تصغير",
    zoomIn: "تكبير",
    fit: "ملائمة",
    fitView: "ملائمة الإطار",
    switchTo100: "عرض بالحجم الطبيعي 100%",
    fitToFrame: "ملائمة الصورة للإطار",
    rotate90: "تدوير 90° مع عقارب الساعة",
    contrast: "التباين",
    contrastOriginalTitle: "عرض الألوان الأصلية",
    contrastBoostTitle: "رفع التباين للمستندات الباهتة (يُطبق عند إعادة الاستخراج)",
    replace: "استبدال",
    removeImage: "حذف الصورة",
    supportedFormats: "PNG, JPG, WebP, GIF",
    dropHeadingIdle: "اسحب صورة أو لقطة شاشة هنا",
    dropHeadingActive: "أفلت الصورة لاستخراج النص",
    dropSubtitle:
      "يقرأ النصوص العربية (بالتشكيل والهمزات والأرقام) والإنجليزية والإيصالات والجداول والكود حرفاً بحرف لتنسخها بدقة دون أخطاء.",
    chooseImage: "اختر صورة",
    paste: "لصق",
    camera: "الكاميرا",
    tipPrefix: "تلميح: اضغط",
    tipOr: "أو",
    tipSuffix: "في أي مكان للصق لقطة شاشة.",
    trySample: "أو جرّب الدقة باستخدام صورة نموذجية",
    dropToReplace: "أفلت لاستبدال الصورة",
    scanningImage: "جارٍ قراءة حروف الصورة…",
    rotatedLabel: (deg) => `تدوير ${deg}°`,
    highContrastLabel: "تباين عالٍ",
    imageFooterIdle: "حتى 15 ميجابايت · لا تُخزّن الصور على الخادم",
    doubleCheck: "تدقيق مزدوج",
    doubleCheckTitle: "تشغيل مراجعة ثانية وتنبيهك إلى أي حروف غير واضحة أو متشابهة",
    extract: "استخراج",
    reExtract: "إعادة القراءة",
    reading: "جارٍ القراءة…",
    mono: "أحادي العرض",
    sans: "عادي",
    monoTitle: "التبديل إلى الخط أحادي العرض لتمييز 0 عن O و1 عن l",
    lines: "الأسطر",
    wrap: "التفاف",
    wrapTitle: "تشغيل أو إيقاف التفاف الأسطر",
    dirAuto: "تلقائي",
    dirRtl: "يمين←يسار",
    dirLtr: "يسار←يمين",
    dirTitle: "اتجاه النص (تلقائي / عربي RTL / إنجليزي LTR)",
    downloadTitle: "تنزيل كملف نصي .txt",
    copyText: "نسخ النص",
    copied: "تم النسخ",
    sendToWriter: "تلخيص / تدقيق",
    sendToWriterTitle: "إرسال النص المستخرج إلى خانة التلخيص والتدقيق",
    readingAndChecking: "جارٍ قراءة النص وتدقيق كل حرف…",
    readingSimple: "جارٍ قراءة النص من الصورة…",
    errorTitle: "لم يكتمل استخراج النص",
    tryAgain: "حاول مجدداً",
    emptyEditorTitle: "سيظهر النص المستخرج هنا",
    emptyEditorSubtitle:
      "أضف صورة من اللوحة المجاورة. يُنسخ النص حرفياً مع الحفاظ على التشكيل وعلامات الترقيم والأرقام كما هي.",
    noTextFoundTitle: "لم يُعثر على نص مقروء",
    noTextFoundSubtitle:
      "جرّب تدوير الصورة أو تفعيل التباين العالي أو رفع صورة أوضح وأقرب.",
    scanAgain: "فحص مجدداً",
    textareaPlaceholder: "اضغط استخراج لقراءة النص من الصورة…",
    verifyPassed: "اكتمل التدقيق المزدوج — لم تُرصد أي حروف غامضة أو غير واضحة.",
    verifyFlagged: (count) =>
      count === 1
        ? "راجع موضعاً واحداً محتملاً للالتباس مقابل الصورة"
        : `راجع ${count} مواضع محتملة للالتباس مقابل الصورة`,
    clickToHighlight: "اضغط على السطر لتحديده",
    wordsLabel: (count) => `${count} كلمة`,
    charsLabel: (count) => `${count} حرف`,
    linesLabel: (count) => `${count} سطر`,
    clearText: "مسح النص",
    dropAnywhereTitle: "أفلت الصورة في أي مكان",
    dropAnywhereSubtitle: "سيتم استخراج النص حرفياً فور الإفلات.",
    historyTitle: "الاستخراجات السابقة",
    historyCount: (count) => `${count} محفوظ محلياً في هذا المتصفح`,
    clearAll: "مسح الكل",
    closeHistory: "إغلاق السجل",
    searchHistoryPlaceholder: "ابحث في النص المستخرج أو اسم الملف…",
    noHistoryTitle: "لا توجد استخراجات بعد",
    noHistorySubtitle: "كل صورة تستخرج نصها تُحفظ هنا محلياً لإعادة النسخ في أي وقت.",
    noSearchMatches: "لا توجد نتائج مطابقة",
    tryDifferentTerm: "جرّب كلمة بحث أخرى.",
    flaggedCount: (count) => `${count} تنبيه`,
    emptyEntry: "(فارغ)",
    copy: "نسخ",
    open: "فتح",
    shortcutsTitle: "الاختصارات ونصائح الدقة",
    closeShortcuts: "إغلاق الاختصارات",
    keyboardShortcutsHeading: "اختصارات لوحة المفاتيح",
    tipsHeading: "للحصول على نتائج خالية من الأخطاء",
    shortcuts: [
      { keys: ["Ctrl / ⌘", "V"], label: "لصق صورة أو لقطة شاشة من الحافظة" },
      { keys: ["Ctrl / ⌘", "Enter"], label: "تنفيذ الاستخراج أو التلخيص والتدقيق" },
      { keys: ["Ctrl / ⌘", "Shift", "C"], label: "نسخ النص المستخرج إلى الحافظة" },
      { keys: ["Ctrl / ⌘", "Scroll"], label: "تكبير وتصغير الصورة الأصلية" },
      { keys: ["Esc"], label: "إغلاق اللوحة أو النافذة المفتوحة" },
    ],
    tips: [
      "يدعم اللغة العربية كاملةً مع التشكيل والهمزات والتاء المربوطة والأرقام الهندية والغربية والنصوص المختلطة.",
      "بعد استخراج النص، اضغط تلخيص / تدقيق لإرساله مباشرة إلى محرر التلخيص والتدقيق السريع.",
      "فعّل خيار التدقيق المزدوج عند قراءة الإيصالات أو الرموز التي تحتوي على حروف متشابهة أو منقوطة.",
      "استخدم التدوير إذا كانت الصورة مائلة، وفعّل التباين العالي قبل إعادة القراءة للمستندات الباهتة.",
    ],
    modeLabel: (mode) =>
      mode === "verbatim"
        ? "دقيق"
        : mode === "layout"
          ? "التنسيق"
          : mode === "code"
            ? "كود"
            : "جدول",
    sampleLabels: {
      arabic: "نص عربي",
      receipt: "إيصال",
      code: "كود برمجي",
      note: "ملاحظة مطبوعة",
    },
    toastUnsupported: "يرجى اختيار صورة بصيغة PNG أو JPEG أو WebP أو GIF أو BMP أو TIFF.",
    toastTooLarge: "يجب ألا يتجاوز حجم الصورة 15 ميجابايت.",
    toastPasteHint: "اضغط Ctrl+V (أو ⌘V) للصق صورة من الحافظة.",
    toastNoClipboardImage: "لا توجد صورة في الحافظة حالياً.",
    toastCopyFallback: "تعذر النسخ التلقائي. حدد النص واضغط Ctrl+C.",
    toastCopyFail: "تعذر النسخ إلى الحافظة.",
    toastOpenFail: "تعذر فتح ملف الصورة.",
    toastGenericError: "حدث خطأ أثناء قراءة الصورة.",
    toastEmptyResultError: "تعذر استخراج النص من هذه الصورة.",
    toastNoClipboardText: "لا يوجد نص في الحافظة حالياً.",
    justNow: "الآن",
    minutesAgo: (m) => `قبل ${m} د`,
    hoursAgo: (h) => `قبل ${h} س`,
    writerInputTitle: "النص الأصلي",
    writerOutputTitle: "النتيجة",
    writerUseExtracted: "جلب النص المستخرج",
    writerInputPlaceholder: "الصق أو اكتب النص الذي تريد تلخيصه أو تدقيقه أو تعديله…",
    writerInstructionLabel: "طلبك (اختياري أو مخصص)",
    writerInstructionPlaceholder: {
      summarize: "مثال: لخّص في ٣ جمل قصيرة مع ذكر أهم الأرقام والتواريخ…",
      proofread: "مثال: صحح الأخطاء الإملائية والهمزات دون تغيير أسلوبي…",
      rewrite: "مثال: اجعل الصياغة أكثر وضوحاً واحترافية واختصاراً…",
      bullets: "مثال: استخرج أهم ٥ نقاط رئيسية فقط…",
      custom: "اكتب بالضبط ما تريد فعله بالنص (مثلاً: اختصره لرسالة، حوّله لنقاط، ترجمه…)",
    },
    writerTasks: [
      { id: "summarize", label: "تلخيص" },
      { id: "proofread", label: "تدقيق لغوي" },
      { id: "rewrite", label: "تحسين الأسلوب" },
      { id: "bullets", label: "نقاط رئيسية" },
      { id: "custom", label: "حسب طلبي" },
    ],
    writerQuickPrompts: [
      "مختصر جداً (جملتين)",
      "مع حفظ الأرقام والتواريخ",
      "بأسلوب رسمي واضح",
      "تصحيح الإملاء فقط",
    ],
    writerRun: "تنفيذ الآن",
    writerRunning: "جارٍ الكتابة…",
    writerStop: "إيقاف",
    writerEmptyOutputTitle: "ستظهر نتيجة التلخيص أو التدقيق هنا",
    writerEmptyOutputSubtitle:
      "اختر تلخيص أو تدقيق لغوي أو اكتب أي طلب مخصص، وتظهر النتيجة فوراً حرفاً بحرف.",
    writerUseAsInput: "استخدام كنص أصلي",
    writerClearResult: "مسح النتيجة",
    writerErrorTitle: "تعذر تنفيذ الطلب",
    writerReductionLabel: (percent) =>
      percent > 0 ? `أقصر بـ ${percent}%` : `أطول بـ ${Math.abs(percent)}%`,
    writerNeedTextError: "يرجى لصق أو كتابة نص أولاً.",
    writerNeedInstructionError: "يرجى كتابة طلبك المخصص أولاً.",
    addImages: "إضافة صور",
    addMoreImages: "إضافة صور",
    removeAllImages: "حذف الكل",
    imagesCount: (count) => (count === 1 ? "صورة واحدة" : `${count} صور`),
    scopeCurrent: "هذه الصورة",
    scopeAll: (count) => `كل الصور (${count})`,
    copyAll: "نسخ الكل",
    copiedAll: "تم نسخ الكل",
    moveEarlier: "تحريك للأمام",
    moveLater: "تحريك للخلف",
    pageLabel: (num) => `ص ${num}`,
    dropToAdd: "أفلت لإضافة الصور",
    combinedPageSeparator: (num, name) => `--- صفحة ${num}: ${name} ---`,
    sendAllToWriter: "تلخيص الكل",
    extractAllMissing: "إعادة قراءة الكل",
    includePageHeaders: "عناوين الصفحات",
    dropAnywhereMultiSubtitle: "تُضاف جميع الصور وتُقرأ تلقائياً بسرعة.",
    multiExtractedStatus: (done, total) => `اكتملت ${done} من ${total}`,
  },
};
