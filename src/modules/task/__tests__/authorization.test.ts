import { describe, it, expect } from "vitest";
import { hasRole, ROLE_HIERARCHY } from "@/lib/types";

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
