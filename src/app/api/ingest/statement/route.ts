import { NextResponse } from "next/server";
import { parseCsvStatement } from "@/lib/ingest/csv";
import { buildStatementProposal } from "@/lib/ingest/pipeline";
import { parsePdfStatementWithVision } from "@/lib/sarvam/vision";

export const runtime = "nodejs";
export const maxDuration = 30;

function parseOptionalPaise(raw: FormDataEntryValue | null): number | null {
  if (typeof raw !== "string") return null;
  const trimmed = raw.trim();
  if (!trimmed) return null;
  const n = Number(trimmed);
  return Number.isSafeInteger(n) ? n : null;
}

export async function POST(request: Request) {
  try {
    const formData = await request.formData();
    const file = formData.get("file");

    if (!(file instanceof File)) {
      return NextResponse.json(
        { ok: false, error: "Please upload a .csv or unencrypted .pdf statement file." },
        { status: 400 }
      );
    }

    const fileName = file.name || "statement";
    const lowerName = fileName.toLowerCase();
    const isCsv =
      lowerName.endsWith(".csv") ||
      file.type === "text/csv" ||
      file.type === "application/vnd.ms-excel";
    const isPdf = lowerName.endsWith(".pdf") || file.type === "application/pdf";

    if (!isCsv && !isPdf) {
      return NextResponse.json(
        {
          ok: false,
          error: "Unsupported file format. Please upload a .csv or unlocked .pdf file.",
        },
        { status: 400 }
      );
    }

    const overrideOpening = parseOptionalPaise(formData.get("openingBalancePaise"));
    const overrideClosing = parseOptionalPaise(formData.get("closingBalancePaise"));

    if (isCsv) {
      const csvText = await file.text();
      if (!csvText.trim()) {
        return NextResponse.json(
          { ok: false, error: "The uploaded CSV file is empty." },
          { status: 400 }
        );
      }

      const parsed = parseCsvStatement(csvText);
      if (parsed.rows.length === 0) {
        return NextResponse.json(
          {
            ok: false,
            error: "No valid transaction rows found. Ensure Date, Description, and Debit/Credit columns exist.",
          },
          { status: 422 }
        );
      }

      const proposal = await buildStatementProposal({
        fileName,
        fileType: "csv",
        parserSource: "papaparse",
        rawRows: parsed.rows,
        openingBalancePaise: overrideOpening ?? parsed.openingBalancePaise,
        closingBalancePaise: overrideClosing ?? parsed.closingBalancePaise,
        warnings: parsed.warnings,
      });

      return NextResponse.json({ ok: true, proposal }, { status: 200 });
    }

    // PDF path -> Sarvam Document AI (sarvam-vision-v1), strictly unencrypted PDFs only
    const bytes = new Uint8Array(await file.arrayBuffer());
    const visionResult = await parsePdfStatementWithVision({
      fileBytes: bytes,
      fileName,
    });

    if (!visionResult.ok) {
      return NextResponse.json(
        {
          ok: false,
          code: visionResult.code,
          error: visionResult.message,
        },
        { status: visionResult.status }
      );
    }

    const openingBalancePaise =
      overrideOpening ?? visionResult.openingBalancePaise ?? 0;
    const closingBalancePaise =
      overrideClosing ?? visionResult.closingBalancePaise ?? openingBalancePaise;

    const proposal = await buildStatementProposal({
      fileName,
      fileType: "pdf",
      parserSource: "sarvam-vision-v1",
      rawRows: visionResult.rows,
      openingBalancePaise,
      closingBalancePaise,
      warnings: visionResult.warnings,
    });

    return NextResponse.json({ ok: true, proposal }, { status: 200 });
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to process statement.";
    return NextResponse.json({ ok: false, error: message }, { status: 500 });
  }
}
