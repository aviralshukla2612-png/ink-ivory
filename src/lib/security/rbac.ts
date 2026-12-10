import { NextRequest } from "next/server";
import { getAdminSession, verifyCsrfOrigin } from "@/lib/auth";

export type AdminRole = "ADMIN" | "FINANCE" | "CONTENT_MANAGER" | "SUPPORT";

/**
 * Normalizes an admin role string strictly (FAIL-CLOSED).
 * Unknown, empty, or malformed role values return null (zero permissions).
 */
export function normalizeAdminRole(role?: string | null): AdminRole | null {
  const upper = String(role || "").trim().toUpperCase();
  if (upper === "ADMIN" || upper === "SUPER_ADMIN") return "ADMIN";
  if (upper === "FINANCE" || upper === "CONTENT_MANAGER" || upper === "SUPPORT") {
    return upper;
  }
  return null;
}

export type AdminPermission =
  | "DASHBOARD_VIEW"
  | "ANALYTICS_VIEW"
  | "TEMPLATES_VIEW"
  | "TEMPLATES_MANAGE"
  | "TEMPLATES_PUBLISH"
  | "CATEGORIES_MANAGE"
  | "CUSTOMERS_VIEW"
  | "CUSTOMERS_MANAGE"
  | "CUSTOMERS_EXPORT"
  | "DRAFTS_VIEW"
  | "PUBLICATIONS_VIEW"
  | "PUBLICATIONS_MANAGE"
  | "FINANCIALS_VIEW"
  | "REFUNDS_MANAGE"
  | "COUPONS_MANAGE"
  | "MEDIA_MANAGE"
  | "SUPPORT_MANAGE"
  | "STAFF_MANAGE"
  | "AUDIT_LOGS_VIEW"
  | "SETTINGS_MANAGE";

/**
 * You Are Mine — Centralized Role-Based Access Control (RBAC) Matrix
 */
export const ROLE_PERMISSIONS: Record<AdminRole, AdminPermission[]> = {
  ADMIN: [
    "DASHBOARD_VIEW",
    "ANALYTICS_VIEW",
    "TEMPLATES_VIEW",
    "TEMPLATES_MANAGE",
    "TEMPLATES_PUBLISH",
    "CATEGORIES_MANAGE",
    "CUSTOMERS_VIEW",
    "CUSTOMERS_MANAGE",
    "CUSTOMERS_EXPORT",
    "DRAFTS_VIEW",
    "PUBLICATIONS_VIEW",
    "PUBLICATIONS_MANAGE",
    "FINANCIALS_VIEW",
    "REFUNDS_MANAGE",
    "COUPONS_MANAGE",
    "MEDIA_MANAGE",
    "SUPPORT_MANAGE",
    "STAFF_MANAGE",
    "AUDIT_LOGS_VIEW",
    "SETTINGS_MANAGE",
  ],
  FINANCE: [
    "DASHBOARD_VIEW",
    "ANALYTICS_VIEW",
    "FINANCIALS_VIEW",
    "REFUNDS_MANAGE",
    "COUPONS_MANAGE",
    "AUDIT_LOGS_VIEW",
  ],
  CONTENT_MANAGER: [
    "DASHBOARD_VIEW",
    "TEMPLATES_VIEW",
    "TEMPLATES_MANAGE",
    "CATEGORIES_MANAGE",
    "MEDIA_MANAGE",
    "AUDIT_LOGS_VIEW",
  ],
  SUPPORT: [
    "DASHBOARD_VIEW",
    "CUSTOMERS_VIEW",
    "DRAFTS_VIEW",
    "PUBLICATIONS_VIEW",
    "SUPPORT_MANAGE",
    "AUDIT_LOGS_VIEW",
  ],
};

/**
 * Checks whether a given role holds a specific permission.
 */
export function hasPermission(role: AdminRole | string | null | undefined, permission: AdminPermission): boolean {
  const normalized = normalizeAdminRole(role);
  if (!normalized) return false;
  const allowed = ROLE_PERMISSIONS[normalized];
  return Boolean(allowed && allowed.includes(permission));
}

export interface AdminActor {
  userId: string;
  role: AdminRole;
  email: string;
}

/**
 * Extracts the authenticated admin actor from the incoming request.
 * Fails closed if the role embedded in the session is unrecognized.
 */
export function getAdminActor(request: NextRequest): AdminActor | null {
  const session = getAdminSession(request);
  if (!session) return null;

  const normalizedRole = normalizeAdminRole(session.role);
  if (!normalizedRole) return null;

  return {
    userId: session.userId || "usr_admin_default",
    role: normalizedRole,
    email: session.email || "admin@youaremine.online",
  };
}

/**
 * Server-side authorization guard enforcing permissions and CSRF defense.
 * Call this at the start of any protected admin API endpoint.
 */
export function requirePermission(
  request: NextRequest,
  permission: AdminPermission
): { authorized: boolean; actor?: AdminActor; error?: string; status: number } {
  const actor = getAdminActor(request);

  if (!actor) {
    return {
      authorized: false,
      error: "Authentication required. Valid administrative session required.",
      status: 401,
    };
  }

  // Enforce CSRF Origin check on state-changing methods
  if (["POST", "PUT", "DELETE", "PATCH"].includes(request.method)) {
    if (!verifyCsrfOrigin(request)) {
      return {
        authorized: false,
        error: "Cross-site request blocked (CSRF validation failed).",
        status: 403,
      };
    }
  }

  if (!hasPermission(actor.role, permission)) {
    return {
      authorized: false,
      actor,
      error: `Access Denied: Role '${actor.role}' lacks permission '${permission}'.`,
      status: 403,
    };
  }

  return {
    authorized: true,
    actor,
    status: 200,
  };
}
