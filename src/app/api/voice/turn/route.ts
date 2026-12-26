import { NextResponse } from "next/server";
import { z } from "zod";
import { DEMO_WORKSPACES } from "@/lib/demo-data";
import type { LedgerStateInput } from "@/lib/proposals/store";
import {
  formatINR,
  calculateGoalCompletion,
  calculateSafeToSave,
  calculateSavingsRate,
  detectSpendingLeaks,
  type WorkspaceType,
} from "@/lib/math";
import {
  runSarvamTurnWithTools,
  type SupportedChatLanguage,
  type VerifiedLedgerData,
} from "@/lib/sarvam/llm";
import { transcribeAudioWithSaaras } from "@/lib/sarvam/stt";

export const runtime = "nodejs";
export const maxDuration = 30;

const ledgerSchema = z.object({
  workspace: z.enum(["HOME", "BUSINESS"]),
  workspaceName: z.string(),
  availableCashPaise: z.number().int(),
  pendingUdhaarPaise: z.number().int(),
  committedOutflows14dPaise: z.number().int(),
  avgDailyEssentialPaise: z.number().int().optional(),
  avgDailyRestockPaise: z.number().int().optional(),
  monthlyIncomePaise: z.number().int(),
  monthlyExpensePaise: z.number().int(),
  categorySpend: z.array(
    z.object({
      category: z.string(),
      current30dPaise: z.number().int(),
      prior30dPaise: z.number().int(),
      isEssential: z.boolean().optional(),
    })
  ),
  overdueUdhaar: z
    .object({
      payeeName: z.string(),
      amountPaise: z.number().int(),
      daysOverdue: z.number().int(),
    })
    .nullable()
    .optional(),
});

function normalizeLanguage(raw?: string | null): SupportedChatLanguage {
  const lower = (raw ?? "").toLowerCase();
  if (lower.startsWith("ta")) return "ta";
  if (lower.startsWith("hi")) return "hi";
  return "en";
}

function normalizeWorkspace(raw?: string | null): WorkspaceType {
  return raw === "BUSINESS" || raw === "Shop" ? "BUSINESS" : "HOME";
}

function defaultLedgerFor(workspace: WorkspaceType): LedgerStateInput {
  const snap = DEMO_WORKSPACES[workspace];
  return {
    workspace: snap.type,
    workspaceName: snap.name,
    availableCashPaise: snap.availableCashPaise,
    pendingUdhaarPaise: snap.pendingUdhaarPaise,
    committedOutflows14dPaise: snap.committedOutflows14dPaise,
    avgDailyEssentialPaise: snap.avgDailyEssentialPaise,
    avgDailyRestockPaise: snap.avgDailyRestockPaise,
    monthlyIncomePaise: snap.monthlyIncomePaise,
    monthlyExpensePaise: snap.monthlyExpensePaise,
    categorySpend: snap.categorySpend,
    overdueUdhaar: snap.overdueUdhaar
      ? {
          payeeName: snap.overdueUdhaar.payeeName,
          amountPaise: snap.overdueUdhaar.amountPaise,
          daysOverdue: snap.overdueUdhaar.daysOverdue,
        }
      : null,
  };
}

function buildVerifiedData(ledger: LedgerStateInput): VerifiedLedgerData {
  const demo = DEMO_WORKSPACES[ledger.workspace];
  const safe = calculateSafeToSave({
    workspaceType: ledger.workspace,
    availableCashPaise: ledger.availableCashPaise,
    committedOutflows14dPaise: ledger.committedOutflows14dPaise,
    avgDailyEssentialPaise: ledger.avgDailyEssentialPaise,
    avgDailyRestockPaise: ledger.avgDailyRestockPaise,
  });
  const rate = calculateSavingsRate({
    incomePaise: ledger.monthlyIncomePaise,
    expensePaise: ledger.monthlyExpensePaise,
  });
  const goal = calculateGoalCompletion({
    savedPaise: demo.goal.savedPaise,
    targetPaise: demo.goal.targetPaise,
  });
  const leaks = detectSpendingLeaks(ledger.categorySpend);

  return {
    workspace: ledger.workspace === "BUSINESS" ? "Shop" : "Personal",
    workspaceName: ledger.workspaceName,
    safeToSave: formatINR(safe.safeToSavePaise),
    availableCash: formatINR(safe.availableCashPaise),
    committedOutflows: formatINR(safe.committedOutflowsPaise),
    operatingBuffer: formatINR(safe.operatingBufferPaise),
    shortfall: safe.shortfallPaise > 0 ? formatINR(safe.shortfallPaise) : undefined,
    pendingUdhaar: formatINR(ledger.pendingUdhaarPaise),
    savingsRate: `${rate.savingsRatePercent}%`,
    savingsGoal: {
      title: demo.goal.title,
      saved: formatINR(goal.savedPaise),
      target: formatINR(goal.targetPaise),
      completionPercent: goal.completionPercent,
    },
    topLeaks: leaks.slice(0, 3).map((l) => ({
      category: l.category,
      current30d: formatINR(l.current30dPaise),
      prior30d: formatINR(l.prior30dPaise),
      annualizedSavingsIfHalved: formatINR(l.annualizedSavingsIfHalvedPaise),
      percentIncrease: l.percentIncrease,
    })),
    overdueUdhaar: ledger.overdueUdhaar
      ? {
          payeeName: ledger.overdueUdhaar.payeeName,
          amount: formatINR(ledger.overdueUdhaar.amountPaise),
          daysOverdue: ledger.overdueUdhaar.daysOverdue,
        }
      : null,
  };
}

export async function POST(request: Request) {
  const contentType = request.headers.get("content-type") ?? "";

  let text = "";
  let transcript: string | undefined;
  let languageCode: string | undefined;
  let language: SupportedChatLanguage = "en";
  let activeWorkspace: WorkspaceType = "HOME";
  let ledger: LedgerStateInput | null = null;
  let history: Array<{ role: "user" | "assistant"; content: string }> = [];

  try {
    if (contentType.includes("multipart/form-data")) {
      const form = await request.formData();
      language = normalizeLanguage(String(form.get("lang") ?? "en"));
      activeWorkspace = normalizeWorkspace(String(form.get("activeWorkspace") ?? "HOME"));

      const ledgerJson = form.get("currentLedgerStateJson");
      if (typeof ledgerJson === "string" && ledgerJson.trim()) {
        const parsedLedger = ledgerSchema.safeParse(JSON.parse(ledgerJson));
        if (parsedLedger.success) ledger = parsedLedger.data;
      }

      const audioEntry = form.get("audio");
      const durationRaw = form.get("durationSeconds");
      const durationSeconds =
        typeof durationRaw === "string" ? Number(durationRaw) : null;

      if (audioEntry instanceof Blob) {
        const stt = await transcribeAudioWithSaaras({
          audioBlob: audioEntry,
          lang: language,
          durationSeconds: Number.isFinite(durationSeconds) ? durationSeconds : null,
        });

        if (!stt.ok) {
          return NextResponse.json(
            {
              ok: false,
              configured: stt.code !== "MISSING_API_KEY",
              code: stt.code,
              message: stt.message,
            },
            { status: stt.status }
          );
        }

        transcript = stt.transcript;
        languageCode = stt.languageCode;
        text = stt.transcript;
      } else {
        text = String(form.get("text") ?? "").trim();
      }
    } else {
      const body = (await request.json().catch(() => null)) as {
        text?: string;
        lang?: string;
        activeWorkspace?: string;
        currentLedgerStateJson?: string | LedgerStateInput;
        history?: Array<{ role: "user" | "assistant"; content: string }>;
      } | null;

      if (!body) {
        return NextResponse.json(
          { ok: false, error: "Invalid JSON body." },
          { status: 400 }
        );
      }

      language = normalizeLanguage(body.lang);
      activeWorkspace = normalizeWorkspace(body.activeWorkspace);
      text = (body.text ?? "").trim();
      history = Array.isArray(body.history) ? body.history.slice(-6) : [];

      if (typeof body.currentLedgerStateJson === "string" && body.currentLedgerStateJson.trim()) {
        const parsedLedger = ledgerSchema.safeParse(
          JSON.parse(body.currentLedgerStateJson)
        );
        if (parsedLedger.success) ledger = parsedLedger.data;
      } else if (body.currentLedgerStateJson && typeof body.currentLedgerStateJson === "object") {
        const parsedLedger = ledgerSchema.safeParse(body.currentLedgerStateJson);
        if (parsedLedger.success) ledger = parsedLedger.data;
      }
    }
  } catch {
    return NextResponse.json(
      { ok: false, error: "Malformed request payload." },
      { status: 400 }
    );
  }

  if (!text) {
    return NextResponse.json(
      { ok: false, error: "Please provide audio or text input." },
      { status: 400 }
    );
  }

  const effectiveLedger = ledger ?? defaultLedgerFor(activeWorkspace);
  const verifiedData = buildVerifiedData(effectiveLedger);

  const turn = await runSarvamTurnWithTools({
    text,
    language,
    activeWorkspace,
    ledger: effectiveLedger,
    verifiedData,
    history,
  });

  if (!turn.ok) {
    return NextResponse.json(
      {
        ok: false,
        configured: turn.configured,
        code: turn.code,
        transcript,
        languageCode,
        message: turn.message,
      },
      { status: turn.status }
    );
  }

  if (turn.kind === "PROPOSAL") {
    return NextResponse.json(
      {
        ok: true,
        kind: "PROPOSAL",
        model: turn.model,
        transcript,
        languageCode,
        proposal: turn.proposal,
        replyText: turn.replyText,
      },
      { status: 200 }
    );
  }

  return NextResponse.json(
    {
      ok: true,
      kind: "ANSWER",
      model: turn.model,
      transcript,
      languageCode,
      replyText: turn.replyText,
      verifiedData: turn.verifiedData,
    },
    { status: 200 }
  );
}
