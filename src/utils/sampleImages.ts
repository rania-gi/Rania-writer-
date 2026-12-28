import type { ExtractMode, LoadedImage } from "../types";

export interface SampleDefinition {
  id: string;
  label: string;
  fileName: string;
  mode: ExtractMode;
  build: () => LoadedImage;
}

function estimateBase64Bytes(dataUrl: string): number {
  const base64 = dataUrl.split(",")[1] ?? "";
  return Math.floor((base64.length * 3) / 4);
}

function createReceiptSample(): LoadedImage {
  const width = 760;
  const height = 980;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#fafaf8";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#181a1f";
  ctx.textAlign = "center";
  ctx.font = "700 34px 'Courier New', monospace";
  ctx.fillText("NORTHGATE ROASTERS", width / 2, 92);

  ctx.font = "400 22px 'Courier New', monospace";
  ctx.fillText("418 Mercer St, Suite 2B", width / 2, 134);
  ctx.fillText("Tel: (206) 555-0194", width / 2, 168);

  const drawRule = (y: number) => {
    ctx.strokeStyle = "#484d57";
    ctx.setLineDash([8, 6]);
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(64, y);
    ctx.lineTo(width - 64, y);
    ctx.stroke();
    ctx.setLineDash([]);
  };

  drawRule(212);

  ctx.textAlign = "left";
  ctx.font = "400 22px 'Courier New', monospace";
  ctx.fillText("Date: 2026-12-28 08:42", 64, 260);
  ctx.fillText("Receipt #: INV-0O41-l9", 64, 296);
  ctx.fillText("Cashier: Claire M.", 64, 332);

  drawRule(368);

  const items: Array<[string, string]> = [
    ["1x Cortado (Oat)", "$4.75"],
    ["2x Almond Croissant", "$9.50"],
    ["1x House Blend 340g", "$18.00"],
    ["1x Matcha Latte 12oz", "$5.85"],
  ];

  let y = 426;
  ctx.font = "400 24px 'Courier New', monospace";
  for (const [name, price] of items) {
    ctx.textAlign = "left";
    ctx.fillText(name, 64, y);
    ctx.textAlign = "right";
    ctx.fillText(price, width - 64, y);
    y += 56;
  }

  drawRule(y + 10);
  y += 62;

  const totals: Array<[string, string, boolean]> = [
    ["Subtotal", "$38.10", false],
    ["Tax (10.1%)", "$3.85", false],
    ["Total Due", "$41.95", true],
  ];

  for (const [label, amount, bold] of totals) {
    ctx.font = `${bold ? "700 28px" : "400 24px"} 'Courier New', monospace`;
    ctx.textAlign = "left";
    ctx.fillText(label, 64, y);
    ctx.textAlign = "right";
    ctx.fillText(amount, width - 64, y);
    y += bold ? 62 : 48;
  }

  ctx.textAlign = "left";
  ctx.font = "400 21px 'Courier New', monospace";
  ctx.fillText("VISA ending in 4082   Auth: 7K0Q1l", 64, y + 18);

  ctx.textAlign = "center";
  ctx.font = "400 20px 'Courier New', monospace";
  ctx.fillStyle = "#484d57";
  ctx.fillText("Thank you — see you tomorrow!", width / 2, height - 76);

  const dataUrl = canvas.toDataURL("image/png");
  return {
    id: `sample-receipt-${Date.now()}`,
    name: "sample-receipt.png",
    mimeType: "image/png",
    dataUrl,
    width,
    height,
    sizeBytes: estimateBase64Bytes(dataUrl),
    isSample: true,
  };
}

function createCodeSample(): LoadedImage {
  const width = 960;
  const height = 640;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#161b22";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#21262d";
  ctx.fillRect(0, 0, width, 54);
  ctx.fillStyle = "#c9d1d9";
  ctx.font = "500 20px 'Courier New', monospace";
  ctx.textAlign = "left";
  ctx.fillText("checksum.ts", 28, 34);

  const lines = [
    "export function formatOrderId(raw: string): string {",
    '  const cleaned = raw.trim().replaceAll(" ", "-");',
    "  if (!/^[A-Z0-9]{4}-[a-z0-9]{6}$/.test(cleaned)) {",
    '    throw new Error(`Invalid ID: "${cleaned}"`);',
    "  }",
    "  return `ORD_${cleaned}`;; // double semicolon test",
    "}",
    "",
    'const sample = formatOrderId("O1lI 09azB5");',
    "console.log(sample);",
  ];

  ctx.font = "400 24px 'Courier New', monospace";
  let y = 122;
  for (const line of lines) {
    ctx.fillStyle = "#e6edf3";
    ctx.fillText(line, 44, y);
    y += 48;
  }

  const dataUrl = canvas.toDataURL("image/png");
  return {
    id: `sample-code-${Date.now()}`,
    name: "sample-code.png",
    mimeType: "image/png",
    dataUrl,
    width,
    height,
    sizeBytes: estimateBase64Bytes(dataUrl),
    isSample: true,
  };
}

function createNoteSample(): LoadedImage {
  const width = 920;
  const height = 680;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.fillStyle = "#111318";
  ctx.textAlign = "left";
  ctx.font = "700 34px Georgia, serif";
  ctx.fillText("Field Dispatch — Archive No. 14", 72, 108);

  ctx.strokeStyle = "#d1d5db";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 134);
  ctx.lineTo(width - 72, 134);
  ctx.stroke();

  const paragraphs = [
    "Delivered 3 cartons to the café on Rue René-Lévesque at",
    "09:15 AM. Serial labels checked: Q08-l9I, 5S2-ZB8, and",
    "m4rn-vv7. Total shipping fee remained £142.50 (unpaid).",
    "",
    "Note: Keep the original naïve draft inside folder #B-04",
    "until the revised résumé arrives on Friday, Jan 2nd.",
    "",
    "Contact: ops@northgate-archive.example",
  ];

  ctx.font = "400 26px Georgia, serif";
  ctx.fillStyle = "#1f242d";
  let y = 204;
  for (const line of paragraphs) {
    ctx.fillText(line, 72, y);
    y += 50;
  }

  const dataUrl = canvas.toDataURL("image/png");
  return {
    id: `sample-note-${Date.now()}`,
    name: "sample-note.png",
    mimeType: "image/png",
    dataUrl,
    width,
    height,
    sizeBytes: estimateBase64Bytes(dataUrl),
    isSample: true,
  };
}

function createArabicSample(): LoadedImage {
  const width = 920;
  const height = 700;
  const canvas = document.createElement("canvas");
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext("2d")!;

  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, width, height);

  ctx.direction = "rtl";
  ctx.textAlign = "right";

  ctx.fillStyle = "#111318";
  ctx.font = "700 36px 'IBM Plex Sans Arabic', 'Tahoma', sans-serif";
  ctx.fillText("إشعار أَرْشِيف — رقم ١٤", width - 72, 108);

  ctx.strokeStyle = "#d1d5db";
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(72, 138);
  ctx.lineTo(width - 72, 138);
  ctx.stroke();

  const lines = [
    "تَمَّ تَسْلِيم ٣ طُرود إلى مكتبةِ الشَّرْق بتاريخ ٢٠٢٦/١٢/٢٨،",
    "الساعة ٠٩:١٥ صباحاً. هل تَمَّت مُراجعة الأرقام التَّالية؟",
    "",
    "• رقم المرجع: INV-0O41-l9",
    "• رسوم الشَّحْن: 142.50 ر.س (غير مدفوعة)",
    "• ملاحظة: يُرجى الاحتفاظُ بالنُّسخة الأصلية وإرسالُ التَّأكيد.",
    "",
    "البريد: archive@northgate.example",
  ];

  ctx.font = "400 28px 'IBM Plex Sans Arabic', 'Tahoma', sans-serif";
  ctx.fillStyle = "#1f242d";
  let y = 212;
  for (const line of lines) {
    ctx.fillText(line, width - 72, y);
    y += 56;
  }

  const dataUrl = canvas.toDataURL("image/png");
  return {
    id: `sample-arabic-${Date.now()}`,
    name: "sample-arabic.png",
    mimeType: "image/png",
    dataUrl,
    width,
    height,
    sizeBytes: estimateBase64Bytes(dataUrl),
    isSample: true,
  };
}

export const SAMPLE_IMAGES: SampleDefinition[] = [
  {
    id: "arabic",
    label: "Arabic note",
    fileName: "sample-arabic.png",
    mode: "verbatim",
    build: createArabicSample,
  },
  {
    id: "receipt",
    label: "Receipt",
    fileName: "sample-receipt.png",
    mode: "verbatim",
    build: createReceiptSample,
  },
  {
    id: "code",
    label: "Code snippet",
    fileName: "sample-code.png",
    mode: "code",
    build: createCodeSample,
  },
  {
    id: "note",
    label: "Printed note",
    fileName: "sample-note.png",
    mode: "verbatim",
    build: createNoteSample,
  },
];
