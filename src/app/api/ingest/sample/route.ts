import fs from "node:fs/promises";
import path from "node:path";
import { NextResponse } from "next/server";

export const runtime = "nodejs";

export async function GET() {
  try {
    const fixturePath = path.join(
      process.cwd(),
      "tests",
      "fixtures",
      "ramesh_dec2026_sample.csv"
    );
    const csvText = await fs.readFile(fixturePath, "utf8");

    return new NextResponse(csvText, {
      status: 200,
      headers: {
        "Content-Type": "text/csv; charset=utf-8",
        "Content-Disposition": 'inline; filename="ramesh_dec2026_sample.csv"',
        "Cache-Control": "no-store",
      },
    });
  } catch {
    return NextResponse.json(
      { ok: false, error: "Sample fixture file not found." },
      { status: 404 }
    );
  }
}
