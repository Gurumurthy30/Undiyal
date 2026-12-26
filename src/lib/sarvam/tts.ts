/**
 * Sarvam AI `bulbul:v4-flash` Text-to-Speech REST client.
 * Fixes cutoff bug by:
 *   1. Stripping Markdown (`#`, `*`, `_`, backticks, tables, URLs) and converting `₹` -> "rupees ".
 *   2. Splitting long text cleanly at sentence boundaries into chunks of <= 450 chars.
 *   3. Synthesizing each chunk sequentially and returning `{ chunks: string[], mimeType: "audio/wav" }`.
 * Strictly NO third-party AI SDKs.
 */

export const SARVAM_TTS_ENDPOINT = "https://api.sarvam.ai/text-to-speech";
export const SARVAM_TTS_MODEL = "bulbul:v4-flash";
export const MAX_TTS_CHUNK_CHARS = 450;
export const MAX_TTS_TOTAL_CHARS = 4500;

export type TtsLanguage = "en" | "ta" | "hi";

export interface SarvamTtsSuccess {
  ok: true;
  chunks: string[];
  mimeType: "audio/wav";
  cached: boolean;
}

export type SarvamTtsErrorCode =
  | "MISSING_API_KEY"
  | "EMPTY_TEXT"
  | "FORBIDDEN"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "API_ERROR";

export interface SarvamTtsFailure {
  ok: false;
  code: SarvamTtsErrorCode;
  status: number;
  message: string;
}

export type SarvamTtsResult = SarvamTtsSuccess | SarvamTtsFailure;

// Server-side in-memory cache keyed by BCP-47 lang + single chunk text
const chunkCache = new Map<string, string>();
const MAX_CACHE_ENTRIES = 128;

const LANG_TO_BCP47: Record<TtsLanguage, string> = {
  en: "en-IN",
  ta: "ta-IN",
  hi: "hi-IN",
};

/**
 * Strips Markdown symbols, tables, URLs, and converts `₹` into `"rupees "`
 * for natural, uninterrupted speech synthesis.
 */
export function cleanTextForTts(raw: string): string {
  const cleaned = raw
    // Convert markdown links [label](url) -> label
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    // Strip raw URLs
    .replace(/https?:\/\/\S+/gi, "")
    // Remove code blocks and inline backticks
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/`([^`]*)`/g, "$1")
    // Remove table separator rows (| :--- | ---: |)
    .replace(/^\|[\s:|-]+\|$/gm, " ")
    // Replace remaining table pipes with gentle pauses
    .replace(/\|/g, ", ")
    // Strip heading markers, blockquotes, list bullets
    .replace(/^\s{0,3}(#{1,6}|>+|-|\*|\+)\s+/gm, "")
    // Strip bold/italic/underline markers
    .replace(/(\*\*|__|\*|_)/g, "")
    // Convert ₹ currency symbol to natural spoken word
    .replace(/₹\s*/g, "rupees ")
    // Convert common symbols cleanly
    .replace(/−/g, "minus ")
    .replace(/✓/g, "")
    // Normalize newlines & whitespace
    .replace(/\n+/g, ". ")
    .replace(/\.{2,}/g, ".")
    .replace(/\s{2,}/g, " ")
    .trim();

  if (cleaned.length <= MAX_TTS_TOTAL_CHARS) {
    return cleaned;
  }

  const sliced = cleaned.slice(0, MAX_TTS_TOTAL_CHARS);
  const lastBoundary = Math.max(sliced.lastIndexOf(". "), sliced.lastIndexOf(" "));
  return (lastBoundary > 200 ? sliced.slice(0, lastBoundary) : sliced).trim();
}

/**
 * Splits cleaned text cleanly at sentence boundaries into chunks <= `maxChars` (default 450).
 */
export function splitIntoSpeechChunks(
  cleanedText: string,
  maxChars: number = MAX_TTS_CHUNK_CHARS
): string[] {
  const text = cleanedText.trim();
  if (!text) return [];
  if (text.length <= maxChars) return [text];

  // Split on sentence terminators (English, Hindi danda, newline) while keeping punctuation
  const sentences = text
    .split(/(?<=[.!?।])\s+/)
    .map((s) => s.trim())
    .filter(Boolean);

  const chunks: string[] = [];
  let current = "";

  for (const sentence of sentences) {
    if (sentence.length > maxChars) {
      if (current) {
        chunks.push(current.trim());
        current = "";
      }
      // Hard-split overly long sentence cleanly on word boundaries
      const words = sentence.split(/\s+/);
      let part = "";
      for (const word of words) {
        const candidate = part ? `${part} ${word}` : word;
        if (candidate.length > maxChars && part) {
          chunks.push(part.trim());
          part = word;
        } else {
          part = candidate;
        }
      }
      if (part.trim()) {
        current = part.trim();
      }
      continue;
    }

    const candidate = current ? `${current} ${sentence}` : sentence;
    if (candidate.length > maxChars && current) {
      chunks.push(current.trim());
      current = sentence;
    } else {
      current = candidate;
    }
  }

  if (current.trim()) {
    chunks.push(current.trim());
  }

  return chunks;
}

export function mapTtsLanguageCode(lang?: string | null): TtsLanguage {
  const lower = (lang ?? "").trim().toLowerCase();
  if (lower.startsWith("ta")) return "ta";
  if (lower.startsWith("hi")) return "hi";
  return "en";
}

/**
 * Synthesizes long or short text via sequential `bulbul:v4-flash` calls,
 * returning an array of base64 WAV chunks so nothing cuts off.
 */
export async function synthesizeWithBulbul(input: {
  text: string;
  lang?: string | null;
}): Promise<SarvamTtsResult> {
  const lang = mapTtsLanguageCode(input.lang);
  const targetLanguageCode = LANG_TO_BCP47[lang];
  const cleanedText = cleanTextForTts(input.text);

  if (!cleanedText) {
    return {
      ok: false,
      code: "EMPTY_TEXT",
      status: 400,
      message: "There is no readable text to play aloud.",
    };
  }

  const textChunks = splitIntoSpeechChunks(cleanedText, MAX_TTS_CHUNK_CHARS);
  const apiKey = process.env.SARVAM_API_KEY?.trim();

  // Check whether all chunks are already cached before rejecting missing key
  const allCached = textChunks.every((ch) =>
    chunkCache.has(`${targetLanguageCode}::${ch}`)
  );

  if (!allCached && !apiKey) {
    return {
      ok: false,
      code: "MISSING_API_KEY",
      status: 503,
      message:
        "Read aloud needs SARVAM_API_KEY in .env.local (bulbul:v4-flash).",
    };
  }

  const audioChunks: string[] = [];
  let servedAllFromCache = true;

  for (const chunk of textChunks) {
    const cacheKey = `${targetLanguageCode}::${chunk}`;
    const hit = chunkCache.get(cacheKey);
    if (hit) {
      audioChunks.push(hit);
      continue;
    }

    servedAllFromCache = false;
    try {
      const response = await fetch(SARVAM_TTS_ENDPOINT, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "api-subscription-key": apiKey!,
        },
        body: JSON.stringify({
          model: SARVAM_TTS_MODEL,
          target_language_code: targetLanguageCode,
          inputs: [chunk],
        }),
        cache: "no-store",
      });

      if (response.status === 403) {
        return {
          ok: false,
          code: "FORBIDDEN",
          status: 403,
          message:
            "Sarvam Text-to-Speech rejected the API key (403 Forbidden). Check SARVAM_API_KEY permissions.",
        };
      }

      if (response.status === 429) {
        return {
          ok: false,
          code: "RATE_LIMITED",
          status: 429,
          message:
            "Sarvam Text-to-Speech rate limit reached (429). Please wait a moment and retry.",
        };
      }

      if (response.status === 503) {
        return {
          ok: false,
          code: "SERVICE_UNAVAILABLE",
          status: 503,
          message: "Sarvam Text-to-Speech is temporarily unavailable (503).",
        };
      }

      const data = (await response.json().catch(() => null)) as {
        audios?: string[];
        error?: { message?: string };
        message?: string;
      } | null;

      if (!response.ok) {
        return {
          ok: false,
          code: "API_ERROR",
          status: response.status,
          message:
            data?.error?.message ??
            data?.message ??
            `Text-to-speech failed with HTTP ${response.status}.`,
        };
      }

      const audioBase64 = data?.audios?.[0];
      if (!audioBase64) {
        return {
          ok: false,
          code: "API_ERROR",
          status: 502,
          message: "Sarvam Text-to-Speech returned empty audio for a chunk.",
        };
      }

      if (chunkCache.size >= MAX_CACHE_ENTRIES) {
        const oldestKey = chunkCache.keys().next().value;
        if (oldestKey) chunkCache.delete(oldestKey);
      }
      chunkCache.set(cacheKey, audioBase64);
      audioChunks.push(audioBase64);
    } catch (err) {
      const detail = err instanceof Error ? err.message : "Network error";
      return {
        ok: false,
        code: "API_ERROR",
        status: 502,
        message: `Unable to reach Sarvam Text-to-Speech: ${detail}`,
      };
    }
  }

  return {
    ok: true,
    chunks: audioChunks,
    mimeType: "audio/wav",
    cached: servedAllFromCache,
  };
}
