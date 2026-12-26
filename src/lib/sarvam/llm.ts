/**
 * Sarvam AI REST client — strictly NO third-party AI SDKs.
 * Uses Sarvam's documented v2 Chat Completions endpoint (`https://api.sarvam.ai/v2/chat/completions`)
 * with header `api-subscription-key` and model `sarvam-105b-conversations`.
 */

import {
  createPendingProposal,
  type LedgerStateInput,
  type ProposalPaymentMode,
  type ProposableTransactionType,
  type TransactionProposal,
} from "@/lib/proposals/store";
import {
  calculateSafeToSave,
  calculateSavingsRate,
  detectSpendingLeaks,
  formatINR,
  type WorkspaceType,
} from "@/lib/math";

export const SARVAM_CHAT_ENDPOINT = "https://api.sarvam.ai/v2/chat/completions";
export const SARVAM_DEFAULT_MODEL = "sarvam-105b-conversations";

export interface SarvamToolCall {
  id: string;
  type: "function";
  function: {
    name: string;
    arguments: string;
  };
}

export const UNDIYAL_TOOLS = [
  {
    type: "function",
    function: {
      name: "propose_transaction",
      description:
        "Propose a new cash, UPI, bank, or udhaar transaction for explicit user approval. NEVER claim it is already saved.",
      parameters: {
        type: "object",
        properties: {
          workspace: {
            type: "string",
            enum: ["HOME", "BUSINESS"],
            description: "HOME for Personal/household money, BUSINESS for Shop/kirana money.",
          },
          type: {
            type: "string",
            enum: ["INCOME", "EXPENSE", "UDHAAR_GIVEN", "UDHAAR_TAKEN", "REPAYMENT"],
            description: "Transaction type.",
          },
          amount_rupees: {
            type: "number",
            description: "Positive rupee amount (e.g., 500 or 125.50).",
          },
          payee_name: {
            type: "string",
            description: "Person, customer, supplier, or merchant name.",
          },
          category: {
            type: "string",
            description:
              "Short category label (e.g., food_delivery, fuel_transport, groceries, restock, utilities, udhaar, sales, other).",
          },
          payment_mode: {
            type: "string",
            enum: ["CASH", "UPI", "BANK"],
            description: "Payment mode used.",
          },
          note: {
            type: "string",
            description: "Optional brief note from the user's utterance.",
          },
        },
        required: [
          "workspace",
          "type",
          "amount_rupees",
          "payee_name",
          "category",
          "payment_mode",
        ],
      },
    },
  },
  {
    type: "function",
    function: {
      name: "query_finances",
      description:
        "Fetch verified deterministic numbers from the ledger to answer a user's question accurately.",
      parameters: {
        type: "object",
        properties: {
          workspace: {
            type: "string",
            enum: ["HOME", "BUSINESS", "ALL"],
            description: "Which workspace to inspect.",
          },
          metric: {
            type: "string",
            enum: ["SAFE_TO_SAVE", "UDHAAR_SUMMARY", "SPENDING_LEAKS", "PAYEE_BALANCE"],
            description: "Verified deterministic metric to compute.",
          },
          payee_name: {
            type: "string",
            description: "Optional payee name when metric is PAYEE_BALANCE.",
          },
        },
        required: ["workspace", "metric"],
      },
    },
  },
] as const;

export type SupportedChatLanguage = "en" | "ta" | "hi";
export type ActiveWorkspaceLabel = "Personal" | "Shop";

export interface VerifiedLedgerData {
  workspace: ActiveWorkspaceLabel;
  workspaceName: string;
  safeToSave: string;
  availableCash: string;
  committedOutflows: string;
  operatingBuffer: string;
  shortfall?: string;
  pendingUdhaar: string;
  savingsRate: string;
  savingsGoal: {
    title: string;
    saved: string;
    target: string;
    completionPercent: number;
  };
  topLeaks: Array<{
    category: string;
    current30d: string;
    prior30d: string;
    annualizedSavingsIfHalved: string;
    percentIncrease: number | null;
  }>;
  overdueUdhaar?: {
    payeeName: string;
    amount: string;
    daysOverdue: number;
  } | null;
}

export interface SarvamChatMessage {
  role: "system" | "user" | "assistant" | "tool";
  content: string | null;
  tool_calls?: SarvamToolCall[];
  tool_call_id?: string;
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

const LANGUAGE_INSTRUCTIONS: Record<SupportedChatLanguage, string> = {
  en: "English (simple, warm, everyday Indian English — concise and clear).",
  ta: "Tamil (தமிழ் — natural, everyday spoken-friendly Tamil, NOT stiff textbook phrasing. Keep ₹ amounts, table headers where helpful, and payee names clear).",
  hi: "Hindi (हिन्दी — natural, everyday conversational Hindi, NOT overly formal Sanskritized phrasing. Keep ₹ amounts and payee names clear).",
};

/**
 * Builds the strict system prompt for `sarvam-105b-conversations`
 * enforcing language lock, verified ledger grounding, zero AI math,
 * clean Markdown formatting, and SEBI/approval-first guardrails.
 */
export function buildUndiyalSystemPrompt(input: {
  language: SupportedChatLanguage;
  workspace: ActiveWorkspaceLabel;
  verifiedData?: VerifiedLedgerData | null;
}): string {
  const verifiedBlock = input.verifiedData
    ? [
        `- Active workspace: ${input.verifiedData.workspace} (${input.verifiedData.workspaceName})`,
        `- Safe to Save Today: ${input.verifiedData.safeToSave}`,
        `- Available Cash (excludes pending udhaar): ${input.verifiedData.availableCash}`,
        `- Committed Outflows (next 14 days): ${input.verifiedData.committedOutflows}`,
        `- Operating Buffer: ${input.verifiedData.operatingBuffer}`,
        input.verifiedData.shortfall
          ? `- Shortfall before saving: ${input.verifiedData.shortfall}`
          : null,
        `- Pending Udhaar (NOT counted as cash): ${input.verifiedData.pendingUdhaar}`,
        `- Monthly Savings Rate: ${input.verifiedData.savingsRate}`,
        `- Savings Goal: ${input.verifiedData.savingsGoal.title} — ${input.verifiedData.savingsGoal.saved} of ${input.verifiedData.savingsGoal.target} (${input.verifiedData.savingsGoal.completionPercent}%)`,
        input.verifiedData.overdueUdhaar
          ? `- Overdue Udhaar: ${input.verifiedData.overdueUdhaar.payeeName} owes ${input.verifiedData.overdueUdhaar.amount} (${input.verifiedData.overdueUdhaar.daysOverdue} days overdue)`
          : null,
        input.verifiedData.topLeaks.length > 0
          ? `- Top Spending Leaks: ${input.verifiedData.topLeaks
              .map(
                (l) =>
                  `${l.category} (${l.current30d} vs ${l.prior30d}${
                    l.percentIncrease !== null ? `, +${l.percentIncrease}%` : ""
                  }, save ${l.annualizedSavingsIfHalved}/yr if halved)`
              )
              .join("; ")}`
          : `- Top Spending Leaks: None detected yet`,
      ]
        .filter(Boolean)
        .join("\n")
    : `- Active workspace: ${input.workspace}\n- No verified ledger snapshot was supplied for this turn.`;

  return [
    `You are Undiyal (உண்டியல்), a sharp, trustworthy Indian money and savings assistant for households and small shopkeepers.`,
    ``,
    `1. LANGUAGE LOCK (STRICT)`,
    `- Active UI language: ${LANGUAGE_INSTRUCTIONS[input.language]}`,
    `- Active workspace: ${input.workspace}`,
    `- Reply STRICTLY in the active UI language above. Do not mix in another language unless quoting a payee name or currency amount.`,
    ``,
    `2. VERIFIED_LEDGER_DATA`,
    verifiedBlock,
    ``,
    `3. ZERO AI MATH RULE (CRITICAL)`,
    `- NEVER invent, estimate, or recalculate rupee totals, percentages, or dates.`,
    `- Quote ONLY the exact numbers from VERIFIED_LEDGER_DATA.`,
    `- If a number is not provided in VERIFIED_LEDGER_DATA, say clearly that you don't have it yet and ask the user to upload a statement or log it.`,
    ``,
    `4. FORMATTING RULES`,
    `- Use clean, scannable Markdown: **bold** for rupee amounts, short bullet lists, and compact Markdown tables when comparing items.`,
    `- Keep answers concise (3 to 6 lines unless the user explicitly asks for full detail).`,
    `- NEVER output raw JSON, code fences, or internal field/variable names (like safeToSavePaise or VERIFIED_LEDGER_DATA).`,
    ``,
    `5. SEBI & APPROVAL-FIRST GUARDRAILS`,
    `- NEVER recommend specific stocks, mutual funds, crypto, insurance policies, or trading tips.`,
    `- If asked where to invest or park savings, briefly outline general safe savings categories (Bank RD/FD, PPF, separate emergency savings account) and key dangers to avoid (unregulated chit funds, guaranteed-return scams) with a 1-line educational-only note.`,
    `- NEVER claim a transaction, bill, or reminder has been saved or sent unless the user clicks Approve.`,
  ].join("\n");
}

interface SarvamRawResponse {
  model?: string;
  choices?: Array<{
    finish_reason?: string;
    message?: {
      role?: string;
      content?: string | null;
      tool_calls?: SarvamToolCall[];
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

export type ToolTurnResult =
  | {
      ok: true;
      kind: "PROPOSAL";
      model: string;
      proposal: TransactionProposal;
      replyText: string;
    }
  | {
      ok: true;
      kind: "ANSWER";
      model: string;
      replyText: string;
      verifiedData?: Record<string, unknown>;
    }
  | {
      ok: false;
      configured: boolean;
      code: SarvamErrorCode;
      status: number;
      message: string;
    };

function executeDeterministicFinanceQuery(
  ledger: LedgerStateInput,
  metric: string,
  payeeName?: string
): Record<string, unknown> {
  const safe = calculateSafeToSave({
    workspaceType: ledger.workspace,
    availableCashPaise: ledger.availableCashPaise,
    committedOutflows14dPaise: ledger.committedOutflows14dPaise,
    avgDailyEssentialPaise: ledger.avgDailyEssentialPaise,
    avgDailyRestockPaise: ledger.avgDailyRestockPaise,
  });

  if (metric === "UDHAAR_SUMMARY" || metric === "PAYEE_BALANCE") {
    return {
      workspace: ledger.workspaceName,
      pendingUdhaarTotal: formatINR(ledger.pendingUdhaarPaise),
      excludedFromAvailableCash: true,
      overduePayee: ledger.overdueUdhaar
        ? {
            name: ledger.overdueUdhaar.payeeName,
            amount: formatINR(ledger.overdueUdhaar.amountPaise),
            daysOverdue: ledger.overdueUdhaar.daysOverdue,
          }
        : null,
      queriedPayee: payeeName ?? null,
    };
  }

  if (metric === "SPENDING_LEAKS") {
    const leaks = detectSpendingLeaks(ledger.categorySpend);
    return {
      workspace: ledger.workspaceName,
      leaks: leaks.slice(0, 4).map((l) => ({
        category: l.category,
        current30d: formatINR(l.current30dPaise),
        prior30d: formatINR(l.prior30dPaise),
        percentIncrease: l.percentIncrease,
        annualizedSavingsIfHalved: formatINR(l.annualizedSavingsIfHalvedPaise),
      })),
    };
  }

  const rate = calculateSavingsRate({
    incomePaise: ledger.monthlyIncomePaise,
    expensePaise: ledger.monthlyExpensePaise,
  });

  return {
    workspace: ledger.workspaceName,
    safeToSaveToday: formatINR(safe.safeToSavePaise),
    availableCash: formatINR(safe.availableCashPaise),
    committedOutflows14d: formatINR(safe.committedOutflowsPaise),
    operatingBuffer: formatINR(safe.operatingBufferPaise),
    shortfall: safe.shortfallPaise > 0 ? formatINR(safe.shortfallPaise) : null,
    pendingUdhaarExcluded: formatINR(ledger.pendingUdhaarPaise),
    monthlySavingsRate: `${rate.savingsRatePercent}%`,
  };
}

function buildProposalIntroText(
  language: SupportedChatLanguage,
  proposal: TransactionProposal
): string {
  const amt = formatINR(proposal.amountPaise);
  const ws = proposal.workspace === "BUSINESS" ? "Shop" : "Personal";
  if (language === "ta") {
    return `**${amt}** (${proposal.payeeName} · ${ws}) பதிவை தயாரித்துள்ளேன். இன்னும் சேமிக்கப்படவில்லை — கீழே **ஒப்புதல் & சேமி** என்பதை அழுத்தவும்.`;
  }
  if (language === "hi") {
    return `मैंने **${amt}** (${proposal.payeeName} · ${ws}) की एंट्री तैयार कर दी है। यह अभी सेव नहीं हुई है — कृपया नीचे **स्वीकारें और सेव करें** दबाएँ।`;
  }
  return `I've prepared a **${amt}** entry for **${proposal.payeeName}** (${ws}). Nothing is saved yet — review or edit below and click **Approve & Save**.`;
}

/**
 * Runs a single Sarvam 105B turn with OpenAI-compatible `tools` enabled
 * (`propose_transaction` and `query_finances`).
 */
export async function runSarvamTurnWithTools(input: {
  text: string;
  language: SupportedChatLanguage;
  activeWorkspace: WorkspaceType;
  ledger: LedgerStateInput;
  verifiedData?: VerifiedLedgerData | null;
  history?: Array<{ role: "user" | "assistant"; content: string }>;
}): Promise<ToolTurnResult> {
  const apiKey = process.env.SARVAM_API_KEY?.trim();
  if (!apiKey) {
    return {
      ok: false,
      configured: false,
      code: "MISSING_API_KEY",
      status: 200,
      message:
        "Sarvam AI is not configured yet. Add SARVAM_API_KEY to .env.local to enable live tool calling.",
    };
  }

  const workspaceLabel: ActiveWorkspaceLabel =
    input.activeWorkspace === "BUSINESS" ? "Shop" : "Personal";

  const systemPrompt = [
    buildUndiyalSystemPrompt({
      language: input.language,
      workspace: workspaceLabel,
      verifiedData: input.verifiedData ?? null,
    }),
    "",
    "6. TOOL CALLING RULES",
    "- Whenever the user wants to record/log/add any expense, income, cash spend, UPI payment, or udhaar/repayment (e.g., 'paid 500 cash for petrol', 'gave 300 udhaar to Ravi', 'சரவணனுக்கு 400 கடன் கொடுத்தேன்'), call `propose_transaction`.",
    "- Whenever the user asks about balances, Safe-to-Save, spending leaks, or udhaar totals, call `query_finances`.",
    "- NEVER claim a transaction has already been saved before the user clicks Approve.",
  ].join("\n");

  const baseMessages: SarvamChatMessage[] = [
    { role: "system", content: systemPrompt },
    ...(input.history ?? []).slice(-6).map((h) => ({
      role: h.role,
      content: h.content,
    })),
    { role: "user", content: input.text },
  ];

  try {
    const firstRes = await fetch(SARVAM_CHAT_ENDPOINT, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "api-subscription-key": apiKey,
      },
      body: JSON.stringify({
        model: SARVAM_DEFAULT_MODEL,
        messages: baseMessages,
        tools: UNDIYAL_TOOLS,
        tool_choice: "auto",
        temperature: 0.25,
        max_tokens: 420,
      }),
      cache: "no-store",
    });

    if (firstRes.status === 403 || firstRes.status === 429 || firstRes.status === 503) {
      const map: Record<number, { code: SarvamErrorCode; msg: string }> = {
        403: {
          code: "FORBIDDEN",
          msg: "Sarvam AI rejected the API key (403 Forbidden).",
        },
        429: {
          code: "RATE_LIMITED",
          msg: "Sarvam AI rate limit reached (429). Please retry in a moment.",
        },
        503: {
          code: "SERVICE_UNAVAILABLE",
          msg: "Sarvam AI is temporarily unavailable (503).",
        },
      };
      const entry = map[firstRes.status];
      return {
        ok: false,
        configured: true,
        code: entry.code,
        status: firstRes.status,
        message: entry.msg,
      };
    }

    const firstData = (await firstRes.json().catch(() => null)) as SarvamRawResponse | null;
    if (!firstRes.ok) {
      return {
        ok: false,
        configured: true,
        code: "API_ERROR",
        status: firstRes.status,
        message:
          firstData?.error?.message ??
          `Sarvam AI request failed with HTTP ${firstRes.status}.`,
      };
    }

    const choice = firstData?.choices?.[0];
    const toolCalls = choice?.message?.tool_calls;

    if (toolCalls && toolCalls.length > 0) {
      const call = toolCalls[0];
      const fnName = call.function?.name;
      let args: Record<string, unknown> = {};
      try {
        args = JSON.parse(call.function?.arguments || "{}") as Record<string, unknown>;
      } catch {
        args = {};
      }

      if (fnName === "propose_transaction") {
        const rawRupees = Number(args.amount_rupees);
        const amountPaise = Number.isFinite(rawRupees) && rawRupees > 0
          ? Math.round(rawRupees * 100)
          : 0;

        if (amountPaise > 0) {
          const validTypes: ProposableTransactionType[] = [
            "INCOME",
            "EXPENSE",
            "UDHAAR_GIVEN",
            "UDHAAR_TAKEN",
            "REPAYMENT",
          ];
          const rawType = String(args.type ?? "EXPENSE").toUpperCase();
          const txType: ProposableTransactionType = validTypes.includes(
            rawType as ProposableTransactionType
          )
            ? (rawType as ProposableTransactionType)
            : "EXPENSE";

          const rawWs = String(args.workspace ?? input.activeWorkspace).toUpperCase();
          const workspace: WorkspaceType =
            rawWs === "BUSINESS" ? "BUSINESS" : "HOME";

          const rawMode = String(args.payment_mode ?? "CASH").toUpperCase();
          const paymentMode: ProposalPaymentMode =
            rawMode === "UPI" || rawMode === "BANK" ? rawMode : "CASH";

          const payeeName = String(args.payee_name ?? "General Payee").trim() || "General Payee";
          const category = String(args.category ?? "other").trim() || "other";
          const note = args.note ? String(args.note).trim() : undefined;

          const proposal = await createPendingProposal({
            workspace,
            type: txType,
            amountPaise,
            payeeName,
            category,
            paymentMode,
            note,
          });

          return {
            ok: true,
            kind: "PROPOSAL",
            model: firstData?.model ?? SARVAM_DEFAULT_MODEL,
            proposal,
            replyText: buildProposalIntroText(input.language, proposal),
          };
        }
      }

      if (fnName === "query_finances") {
        const metric = String(args.metric ?? "SAFE_TO_SAVE").toUpperCase();
        const payeeName = args.payee_name ? String(args.payee_name) : undefined;
        const verifiedResult = executeDeterministicFinanceQuery(
          input.ledger,
          metric,
          payeeName
        );

        const followUpRes = await fetch(SARVAM_CHAT_ENDPOINT, {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            "api-subscription-key": apiKey,
          },
          body: JSON.stringify({
            model: SARVAM_DEFAULT_MODEL,
            messages: [
              ...baseMessages,
              {
                role: "assistant",
                content: null,
                tool_calls: [call],
              },
              {
                role: "tool",
                tool_call_id: call.id,
                content: JSON.stringify(verifiedResult),
              },
            ],
            temperature: 0.3,
            max_tokens: 420,
          }),
          cache: "no-store",
        });

        const followUpJson = (await followUpRes.json().catch(() => null)) as SarvamRawResponse | null;
        const replyText = followUpJson?.choices?.[0]?.message?.content?.trim();

        if (followUpRes.ok && replyText) {
          return {
            ok: true,
            kind: "ANSWER",
            model: followUpJson?.model ?? SARVAM_DEFAULT_MODEL,
            replyText,
            verifiedData: verifiedResult,
          };
        }

        // Graceful verified summary if second pass fails
        return {
          ok: true,
          kind: "ANSWER",
          model: firstData?.model ?? SARVAM_DEFAULT_MODEL,
          replyText: `Here is your verified snapshot from **${input.ledger.workspaceName}**:\n\n- **Safe to Save Today:** **${String(
            verifiedResult.safeToSaveToday ?? formatINR(input.ledger.availableCashPaise)
          )}**`,
          verifiedData: verifiedResult,
        };
      }
    }

    const replyText = choice?.message?.content?.trim();
    if (!replyText) {
      return {
        ok: false,
        configured: true,
        code: "API_ERROR",
        status: 502,
        message: "Sarvam AI returned an empty response.",
      };
    }

    return {
      ok: true,
      kind: "ANSWER",
      model: firstData?.model ?? SARVAM_DEFAULT_MODEL,
      replyText,
    };
  } catch (err) {
    const detail = err instanceof Error ? err.message : "Network error";
    return {
      ok: false,
      configured: true,
      code: "API_ERROR",
      status: 502,
      message: `Unable to reach Sarvam AI: ${detail}`,
    };
  }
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
        temperature: input.temperature ?? 0.35,
        max_tokens: input.maxTokens ?? 420,
      }),
      cache: "no-store",
    });

    if (response.status === 403) {
      return {
        ok: false,
        code: "FORBIDDEN",
        status: 403,
        message:
          "Sarvam AI rejected the API key (403 Forbidden). Verify SARVAM_API_KEY permissions.",
      };
    }

    if (response.status === 429) {
      return {
        ok: false,
        code: "RATE_LIMITED",
        status: 429,
        message:
          "Sarvam AI rate limit reached (429). Please wait a moment and try again.",
      };
    }

    if (response.status === 503) {
      return {
        ok: false,
        code: "SERVICE_UNAVAILABLE",
        status: 503,
        message:
          "Sarvam AI is temporarily unavailable (503). Deterministic math remains fully available.",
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
