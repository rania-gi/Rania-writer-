import type { LoadedImage } from "../types";

const MAX_UPLOAD_DIMENSION = 1800;
const SUPPORTED_IMAGE_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/tiff",
]);

export function normalizeMimeType(rawType: string): string {
  const lower = rawType.trim().toLowerCase();
  if (lower === "image/jpg") {
    return "image/jpeg";
  }
  return lower;
}

export function isSupportedImageFile(file: File): boolean {
  const normalized = normalizeMimeType(file.type);
  if (SUPPORTED_IMAGE_TYPES.has(normalized)) {
    return true;
  }
  return /\.(png|jpe?g|webp|gif|bmp|tiff?)$/i.test(file.name);
}

function inferMimeFromName(name: string): string {
  const ext = name.toLowerCase().split(".").pop();
  switch (ext) {
    case "jpg":
    case "jpeg":
      return "image/jpeg";
    case "webp":
      return "image/webp";
    case "gif":
      return "image/gif";
    case "bmp":
      return "image/bmp";
    case "tif":
    case "tiff":
      return "image/tiff";
    default:
      return "image/png";
  }
}

export function loadImageElement(src: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error("Could not decode the selected image."));
    img.src = src;
  });
}

export async function readFileAsLoadedImage(file: File): Promise<LoadedImage> {
  const dataUrl = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        resolve(reader.result);
      } else {
        reject(new Error("Failed to read image file."));
      }
    };
    reader.onerror = () => reject(new Error("Failed to read image file."));
    reader.readAsDataURL(file);
  });

  const img = await loadImageElement(dataUrl);
  const rawMime = normalizeMimeType(file.type);
  const mimeType = SUPPORTED_IMAGE_TYPES.has(rawMime) ? rawMime : inferMimeFromName(file.name);

  return {
    id: `${Date.now()}-${Math.random().toString(36).slice(2, 8)}`,
    name: file.name || "pasted-image.png",
    mimeType,
    dataUrl,
    width: img.naturalWidth,
    height: img.naturalHeight,
    sizeBytes: file.size,
  };
}

/**
 * Applies optional rotation and contrast boost on a canvas, and optimizes
 * large photos down to 1800px so OCR responds quickly while keeping small text sharp.
 */
export async function prepareImageForExtraction(
  image: LoadedImage,
  rotationDeg: number,
  highContrast: boolean,
): Promise<{ base64: string; mimeType: string }> {
  const normalizedRotation = ((rotationDeg % 360) + 360) % 360;
  const needsResize = Math.max(image.width, image.height) > MAX_UPLOAD_DIMENSION;
  const isLarge = image.sizeBytes > 1_200_000;
  const needsTransform =
    normalizedRotation !== 0 ||
    highContrast ||
    needsResize ||
    isLarge ||
    image.mimeType === "image/bmp" ||
    image.mimeType === "image/tiff";

  if (!needsTransform) {
    const base64 = image.dataUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
    return { base64, mimeType: image.mimeType };
  }

  const img = await loadImageElement(image.dataUrl);
  const scale = Math.min(1, MAX_UPLOAD_DIMENSION / Math.max(img.naturalWidth, img.naturalHeight));
  const targetW = Math.max(1, Math.round(img.naturalWidth * scale));
  const targetH = Math.max(1, Math.round(img.naturalHeight * scale));
  const swapAxes = normalizedRotation === 90 || normalizedRotation === 270;

  const canvas = document.createElement("canvas");
  canvas.width = swapAxes ? targetH : targetW;
  canvas.height = swapAxes ? targetW : targetH;

  const ctx = canvas.getContext("2d");
  if (!ctx) {
    throw new Error("Could not process image in this browser.");
  }

  // White backing prevents transparent PNGs from turning black after grayscale/JPEG conversion
  ctx.fillStyle = "#ffffff";
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  if (highContrast) {
    ctx.filter = "grayscale(100%) contrast(155%) brightness(106%)";
  }

  ctx.translate(canvas.width / 2, canvas.height / 2);
  ctx.rotate((normalizedRotation * Math.PI) / 180);
  ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);

  // Use crisp JPEG for larger photos/resized scans to slash upload and inference latency;
  // keep lossless PNG for small graphics/screenshots where file size is already tiny.
  let outputMime = "image/jpeg";
  let outputDataUrl = canvas.toDataURL("image/jpeg", 0.88);
  if (!isLarge && image.mimeType === "image/png" && !needsResize) {
    const pngCandidate = canvas.toDataURL("image/png");
    if (pngCandidate.length < 700_000) {
      outputMime = "image/png";
      outputDataUrl = pngCandidate;
    }
  }

  const base64 = outputDataUrl.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");
  return { base64, mimeType: outputMime };
}

export async function createThumbnailDataUrl(
  dataUrl: string,
  maxWidth = 240,
): Promise<string> {
  try {
    const img = await loadImageElement(dataUrl);
    const scale = Math.min(1, maxWidth / Math.max(1, img.naturalWidth));
    const width = Math.max(1, Math.round(img.naturalWidth * scale));
    const height = Math.max(1, Math.round(img.naturalHeight * scale));
    const canvas = document.createElement("canvas");
    canvas.width = width;
    canvas.height = height;
    const ctx = canvas.getContext("2d");
    if (!ctx) {
      return "";
    }
    ctx.fillStyle = "#ffffff";
    ctx.fillRect(0, 0, width, height);
    ctx.drawImage(img, 0, 0, width, height);
    return canvas.toDataURL("image/jpeg", 0.72);
  } catch {
    return "";
  }
}

export async function copyTextToClipboard(text: string): Promise<boolean> {
  try {
    if (navigator.clipboard && window.isSecureContext) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fall through to execCommand fallback
  }

  try {
    const textarea = document.createElement("textarea");
    textarea.value = text;
    textarea.setAttribute("readonly", "true");
    textarea.style.position = "fixed";
    textarea.style.top = "-9999px";
    textarea.style.left = "-9999px";
    textarea.style.opacity = "0";
    document.body.appendChild(textarea);
    textarea.focus();
    textarea.select();
    const ok = document.execCommand("copy");
    document.body.removeChild(textarea);
    return ok;
  } catch {
    return false;
  }
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) {
    return `${bytes} B`;
  }
  if (bytes < 1024 * 1024) {
    return `${(bytes / 1024).toFixed(1)} KB`;
  }
  return `${(bytes / (1024 * 1024)).toFixed(2)} MB`;
}

export function countTextStats(text: string): {
  words: number;
  characters: number;
  lines: number;
} {
  if (!text) {
    return { words: 0, characters: 0, lines: 0 };
  }
  const trimmed = text.trim();
  const words = trimmed ? trimmed.split(/\s+/).length : 0;
  const characters = text.length;
  const lines = text.split(/\r\n|\r|\n/).length;
  return { words, characters, lines };
}

export function formatRelativeTime(timestamp: number): string {
  const diffSec = Math.max(0, Math.floor((Date.now() - timestamp) / 1000));
  if (diffSec < 60) {
    return "Just now";
  }
  const diffMin = Math.floor(diffSec / 60);
  if (diffMin < 60) {
    return `${diffMin}m ago`;
  }
  const diffHr = Math.floor(diffMin / 60);
  if (diffHr < 24) {
    return `${diffHr}h ago`;
  }
  return new Date(timestamp).toLocaleDateString(undefined, {
    month: "short",
    day: "numeric",
  });
}
