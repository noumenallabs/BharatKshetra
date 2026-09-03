export type AdminRole =
  | "researcher"
  | "translator"
  | "editor"
  | "fact_checker"
  | "publisher"
  | "administrator";

export type Permission =
  | "temple:create_draft"
  | "temple:edit_draft"
  | "temple:submit_review"
  | "temple:editorial_review"
  | "temple:fact_check"
  | "temple:publish"
  | "temple:unpublish"
  | "temple:archive"
  | "correction:triage"
  | "correction:accept"
  | "source:create"
  | "source:edit"
  | "media:upload"
  | "media:moderate"
  | "users:manage"
  | "config:manage"
  | "audit:view";

export const ROLE_PERMISSIONS: Record<AdminRole, Permission[]> = {
  researcher: [
    "temple:create_draft",
    "temple:edit_draft",
    "source:create",
    "media:upload",
    "audit:view",
  ],
  translator: [
    "temple:edit_draft",
    "audit:view",
  ],
  editor: [
    "temple:create_draft",
    "temple:edit_draft",
    "temple:submit_review",
    "temple:editorial_review",
    "correction:triage",
    "source:create",
    "source:edit",
    "media:upload",
    "media:moderate",
    "audit:view",
  ],
  fact_checker: [
    "temple:fact_check",
    "source:create",
    "source:edit",
    "audit:view",
  ],
  publisher: [
    "temple:publish",
    "temple:unpublish",
    "temple:archive",
    "correction:accept",
    "source:create",
    "source:edit",
    "media:moderate",
    "audit:view",
  ],
  administrator: [
    "temple:create_draft",
    "temple:edit_draft",
    "temple:submit_review",
    "temple:editorial_review",
    "temple:fact_check",
    "temple:publish",
    "temple:unpublish",
    "temple:archive",
    "correction:triage",
    "correction:accept",
    "source:create",
    "source:edit",
    "media:upload",
    "media:moderate",
    "users:manage",
    "config:manage",
    "audit:view",
  ],
};

export function hasPermission(role: AdminRole, permission: Permission): boolean {
  return ROLE_PERMISSIONS[role]?.includes(permission) ?? false;
}

export function canPublish(role: AdminRole, authorId: string, actorId: string, prominence: "flagship" | "standard"): boolean {
  if (!hasPermission(role, "temple:publish")) return false;
  // Separation of duties for flagship temples: publisher cannot be the same as draft author
  if (prominence === "flagship" && authorId === actorId && role !== "administrator") {
    return false;
  }
  return true;
}
