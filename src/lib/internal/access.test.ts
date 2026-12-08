import { describe, expect, it, vi } from "vitest";

import {
  loadInternalAccess,
  requireInternalPermission,
  type InternalPermission,
} from "@/lib/internal/access";

function makeClient(
  permissions: unknown,
  options: { authenticated?: boolean; error?: unknown } = {},
) {
  return {
    auth: {
      getUser: vi.fn().mockResolvedValue({
        data: {
          user: options.authenticated === false ? null : { id: "operator" },
        },
        error: null,
      }),
    },
    rpc: vi.fn().mockResolvedValue({
      data: permissions,
      error: options.error ?? null,
    }),
  };
}

describe("internal permission gate", () => {
  it("denies missing authentication without consulting the database", async () => {
    const client = makeClient(["review_verification"], {
      authenticated: false,
    });

    await expect(loadInternalAccess(client as never)).resolves.toEqual({
      ok: false,
      reason: "unauthenticated",
    });
    expect(client.rpc).not.toHaveBeenCalled();
  });

  it("denies empty permissions, including inactive or deleted accounts", async () => {
    const client = makeClient([]);

    await expect(loadInternalAccess(client as never)).resolves.toEqual({
      ok: false,
      reason: "not_operator",
    });
    expect(client.rpc).toHaveBeenCalledExactlyOnceWith(
      "get_current_admin_permissions",
    );
  });

  it.each([
    ["review_verification", true],
    ["read_moderation", true],
    ["write_moderation", false],
    ["read_metrics", false],
  ] satisfies [InternalPermission, boolean][])(
    "requires the exact requested permission (%s)",
    async (permission, allowed) => {
      const client = makeClient(["review_verification", "read_moderation"]);

      const result = await requireInternalPermission(
        client as never,
        permission,
      );

      expect(result.ok).toBe(allowed);
      if (!result.ok) expect(result.reason).toBe("not_operator");
    },
  );

  it.each([
    { permissions: null },
    { permissions: true },
    { permissions: ["read_moderation", "unknown_permission"] },
  ])(
    "fails closed for malformed permissions ($permissions)",
    async ({ permissions }) => {
      const client = makeClient(permissions);

      await expect(loadInternalAccess(client as never)).resolves.toEqual({
        ok: false,
        reason: "failed",
      });
    },
  );

  it("fails closed when the permissions RPC errors", async () => {
    const client = makeClient(["read_metrics"], {
      error: { message: "reset" },
    });

    await expect(loadInternalAccess(client as never)).resolves.toEqual({
      ok: false,
      reason: "failed",
    });
  });
});
