import { beforeEach, describe, expect, it } from "vitest";
import {
  applyCommittedTransactionToSnapshot,
  clearLocalProposals,
  computeProposalHash,
  createPendingProposal,
  getProposalById,
  updateProposalStatus,
  verifyProposalHash,
  type LedgerStateInput,
  type ProposalPayload,
} from "../src/lib/proposals/store";
import { formatINR } from "../src/lib/math";

const RAMESH_HOME_STATE: LedgerStateInput = {
  workspace: "HOME",
  workspaceName: "Ramesh Home",
  availableCashPaise: 2200000, // ₹22,000
  pendingUdhaarPaise: 325000, // ₹3,250
  committedOutflows14dPaise: 1270000, // ₹12,700
  avgDailyEssentialPaise: 60000, // ₹600/day -> ₹4,200 buffer
  monthlyIncomePaise: 3500000, // ₹35,000
  monthlyExpensePaise: 2475000, // ₹24,750
  categorySpend: [
    { category: "food_delivery", current30dPaise: 480000, prior30dPaise: 260000 },
  ],
};

describe("Day 3 proposal approval gate & SHA-256 verification", () => {
  beforeEach(() => {
    clearLocalProposals();
  });

  it("generates deterministic SHA-256 proposalHash and detects tampering", () => {
    const payload: ProposalPayload = {
      workspace: "HOME",
      type: "EXPENSE",
      amountPaise: 50000, // ₹500
      payeeName: "HPCL Petrol Bunk",
      category: "fuel_transport",
      paymentMode: "CASH",
      note: "Scooter petrol",
    };

    const hash = computeProposalHash(payload);
    expect(hash).toMatch(/^[a-f0-9]{64}$/);
    expect(verifyProposalHash(payload, hash)).toBe(true);

    // Case/whitespace normalization matches canonically
    expect(
      verifyProposalHash(
        { ...payload, payeeName: "  hpcl   petrol bunk " },
        hash
      )
    ).toBe(true);

    // Any amount, type, workspace, or payee tamper MUST fail verification
    expect(
      verifyProposalHash({ ...payload, amountPaise: 50001 }, hash)
    ).toBe(false);
    expect(
      verifyProposalHash({ ...payload, workspace: "BUSINESS" }, hash)
    ).toBe(false);
    expect(
      verifyProposalHash({ ...payload, payeeName: "Different Payee" }, hash)
    ).toBe(false);
    expect(verifyProposalHash(payload, "deadbeef")).toBe(false);
  });

  it("stages PENDING proposal with zero ledger mutation until approved", async () => {
    const snapshotBefore = structuredClone(RAMESH_HOME_STATE);

    const proposal = await createPendingProposal({
      workspace: "HOME",
      type: "EXPENSE",
      amountPaise: 50000, // ₹500
      payeeName: "HPCL Petrol",
      category: "fuel_transport",
      paymentMode: "CASH",
    });

    expect(proposal.status).toBe("PENDING");
    expect(verifyProposalHash(proposal, proposal.proposalHash)).toBe(true);

    // Base ledger state is completely untouched before approval
    expect(RAMESH_HOME_STATE).toEqual(snapshotBefore);

    const loaded = await getProposalById(proposal.id);
    expect(loaded?.status).toBe("PENDING");

    // Reject leaves zero mutations
    await updateProposalStatus(proposal.id, "REJECTED");
    const rejected = await getProposalById(proposal.id);
    expect(rejected?.status).toBe("REJECTED");
    expect(RAMESH_HOME_STATE).toEqual(snapshotBefore);
  });

  it("updates Safe-to-Save strictly in integer paise after approving EXPENSE", () => {
    // Before: ₹22,000 - ₹12,700 - ₹4,200 = ₹5,100 (510000 paise)
    const after = applyCommittedTransactionToSnapshot(RAMESH_HOME_STATE, {
      workspace: "HOME",
      type: "EXPENSE",
      amountPaise: 50000, // ₹500
      category: "fuel_transport",
    });

    expect(after.availableCashPaise).toBe(2150000); // ₹21,500
    expect(after.safeToSave.safeToSavePaise).toBe(460000); // ₹4,600
    expect(formatINR(after.safeToSave.safeToSavePaise)).toBe("₹4,600");
    expect(after.monthlyExpensePaise).toBe(2525000); // ₹25,250
  });

  it("excludes UDHAAR_GIVEN from availableCash and tracks it in pendingUdhaarPaise", () => {
    const after = applyCommittedTransactionToSnapshot(RAMESH_HOME_STATE, {
      workspace: "HOME",
      type: "UDHAAR_GIVEN",
      amountPaise: 30000, // ₹300
      category: "udhaar",
    });

    expect(after.availableCashPaise).toBe(2170000); // ₹21,700
    expect(after.pendingUdhaarPaise).toBe(355000); // ₹3,250 + ₹300 = ₹3,550
    expect(after.safeToSave.safeToSavePaise).toBe(480000); // ₹4,800

    // Repayment restores cash and lowers pending udhaar
    const afterRepay = applyCommittedTransactionToSnapshot(
      {
        ...RAMESH_HOME_STATE,
        availableCashPaise: after.availableCashPaise,
        pendingUdhaarPaise: after.pendingUdhaarPaise,
      },
      {
        workspace: "HOME",
        type: "REPAYMENT",
        amountPaise: 30000,
        category: "udhaar",
      }
    );

    expect(afterRepay.availableCashPaise).toBe(2200000);
    expect(afterRepay.pendingUdhaarPaise).toBe(325000);
    expect(afterRepay.safeToSave.safeToSavePaise).toBe(510000);
  });
});
