import "dotenv/config";
import express from "express";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { GoogleGenAI } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const ALLOWED_MIME_TYPES = new Set([
  "image/png",
  "image/jpeg",
  "image/webp",
  "image/gif",
  "image/bmp",
  "image/tiff",
]);

const ALLOWED_MODES = new Set(["verbatim", "layout", "code", "table"]);
const MAX_BASE64_LENGTH = 20_000_000; // ~15 MB raw image
const BASE64_PATTERN = /^[A-Za-z0-9+/=\s]+$/;

type ExtractMode = "verbatim" | "layout" | "code" | "table";

interface UncertainSpot {
  line: number;
  snippet: string;
  reason: string;
}

interface ExtractResponsePayload {
  exactText: string;
  language: string;
  uncertainSpots: UncertainSpot[];
  emptyImage: boolean;
}

const getAiClient = (): GoogleGenAI | null => {
  const apiKey = process.env.GEMINI_API_KEY?.trim();
  if (!apiKey || apiKey === "MY_GEMINI_API_KEY") {
    return null;
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: { headers: { "User-Agent": "aistudio-build" } },
  });
};

const buildSystemInstruction = (mode: ExtractMode, verify: boolean): string => {
  const coreRules = [
    "You are an ultra-accurate optical character recognition (OCR) engine.",
    "Your sole job is to transcribe the text visible in the provided image EXACTLY as it appears, character for character.",
    "CRITICAL FIDELITY RULES:",
    "1. Do NOT fix spelling mistakes, typos, grammatical errors, odd capitalization, or unusual punctuation. Copy them exactly as printed or written.",
    "2. Do NOT paraphrase, summarize, translate, interpret, or add commentary/introductory/closing text.",
    "3. Carefully distinguish visually similar characters: 0 vs O vs o, 1 vs l vs I vs |, 5 vs S, 2 vs Z, 8 vs B, 6 vs G, rn vs m, vv vs w, straight vs curly quotes, hyphens vs en/em dashes, commas vs periods.",
    "4. Preserve exact numbers, decimals, currency symbols, dates, URLs, email addresses, diacritics/accents, mathematical symbols, and non-Latin scripts verbatim.",
    "5. ARABIC SCRIPT FIDELITY (when Arabic text appears in the image):",
    "   - Carefully distinguish dotted and lookalike Arabic letters: ب / ت / ث / ن / ي, ج / ح / خ, د / ذ, ر / ز, س / ش, ص / ض, ط / ظ, ع / غ, ف / ق, ك / ل, ه / ة (ta marbuta vs ha), and ى / ي (alif maqsura vs ya).",
    "   - Preserve exact hamza forms: أ، إ، آ، ء، ئ، ؤ، ا.",
    "   - Preserve tashkeel / harakat / diacritics (فَتْحَة، ضَمَّة، كَسْرَة، سُكُون، شَدَّة، تَنْوِين) if and only if they are actually printed or written in the image. Do NOT add diacritics that are absent, and do NOT strip diacritics that are present.",
    "   - Preserve the exact numeral system used in the image: keep Eastern Arabic-Indic digits (٠١٢٣٤٥٦٧٨٩) as Eastern Arabic-Indic and Western digits (0123456789) as Western. Never convert between them.",
    "   - Preserve Arabic punctuation verbatim (، ؛ ؟ « ») rather than replacing it with Latin punctuation.",
    "   - Read Arabic lines right-to-left and Arabic tables from right column to left column while keeping embedded English words, codes, and numbers in their exact original order.",
    "6. Do NOT wrap output in markdown code fences (```) or invent markdown formatting that is not visibly present in the image.",
    "7. If there is genuinely no readable text in the image, return an empty string.",
  ];

  const modeRules: Record<ExtractMode, string[]> = {
    verbatim: [
      "MODE — EXACT VERBATIM:",
      "Read in natural reading order (top to bottom, left to right; column by column for multi-column pages).",
      "Preserve paragraph breaks, line breaks, bullet characters, and list numbering exactly as seen.",
    ],
    layout: [
      "MODE — PRESERVE LAYOUT:",
      "Use plain spaces and newlines to mirror the spatial arrangement, columns, indentation, headers, and visual alignment of text in the image.",
      "Do NOT collapse multiple columns into one flat paragraph when they are visually separated side by side.",
    ],
    code: [
      "MODE — SOURCE CODE:",
      "Preserve exact indentation (spaces/tabs), line breaks, brackets, parentheses, braces, quotes, semicolons, colons, operators, and comments character for character.",
      "Never add markdown backticks or language identifiers around the code.",
    ],
    table: [
      "MODE — TABLE (TSV):",
      "Extract tabular data as clean tab-separated values (TSV): separate cells on the same row with a single tab character (\\t) and each row with a newline.",
      "Preserve header names and numeric formatting exactly. For empty cells, keep the tab separator so columns stay aligned.",
    ],
  };

  const verifyRules = verify
    ? [
        "VERIFICATION PASS:",
        "After transcribing, silently inspect the image a second time line by line to catch any misread letter, swapped digit, missing punctuation mark, or dropped line.",
        "Only populate uncertainSpots for genuinely blurry, faint, obscured, handwritten-ambiguous, or cropped characters where two readings are visually plausible.",
        "Do NOT alter exactText with notes or [sic] markers — keep exactText strictly pure and ready to copy.",
        "Respond strictly with valid JSON matching the provided schema.",
      ]
    : [
        "OUTPUT FORMAT:",
        "Output ONLY the raw transcribed text and nothing else.",
      ];

  return [...coreRules, "", ...modeRules[mode], "", ...verifyRules].join("\n");
};

const isTransientError = (err: unknown): boolean => {
  const message = err instanceof Error ? err.message : String(err);
  const status = (err as { status?: number })?.status;
  return (
    status === 500 ||
    status === 502 ||
    status === 503 ||
    status === 504 ||
    /UNAVAILABLE|DEADLINE_EXCEEDED|ECONNRESET|ETIMEDOUT/i.test(message)
  );
};

const sleep = (ms: number) => new Promise((resolve) => setTimeout(resolve, ms));

const sanitizeUncertainSpots = (raw: unknown): UncertainSpot[] => {
  if (!Array.isArray(raw)) {
    return [];
  }
  return raw
    .filter((item): item is Record<string, unknown> => Boolean(item && typeof item === "object"))
    .slice(0, 25)
    .map((item) => ({
      line:
        typeof item.line === "number" && Number.isFinite(item.line) && item.line > 0
          ? Math.floor(item.line)
          : 1,
      snippet: typeof item.snippet === "string" ? item.snippet.slice(0, 120) : "",
      reason: typeof item.reason === "string" ? item.reason.slice(0, 240) : "",
    }))
    .filter((spot) => spot.snippet.length > 0 || spot.reason.length > 0);
};

async function runExtraction(
  ai: GoogleGenAI,
  imageBase64: string,
  mimeType: string,
  mode: ExtractMode,
  verify: boolean,
): Promise<ExtractResponsePayload> {
  const systemInstruction = buildSystemInstruction(mode, verify);
  const promptText = verify
    ? "Transcribe all visible text in this image strictly verbatim, double-check every character for OCR errors, and return the JSON object."
    : "Transcribe all visible text in this image strictly verbatim.";

  let lastError: unknown = null;

  for (let attempt = 0; attempt < 2; attempt++) {
    try {
      const interaction = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data: imageBase64,
          },
          {
            type: "text",
            text: promptText,
          },
        ],
        generation_config: {
          thinking_level: verify ? "medium" : "minimal",
        },
        ...(verify
          ? {
              response_format: {
                type: "text",
                mime_type: "application/json",
                schema: {
                  type: "object",
                  properties: {
                    exactText: {
                      type: "string",
                      description:
                        "Complete verbatim text copied from the image with zero additions, omissions, or corrections.",
                    },
                    language: {
                      type: "string",
                      description:
                        "Detected primary language or format, e.g., English, French, Arabic, Code, Tabular.",
                    },
                    uncertainSpots: {
                      type: "array",
                      description:
                        "Truly blurry, obscured, cropped, or ambiguous characters that deserve manual checking. Empty if everything is clear.",
                      items: {
                        type: "object",
                        properties: {
                          line: {
                            type: "integer",
                            description: "1-based line number in exactText.",
                          },
                          snippet: {
                            type: "string",
                            description: "Short excerpt around the uncertain character(s).",
                          },
                          reason: {
                            type: "string",
                            description: "Why the character(s) could be misread.",
                          },
                        },
                        required: ["line", "snippet", "reason"],
                      },
                    },
                  },
                  required: ["exactText", "language", "uncertainSpots"],
                },
              },
            }
          : {}),
        store: false,
      });

      const rawOutput = interaction.output_text ?? "";

      if (verify) {
        const trimmed = rawOutput.trim();
        if (!trimmed) {
          return {
            exactText: "",
            language: "None",
            uncertainSpots: [],
            emptyImage: true,
          };
        }
        try {
          const parsed = JSON.parse(trimmed) as {
            exactText?: unknown;
            language?: unknown;
            uncertainSpots?: unknown;
          };
          const exactText = typeof parsed.exactText === "string" ? parsed.exactText : "";
          const language =
            typeof parsed.language === "string" && parsed.language.trim()
              ? parsed.language.trim().slice(0, 64)
              : "Auto";
          const uncertainSpots = sanitizeUncertainSpots(parsed.uncertainSpots);
          return {
            exactText,
            language,
            uncertainSpots,
            emptyImage: exactText.trim().length === 0,
          };
        } catch {
          return {
            exactText: rawOutput,
            language: "Auto",
            uncertainSpots: [],
            emptyImage: rawOutput.trim().length === 0,
          };
        }
      }

      return {
        exactText: rawOutput,
        language: "Auto",
        uncertainSpots: [],
        emptyImage: rawOutput.trim().length === 0,
      };
    } catch (err) {
      lastError = err;
      if (attempt === 0 && isTransientError(err)) {
        await sleep(800);
        continue;
      }
      throw err;
    }
  }

  throw lastError ?? new Error("Extraction failed.");
}

async function startServer() {
  const app = express();
  app.disable("x-powered-by");

  app.use((req, res, next) => {
    res.setHeader("X-Content-Type-Options", "nosniff");
    res.setHeader("Referrer-Policy", "strict-origin-when-cross-origin");
    next();
  });

  app.get("/api/health", (_req, res) => {
    res.json({ ok: true });
  });

  interface ValidatedExtractRequest {
    base64Data: string;
    mimeType: string;
    mode: ExtractMode;
    verify: boolean;
  }

  const validateExtractBody = (
    body: unknown,
  ): { ok: true; value: ValidatedExtractRequest } | { ok: false; status: number; error: string } => {
    if (!body || typeof body !== "object") {
      return { ok: false, status: 400, error: "Invalid request payload." };
    }
    const record = body as Record<string, unknown>;

    const rawMime = typeof record.mimeType === "string" ? record.mimeType.trim().toLowerCase() : "";
    const mimeType = rawMime === "image/jpg" ? "image/jpeg" : rawMime;
    if (!ALLOWED_MIME_TYPES.has(mimeType)) {
      return {
        ok: false,
        status: 400,
        error: "Unsupported image format. Please use PNG, JPEG, WebP, GIF, BMP, or TIFF.",
      };
    }

    const rawBase64Input =
      typeof record.imageBase64 === "string" ? record.imageBase64.trim() : "";
    const base64Data = rawBase64Input.replace(/^data:image\/[a-zA-Z0-9+.-]+;base64,/, "");

    if (!base64Data) {
      return { ok: false, status: 400, error: "Missing image data." };
    }
    if (base64Data.length > MAX_BASE64_LENGTH) {
      return {
        ok: false,
        status: 413,
        error: "Image is too large. Please upload an image under 15 MB.",
      };
    }
    if (!BASE64_PATTERN.test(base64Data)) {
      return { ok: false, status: 400, error: "Image data is not valid base64." };
    }

    const rawMode = typeof record.mode === "string" ? record.mode.trim().toLowerCase() : "verbatim";
    const mode: ExtractMode = ALLOWED_MODES.has(rawMode)
      ? (rawMode as ExtractMode)
      : "verbatim";
    const verify = record.verify === true;

    return { ok: true, value: { base64Data, mimeType, mode, verify } };
  };

  const mapGeminiError = (err: unknown): { status: number; error: string } => {
    const message = err instanceof Error ? err.message : "Failed to extract text from image.";
    const status = (err as { status?: number })?.status;
    console.error("Extraction error:", message);

    if (status === 403 || /PERMISSION_DENIED|API_KEY_INVALID/i.test(message)) {
      return {
        status: 403,
        error:
          "The server API key was rejected. Please verify your GEMINI_API_KEY in Settings > Secrets.",
      };
    }
    if (status === 429 || /RESOURCE_EXHAUSTED|quota/i.test(message)) {
      return {
        status: 429,
        error:
          "Rate limit or quota exceeded. Please wait a moment and try again, or check billing in Settings > Secrets.",
      };
    }
    return {
      status: 502,
      error: "Could not read text from the image right now. Please try again.",
    };
  };

  app.post("/api/extract", express.json({ limit: "24mb" }), async (req, res) => {
    const validated = validateExtractBody(req.body);
    if (!validated.ok) {
      res.status(validated.status).json({ error: validated.error });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Server API key is not configured. Please check your GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    try {
      const { base64Data, mimeType, mode, verify } = validated.value;
      const result = await runExtraction(ai, base64Data, mimeType, mode, verify);
      res.json(result);
    } catch (err) {
      const mapped = mapGeminiError(err);
      res.status(mapped.status).json({ error: mapped.error });
    }
  });

  app.post("/api/extract-stream", express.json({ limit: "24mb" }), async (req, res) => {
    const validated = validateExtractBody(req.body);
    if (!validated.ok) {
      res.status(validated.status).json({ error: validated.error });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Server API key is not configured. Please check your GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const { base64Data, mimeType, mode } = validated.value;
    const systemInstruction = buildSystemInstruction(mode, false);

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    let clientClosed = false;
    req.on("close", () => {
      clientClosed = true;
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: systemInstruction,
        input: [
          {
            type: "image",
            mime_type: mimeType,
            data: base64Data,
          },
          {
            type: "text",
            text: "Transcribe all visible text in this image strictly verbatim.",
          },
        ],
        generation_config: {
          thinking_level: "minimal",
        },
        stream: true,
        store: false,
      });

      let fullText = "";
      for await (const event of stream) {
        if (clientClosed) {
          break;
        }
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          fullText += event.delta.text;
          sendEvent({ type: "delta", text: event.delta.text });
        }
      }

      sendEvent({ type: "done", emptyImage: fullText.trim().length === 0 });
    } catch (err) {
      const mapped = mapGeminiError(err);
      sendEvent({ type: "error", error: mapped.error });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  const ALLOWED_ASSIST_TASKS = new Set([
    "summarize",
    "proofread",
    "rewrite",
    "bullets",
    "custom",
  ]);
  const MAX_ASSIST_TEXT_LENGTH = 120_000;
  const MAX_INSTRUCTION_LENGTH = 1_500;

  type AssistTask = "summarize" | "proofread" | "rewrite" | "bullets" | "custom";

  const buildAssistSystemInstruction = (task: AssistTask): string => {
    const shared = [
      "You are Rania writer, a fast, precise writing assistant fluent in Arabic and English.",
      "CRITICAL RULES:",
      "1. Output ONLY the final requested result. Do NOT add introductory phrases (like 'إليك الملخص:' or 'Here is the summary:'), closing remarks, or commentary unless the user explicitly asks for explanations or a list of corrections.",
      "2. Respond in the same language as the source text unless the user explicitly asks for a different language.",
      "3. Stay strictly faithful to facts, names, dates, and numbers from the source text. Never fabricate information.",
      "4. Follow any specific user instruction (length, number of points, tone, format, audience, language) with top priority.",
      "5. For Arabic text, use accurate grammar, proper hamza placement (أ/إ/آ/ء/ئ/ؤ), correct ta marbuta/ha (ة/ه), and proper Arabic punctuation (، ؛ ؟).",
    ];

    const taskGuides: Record<AssistTask, string> = {
      summarize:
        "TASK — SUMMARIZE: Produce a clear, concise, high-impact summary capturing the essential ideas and key figures according to the user's request.",
      proofread:
        "TASK — PROOFREAD & EDIT: Carefully correct spelling, grammar, punctuation, hamza forms, spacing, and awkward typos while keeping the author's original meaning, tone, and structure intact.",
      rewrite:
        "TASK — POLISH & REWRITE: Improve clarity, flow, cohesion, and phrasing according to the user's request while preserving all factual content.",
      bullets:
        "TASK — KEY POINTS: Extract crisp, scannable bullet points (using • or -) covering the main takeaways as requested by the user.",
      custom:
        "TASK — CUSTOM REQUEST: Execute the user's exact instruction on the provided text directly and accurately.",
    };

    return [...shared, "", taskGuides[task]].join("\n");
  };

  app.post("/api/assist-stream", express.json({ limit: "2mb" }), async (req, res) => {
    const body = req.body as Record<string, unknown> | undefined;
    if (!body || typeof body !== "object") {
      res.status(400).json({ error: "Invalid request payload." });
      return;
    }

    const rawText = typeof body.text === "string" ? body.text.trim() : "";
    if (!rawText) {
      res.status(400).json({ error: "Please enter or paste text first." });
      return;
    }
    if (rawText.length > MAX_ASSIST_TEXT_LENGTH) {
      res.status(413).json({
        error: "Text is too long. Please shorten it to under 120,000 characters.",
      });
      return;
    }

    const rawTask = typeof body.task === "string" ? body.task.trim().toLowerCase() : "summarize";
    const task: AssistTask = ALLOWED_ASSIST_TASKS.has(rawTask)
      ? (rawTask as AssistTask)
      : "summarize";

    const rawInstruction =
      typeof body.instruction === "string"
        ? body.instruction.trim().slice(0, MAX_INSTRUCTION_LENGTH)
        : "";

    if (task === "custom" && !rawInstruction) {
      res.status(400).json({ error: "Please write what you would like to do with the text." });
      return;
    }

    const ai = getAiClient();
    if (!ai) {
      res.status(503).json({
        error:
          "Server API key is not configured. Please check your GEMINI_API_KEY in Settings > Secrets.",
      });
      return;
    }

    const userPrompt = rawInstruction
      ? `USER REQUEST:\n${rawInstruction}\n\nSOURCE TEXT:\n${rawText}`
      : `SOURCE TEXT:\n${rawText}`;

    res.setHeader("Content-Type", "text/event-stream; charset=utf-8");
    res.setHeader("Cache-Control", "no-cache, no-transform");
    res.setHeader("Connection", "keep-alive");
    res.setHeader("X-Accel-Buffering", "no");
    res.flushHeaders();

    let clientClosed = false;
    req.on("close", () => {
      clientClosed = true;
    });

    const sendEvent = (payload: Record<string, unknown>) => {
      if (!clientClosed && !res.writableEnded) {
        res.write(`data: ${JSON.stringify(payload)}\n\n`);
      }
    };

    try {
      const stream = await ai.interactions.create({
        model: "gemini-helium",
        system_instruction: buildAssistSystemInstruction(task),
        input: userPrompt,
        generation_config: {
          thinking_level: "minimal",
        },
        stream: true,
        store: false,
      });

      for await (const event of stream) {
        if (clientClosed) {
          break;
        }
        if (event.event_type === "step.delta" && event.delta.type === "text" && event.delta.text) {
          sendEvent({ type: "delta", text: event.delta.text });
        }
      }

      sendEvent({ type: "done" });
    } catch (err) {
      const mapped = mapGeminiError(err);
      sendEvent({ type: "error", error: mapped.error });
    } finally {
      if (!res.writableEnded) {
        res.end();
      }
    }
  });

  app.use((err: unknown, _req: express.Request, res: express.Response, next: express.NextFunction) => {
    const bodyErr = err as { type?: string; status?: number };
    if (bodyErr?.type === "entity.too.large" || bodyErr?.status === 413) {
      res.status(413).json({
        error: "Image is too large. Please upload an image under 15 MB.",
      });
      return;
    }
    if (bodyErr?.type === "entity.parse.failed" || bodyErr?.status === 400) {
      res.status(400).json({ error: "Invalid JSON request body." });
      return;
    }
    next(err);
  });

  if (IS_PROD) {
    const distDir = path.resolve(__dirname, "dist");
    if (fs.existsSync(distDir)) {
      app.use(express.static(distDir));
      app.get("*", (req, res, next) => {
        if (req.path.startsWith("/api/")) {
          next();
          return;
        }
        const indexPath = path.resolve(distDir, "index.html");
        if (indexPath.startsWith(distDir + path.sep) && fs.existsSync(indexPath)) {
          res.sendFile(indexPath);
          return;
        }
        res.status(404).send("Not found");
      });
    }
  } else {
    const { createServer: createViteServer } = await import("vite");
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Verbatim server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
