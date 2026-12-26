/**
 * Sarvam AI `saaras:v4` Speech-to-Text REST client (`mode="codemix"`).
 * Strictly NO third-party AI SDKs.
 * Endpoint: `POST https://api.sarvam.ai/speech-to-text`
 */

export const SARVAM_STT_ENDPOINT = "https://api.sarvam.ai/speech-to-text";
export const SARVAM_STT_MODEL = "saaras:v4";
export const MAX_VOICE_CLIP_SECONDS = 30;
// Generous byte ceiling for a 30s webm/wav clip (~8 MB)
const MAX_AUDIO_BYTES = 8 * 1024 * 1024;

export interface SarvamSttSuccess {
  ok: true;
  transcript: string;
  languageCode: string;
}

export type SarvamSttErrorCode =
  | "MISSING_API_KEY"
  | "CLIP_TOO_LONG"
  | "EMPTY_AUDIO"
  | "EMPTY_TRANSCRIPT"
  | "FORBIDDEN"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "API_ERROR";

export interface SarvamSttFailure {
  ok: false;
  code: SarvamSttErrorCode;
  status: number;
  message: string;
}

export type SarvamSttResult = SarvamSttSuccess | SarvamSttFailure;

export function mapUiLangToSarvamCode(lang?: string | null): string {
  const normalized = (lang ?? "").trim().toLowerCase();
  if (normalized === "en" || normalized === "en-in") return "en-IN";
  if (normalized === "ta" || normalized === "ta-in") return "ta-IN";
  if (normalized === "hi" || normalized === "hi-in") return "hi-IN";
  return "unknown";
}

/**
 * Transcribes an audio clip via Sarvam `saaras:v4` with `mode="codemix"`.
 */
export async function transcribeAudioWithSaaras(input: {
  audioBlob: Blob;
  fileName?: string;
  lang?: string | null;
  durationSeconds?: number | null;
}): Promise<SarvamSttResult> {
  if (
    typeof input.durationSeconds === "number" &&
    input.durationSeconds > MAX_VOICE_CLIP_SECONDS
  ) {
    return {
      ok: false,
      code: "CLIP_TOO_LONG",
      status: 400,
      message: `Voice clip exceeds the ${MAX_VOICE_CLIP_SECONDS}-second limit. Please record a shorter clip.`,
    };
  }

  if (!input.audioBlob || input.audioBlob.size === 0) {
    return {
      ok: false,
      code: "EMPTY_AUDIO",
      status: 400,
      message: "No audio was captured. Please hold/tap the mic and try speaking again.",
    };
  }

  if (input.audioBlob.size > MAX_AUDIO_BYTES) {
    return {
      ok: false,
      code: "CLIP_TOO_LONG",
      status: 413,
      message: "Audio file is too large for a 30-second clip. Please try a shorter recording.",
    };
  }

  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      code: "MISSING_API_KEY",
      status: 503,
      message:
        "Voice transcription requires SARVAM_API_KEY in .env.local (saaras:v4). You can still type your entry below.",
    };
  }

  const languageCode = mapUiLangToSarvamCode(input.lang);
  const rawType = input.audioBlob.type || "audio/webm";
  const fileName =
    input.fileName ?? (rawType.includes("wav") ? "voice.wav" : "voice.webm");

  try {
    const formData = new FormData();
    formData.append("file", input.audioBlob, fileName);
    formData.append("model", SARVAM_STT_MODEL);
    formData.append("mode", "codemix");
    formData.append("language_code", languageCode);

    const response = await fetch(SARVAM_STT_ENDPOINT, {
      method: "POST",
      headers: {
        "api-subscription-key": apiKey,
      },
      body: formData,
      cache: "no-store",
    });

    if (response.status === 403) {
      return {
        ok: false,
        code: "FORBIDDEN",
        status: 403,
        message:
          "Sarvam Speech-to-Text rejected the API key (403 Forbidden). Verify SARVAM_API_KEY permissions.",
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        status: 429,
        message:
          "Sarvam Speech-to-Text rate limit reached (429). Please wait a moment and try again.",
      };
    }

    if (response.status === 503) {
      return {
        ok: false,
        code: "SERVICE_UNAVAILABLE",
        status: 503,
        message:
          "Sarvam Speech-to-Text is temporarily unavailable (503). Please type your entry below.",
      };
    }

    const data = (await response.json().catch(() => null)) as {
      transcript?: string;
      language_code?: string;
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
          `Speech-to-text failed with HTTP ${response.status}.`,
      };
    }

    const transcript = (data?.transcript ?? "").trim();
    if (!transcript) {
      return {
        ok: false,
        code: "EMPTY_TRANSCRIPT",
        status: 422,
        message:
          "Could not hear any speech clearly. Please speak closer to the mic or type your entry.",
      };
    }

    return {
      ok: true,
      transcript,
      languageCode: data?.language_code ?? languageCode,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Network error";
    return {
      ok: false,
      code: "API_ERROR",
      status: 502,
      message: `Unable to reach Sarvam Speech-to-Text: ${detail}`,
    };
  }
}
