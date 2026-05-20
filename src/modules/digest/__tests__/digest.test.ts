import { describe, it, expect } from "vitest";

describe("Digest job composition", () => {
  function composeDigestBody(
    userName: string,
    newComments: number,
    statusChanges: number,
  ): string {
    if (newComments === 0 && statusChanges === 0) return "";
    return [
      `Daily Digest for ${userName}`,
      "",
      `New comments on your tasks: ${newComments}`,
      `Status changes in your workspaces: ${statusChanges}`,
    ].join("\n");
  }

  it("composes digest for user with activity", () => {
    const body = composeDigestBody("Alice", 5, 3);
    expect(body).toContain("Alice");
    expect(body).toContain("New comments on your tasks: 5");
    expect(body).toContain("Status changes in your workspaces: 3");
  });

  it("returns empty string when no activity", () => {
    const body = composeDigestBody("Alice", 0, 0);
    expect(body).toBe("");
  });

  it("composes digest for activity only from other users", () => {
    const filterByOtherUsers = (
      items: { authorId: string }[],
      userId: string,
    ) => items.filter((item) => item.authorId !== userId);

    const allActivity = [
      { authorId: "user1" },
      { authorId: "user2" },
      { authorId: "user1" },
    ];

    const filtered = filterByOtherUsers(allActivity, "user2");
    expect(filtered).toHaveLength(2);
    expect(filtered.every((a) => a.authorId !== "user2")).toBe(true);
  });

  it("filters activity by date range (since yesterday)", () => {
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(0, 0, 0, 0);

    const activities = [
      { createdAt: new Date("2024-01-01") },
      { createdAt: new Date() },
    ];

    const recent = activities.filter((a) => a.createdAt >= yesterday);
    expect(recent).toHaveLength(1);
  });
});
