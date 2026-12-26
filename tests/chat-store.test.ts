import { describe, expect, it } from "vitest";
import {
  autoTitleFromMessage,
  createEmptySession,
  createInitialDemoSessions,
  formatRelativeTime,
} from "../src/lib/chatStore";

describe("Chat History Maintainer helpers", () => {
  it("seeds 3 realistic demo sessions with non-empty 2-turn message histories", () => {
    const seeded = createInitialDemoSessions();
    expect(seeded).toHaveLength(3);
    expect(seeded.map((s) => s.title)).toEqual([
      "Dec Bank Statement Audit",
      "Suresh Udhaar Follow-up",
      "Monthly Leak Check",
    ]);
    for (const s of seeded) {
      expect(s.messages.length).toBeGreaterThanOrEqual(2);
      expect(s.messages[0].role).toBe("user");
      expect(s.messages[1].role).toBe("assistant");
    }
  });

  it("auto-titles new chats from the first ~35 chars cleanly", () => {
    expect(autoTitleFromMessage("Safe to save?")).toBe("Safe to save?");
    expect(autoTitleFromMessage("   Paid   500  cash  for  petrol   ")).toBe(
      "Paid 500 cash for petrol"
    );
    const longMsg = "Can you check my December Swiggy spending leaks and tell me how much I can save?";
    const titled = autoTitleFromMessage(longMsg);
    expect(titled.length).toBeLessThanOrEqual(36);
    expect(titled.endsWith("…")).toBe(true);
  });

  it("creates empty chat sessions scoped to the requested workspace", () => {
    const s = createEmptySession("BUSINESS");
    expect(s.title).toBe("New Chat");
    expect(s.workspace).toBe("BUSINESS");
    expect(s.messages).toEqual([]);
  });

  it("formats relative timestamps cleanly", () => {
    expect(formatRelativeTime(new Date().toISOString())).toBe("Just now");
    expect(
      formatRelativeTime(new Date(Date.now() - 2 * 3600 * 1000).toISOString())
    ).toBe("2h ago");
    expect(
      formatRelativeTime(new Date(Date.now() - 26 * 3600 * 1000).toISOString())
    ).toBe("Yesterday");
  });
});
