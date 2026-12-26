import { NextResponse } from "next/server";
import { updateProposalStatus } from "@/lib/proposals/store";

export const runtime = "nodejs";

export async function POST(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const { id } = await context.params;
  await updateProposalStatus(id, "REJECTED");

  return NextResponse.json(
    {
      ok: true,
      proposalId: id,
      status: "REJECTED",
      savedToLedger: false,
    },
    { status: 200 }
  );
}
