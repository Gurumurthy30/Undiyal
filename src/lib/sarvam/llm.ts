/**
 * Sarvam AI REST client — strictly NO third-party AI SDKs.
 * Uses Sarvam's documented v2 Chat Completions endpoint (`https://api.sarvam.ai/v2/chat/completions`)
 * with header `api-subscription-key` and model `sarvam-105b-conversations`.
 */

export const SARVAM_CHAT_ENDPOINT = "https://api.sarvam.ai/v2/chat/completions";
export const SARVAM_DEFAULT_MODEL = "sarvam-105b-conversations";

export interface SarvamChatMessage {
  role: "system" | "user" | "assistant";
  content: string;
}

export interface SarvamChatSuccess {
  ok: true;
  model: string;
  reply: string;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
}

export type SarvamErrorCode =
  | "MISSING_API_KEY"
  | "FORBIDDEN"
  | "RATE_LIMITED"
  | "SERVICE_UNAVAILABLE"
  | "API_ERROR";

export interface SarvamChatFailure {
  ok: false;
  code: SarvamErrorCode;
  status: number;
  message: string;
}

export type SarvamChatResult = SarvamChatSuccess | SarvamChatFailure;

interface SarvamRawResponse {
  model?: string;
  choices?: Array<{
    message?: {
      role?: string;
      content?: string | null;
    };
  }>;
  usage?: {
    prompt_tokens?: number;
    completion_tokens?: number;
    total_tokens?: number;
  };
  error?: {
    message?: string;
  };
}

/**
 * Calls Sarvam AI `sarvam-105b-conversations` via native `fetch`.
 * Handles missing API key, 403, 429, and 503 cleanly without throwing raw secrets.
 */
export async function callSarvamChat(input: {
  messages: SarvamChatMessage[];
  temperature?: number;
  maxTokens?: number;
  model?: string;
}): Promise<SarvamChatResult> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();

  if (!apiKey) {
    return {
      ok: false,
      code: "MISSING_API_KEY",
      status: 200,
      message:
        "Sarvam AI is not configured yet. Add SARVAM_API_KEY to .env.local to enable live replies.",
    };
  }

  const model = input.model ?? SARVAM_DEFAULT_MODEL;

  try {
    const response = await fetch(SARVAM_CHAT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model,
        messages: input.messages,
        temperature: input.temperature ?? 0.4,
        max_tokens: input.maxTokens ?? 256,
      }),
      cache: "no-store",
    });

    if (response.status === 403) {
      return {
        ok: false,
        code: "FORBIDDEN",
        status: 403,
        message: "Sarvam AI rejected the API key (403 Forbidden). Verify SARVAM_API_KEY permissions.",
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        status: 429,
        message: "Sarvam AI rate limit reached (429). Please wait a moment and try again.",
      };
    }

    if (response.status === 503) {
      return {
        ok: false,
        code: "SERVICE_UNAVAILABLE",
        status: 503,
        message: "Sarvam AI is temporarily unavailable (503). Deterministic math remains fully available.",
      };
    }

    const data = (await response.json().catch(() => null)) as SarvamRawResponse | null;

    if (!response.ok) {
      return {
        ok: false,
        code: "API_ERROR",
        status: response.status,
        message:
          data?.error?.message ??
          `Sarvam AI request failed with HTTP ${response.status}.`,
      };
    }

    const reply = data?.choices?.[0]?.message?.content?.trim();
    if (!reply) {
      return {
        ok: false,
        code: "API_ERROR",
        status: 502,
        message: "Sarvam AI returned an empty completion.",
      };
    }

    return {
      ok: true,
      model: data?.model ?? model,
      reply,
      usage: data?.usage,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Network error";
    return {
      ok: false,
      code: "API_ERROR",
      status: 502,
      message: `Unable to reach Sarvam AI: ${detail}`,
    };
  }
}
