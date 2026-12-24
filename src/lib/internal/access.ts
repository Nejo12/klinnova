import "server-only";

import type { SupabaseClient } from "@supabase/supabase-js";
import { z } from "zod";

import type { Database } from "@/types/database";

const permissionsSchema = z.array(
  z.enum([
    "review_verification",
    "read_moderation",
    "write_moderation",
    "read_metrics",
  ]),
);

export type InternalPermission = z.infer<typeof permissionsSchema>[number];

type InternalAccess =
  | {
      ok: true;
      supabase: SupabaseClient<Database>;
      permissions: readonly InternalPermission[];
    }
  | { ok: false; reason: "unauthenticated" | "not_operator" | "failed" };

export async function loadInternalAccess(
  supabase: SupabaseClient<Database>,
): Promise<InternalAccess> {
  const {
    data: { user },
    error: authError,
  } = await supabase.auth.getUser();

  if (authError !== null || user === null) {
    return { ok: false, reason: "unauthenticated" };
  }

  const { data, error } = await supabase.rpc("get_current_admin_permissions");
  const permissions = permissionsSchema.safeParse(data);

  if (error !== null || !permissions.success) {
    return { ok: false, reason: "failed" };
  }
  if (permissions.data.length === 0) {
    return { ok: false, reason: "not_operator" };
  }

  return { ok: true, supabase, permissions: permissions.data };
}

export async function requireInternalPermission(
  supabase: SupabaseClient<Database>,
  permission: InternalPermission,
): Promise<InternalAccess> {
  const access = await loadInternalAccess(supabase);
  if (!access.ok) return access;
  return access.permissions.includes(permission)
    ? access
    : { ok: false, reason: "not_operator" };
}
