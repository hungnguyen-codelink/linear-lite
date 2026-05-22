export type RequestContext = {
  userId: string;
  workspaceId?: string;
  role?: string;
};

export type Role = "owner" | "admin" | "member" | "viewer";

export const ROLE_HIERARCHY: Record<Role, number> = {
  owner: 4,
  admin: 3,
  member: 2,
  viewer: 1,
};

export function hasRole(userRole: string, required: Role): boolean {
  return (ROLE_HIERARCHY[userRole as Role] ?? 0) >= ROLE_HIERARCHY[required];
}

export type Status = "todo" | "in_progress" | "in_review" | "done" | "blocked";

export const VALID_TRANSITIONS: Record<Status, Status[]> = {
  todo:        ["in_progress", "blocked"],
  in_progress: ["in_review",   "blocked"],
  in_review:   ["done",        "blocked"],
  done:        ["in_progress"],
  blocked:     ["todo", "in_progress", "in_review"],
};

export function isValidTransition(from: Status, to: Status): boolean {
  return VALID_TRANSITIONS[from]?.includes(to) ?? false;
}

export function canBlockOrUnblock(
  actorId: string,
  actorRole: string | undefined,
  assigneeId: string | null | undefined,
): boolean {
  return assigneeId === actorId || hasRole(actorRole ?? "", "admin");
}