import { describe, it, expect } from "vitest";
import { isValidTransition, Status } from "@/lib/types";

describe("Task status state machine", () => {
  const validTransitions: [Status, Status][] = [
    ["todo", "in_progress"],
    ["in_progress", "in_review"],
    ["in_review", "done"],
    ["done", "in_progress"],
  ];

  const allStatuses: Status[] = ["todo", "in_progress", "in_review", "done", "blocked"];

  it("allows all valid forward transitions", () => {
    for (const [from, to] of validTransitions) {
      expect(isValidTransition(from, to)).toBe(true);
    }
  });

  it("rejects invalid backward transitions", () => {
    const invalidBackward: [Status, Status][] = [
      ["in_progress", "todo"],
      ["in_review", "todo"],
      ["in_review", "in_progress"],
      ["done", "todo"],
      ["done", "in_review"],
    ];

    for (const [from, to] of invalidBackward) {
      expect(isValidTransition(from, to)).toBe(false);
    }
  });

  it("rejects same-status transitions", () => {
    for (const status of allStatuses) {
      expect(isValidTransition(status, status)).toBe(false);
    }
  });

  it("rejects transitions from invalid statuses", () => {
    expect(isValidTransition("invalid" as Status, "todo")).toBe(false);
    expect(isValidTransition("todo", "invalid" as Status)).toBe(false);
  });

  it("done → in_progress is the only backward transition allowed", () => {
    expect(isValidTransition("done", "in_progress")).toBe(true);

    expect(isValidTransition("done", "todo")).toBe(false);
    expect(isValidTransition("done", "in_review")).toBe(false);
  });

  describe("blocked status", () => {
    it("allows non-done statuses to transition to blocked", () => {
      expect(isValidTransition("todo", "blocked")).toBe(true);
      expect(isValidTransition("in_progress", "blocked")).toBe(true);
      expect(isValidTransition("in_review", "blocked")).toBe(true);
    });

    it("forbids done from transitioning to blocked", () => {
      expect(isValidTransition("done", "blocked")).toBe(false);
    });

    it("allows blocked to transition to any non-done status", () => {
      expect(isValidTransition("blocked", "todo")).toBe(true);
      expect(isValidTransition("blocked", "in_progress")).toBe(true);
      expect(isValidTransition("blocked", "in_review")).toBe(true);
    });

    it("forbids blocked from transitioning to done", () => {
      expect(isValidTransition("blocked", "done")).toBe(false);
    });

    it("rejects blocked → blocked same-status transition", () => {
      expect(isValidTransition("blocked", "blocked")).toBe(false);
    });
  });
});
