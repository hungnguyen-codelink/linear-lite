import { describe, it, expect } from "vitest";
import { hasRole, ROLE_HIERARCHY, canBlockOrUnblock } from "@/lib/types";

describe("Role hierarchy", () => {
  it("owner has highest privileges", () => {
    expect(hasRole("owner", "owner")).toBe(true);
    expect(hasRole("owner", "admin")).toBe(true);
    expect(hasRole("owner", "member")).toBe(true);
    expect(hasRole("owner", "viewer")).toBe(true);
  });

  it("admin can manage members but not delete workspace", () => {
    expect(hasRole("admin", "admin")).toBe(true);
    expect(hasRole("admin", "member")).toBe(true);
    expect(hasRole("admin", "viewer")).toBe(true);
    expect(hasRole("admin", "owner")).toBe(false);
  });

  it("member can CRUD tasks and projects", () => {
    expect(hasRole("member", "member")).toBe(true);
    expect(hasRole("member", "viewer")).toBe(true);
    expect(hasRole("member", "admin")).toBe(false);
    expect(hasRole("member", "owner")).toBe(false);
  });

  it("viewer is read-only", () => {
    expect(hasRole("viewer", "viewer")).toBe(true);
    expect(hasRole("viewer", "member")).toBe(false);
    expect(hasRole("viewer", "admin")).toBe(false);
    expect(hasRole("viewer", "owner")).toBe(false);
  });

  it("hierarchy values are monotonic", () => {
    const levels = [
      ROLE_HIERARCHY.viewer,
      ROLE_HIERARCHY.member,
      ROLE_HIERARCHY.admin,
      ROLE_HIERARCHY.owner,
    ];
    for (let i = 1; i < levels.length; i++) {
      expect(levels[i]).toBeGreaterThan(levels[i - 1]);
    }
  });

  it("unknown roles are treated as no access", () => {
    expect(hasRole("unknown", "viewer")).toBe(false);
    expect(hasRole("unknown", "member")).toBe(false);
  });
});

describe("canBlockOrUnblock", () => {
  it("allows the assignee regardless of role", () => {
    expect(canBlockOrUnblock("user-1", "member", "user-1")).toBe(true);
  });

  it("allows admin even when not the assignee", () => {
    expect(canBlockOrUnblock("admin-1", "admin", "other-user")).toBe(true);
  });

  it("allows owner even when not the assignee", () => {
    expect(canBlockOrUnblock("owner-1", "owner", null)).toBe(true);
  });

  it("denies a member who is not the assignee", () => {
    expect(canBlockOrUnblock("user-2", "member", "user-1")).toBe(false);
  });

  it("denies when task has no assignee and actor is a member", () => {
    expect(canBlockOrUnblock("user-1", "member", null)).toBe(false);
  });

  it("denies when actor role is undefined", () => {
    expect(canBlockOrUnblock("user-1", undefined, "other-user")).toBe(false);
  });
});
