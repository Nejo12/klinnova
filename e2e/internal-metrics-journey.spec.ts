import { expect, test } from "@playwright/test";

import { registerAndConfirm } from "./helpers/auth";
import { withLocalPostgres } from "./helpers/local-application-proof";
import {
  getLocalUserIdByEmail,
  provisionLocalVerificationOperator,
} from "./helpers/local-operator-proof";

const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL ?? "";
const runAuthJourney = process.env.E2E_AUTH_JOURNEY === "1";

test.describe("M5 Founder metrics authorization", () => {
  test("unauthenticated requests redirect with a safe next path", async ({
    page,
  }) => {
    await page.goto("/internal/metrics");

    await expect(page).toHaveURL(/\/login\?next=%2Finternal%2Fmetrics$/, {
      timeout: 15_000,
    });
  });

  test.skip(
    !runAuthJourney,
    "Set E2E_AUTH_JOURNEY=1 with local Supabase URL/key to run this journey",
  );

  test("an authenticated non-operator cannot read metrics", async ({
    page,
  }) => {
    expect(supabaseUrl).toMatch(/127\.0\.0\.1|localhost/);
    const stamp = Date.now();

    await registerAndConfirm(page, {
      email: `metrics.plain.${stamp}@example.test`,
      password: `TestPass-${stamp}!`,
      displayName: `Metrics Plain ${stamp}`,
    });

    await page.goto("/internal/metrics");

    await expect(
      page.getByRole("heading", { name: /Not available/i }),
    ).toBeVisible();
    await expect(
      page.getByRole("heading", { name: /M5 — Berlin private beta/i }),
    ).toHaveCount(0);
  });

  test("an active operator sees aggregate-only, read-only metrics", async ({
    page,
  }) => {
    expect(supabaseUrl).toMatch(/127\.0\.0\.1|localhost/);
    const stamp = Date.now();
    const email = `metrics.operator.${stamp}@example.test`;

    await registerAndConfirm(page, {
      email,
      password: `TestPass-${stamp}!`,
      displayName: `Metrics Operator ${stamp}`,
    });

    const operatorId = await getLocalUserIdByEmail(email);
    await provisionLocalVerificationOperator(operatorId);

    await page.goto("/internal/metrics");

    await expect(
      page.getByRole("heading", { name: "M5 — Berlin private beta" }),
    ).toBeVisible();
    await expect(
      page.getByText("Participating employers", { exact: true }),
    ).toBeVisible();
    await expect(page.getByText("Verified vacancies")).toBeVisible();
    await expect(page.getByText("Confirmed hires")).toBeVisible();
    await expect(page.locator("form")).toHaveCount(0);
    await expect(page.getByRole("button")).toHaveCount(0);
    await expect(page.locator("input, textarea, select")).toHaveCount(0);
  });

  test("explicit roles scope navigation and override an active legacy grant", async ({
    page,
  }) => {
    expect(supabaseUrl).toMatch(/127\.0\.0\.1|localhost/);
    const stamp = Date.now();
    const email = `internal.scoped.${stamp}@example.test`;
    await registerAndConfirm(page, {
      email,
      password: `TestPass-${stamp}!`,
      displayName: `Scoped Operator ${stamp}`,
    });

    const userId = await getLocalUserIdByEmail(email);
    await provisionLocalVerificationOperator(userId);
    await withLocalPostgres((client) =>
      client.query(
        `insert into public.employer_profiles (
           id, employer_type, display_name, berlin_locality, lawful_hiring_declared,
           lawful_hiring_declared_at, onboarding_completed_at, verification_state,
           verification_requested_at, verification_reviewed_at, verification_reviewed_by,
           verification_attested_at, verification_attestation_version
         ) values ($1, 'private', $2, 'Mitte', true, now(), now(), 'verified',
           now(), now(), $1, now(), 'v1')`,
        [userId, `Scoped Employer ${stamp}`],
      ),
    );

    async function setGrant(
      role: "verifier" | "analyst" | "support",
      active = true,
    ) {
      await withLocalPostgres((client) =>
        client.query(
          `insert into public.admin_roles (user_id, role, active) values ($1, $2, $3)
           on conflict (user_id) do update set role = excluded.role, active = excluded.active`,
          [userId, role, active],
        ),
      );
    }

    const nav = page.getByRole("navigation", { name: "Internal" });
    const unavailable = page.getByRole("heading", { name: "Not available" });

    await setGrant("support");
    await page.goto(`/internal/employers/${userId}`);
    await expect(nav.getByRole("link")).toHaveText(["Employers"]);
    await expect(
      page.getByRole("heading", { name: "Audit history" }),
    ).toBeVisible();
    await expect(
      page.getByRole("button", { name: /suspend|revoke/i }),
    ).toHaveCount(0);
    await page.goto("/internal/verification");
    await expect(unavailable).toBeVisible();
    await expect(page.getByRole("link", { name: "Back to queue" })).toHaveCount(
      0,
    );

    await setGrant("verifier");
    await page.goto("/internal/verification");
    await expect(nav.getByRole("link")).toHaveText(["Verification"]);
    await expect(unavailable).toHaveCount(0);
    await page.goto(`/internal/employers/${userId}`);
    await expect(unavailable).toBeVisible();
    await expect(
      page.getByRole("link", { name: "Back to employers" }),
    ).toHaveCount(0);

    await setGrant("analyst");
    await page.goto("/internal/metrics");
    await expect(nav.getByRole("link")).toHaveText(["M5 metrics"]);
    await expect(page.getByText("Confirmed hires")).toBeVisible();

    await setGrant("analyst", false);
    await page.reload();
    await expect(unavailable).toBeVisible();
    await expect(nav).toHaveCount(0);
    await expect(page.getByRole("link", { name: "Back to queue" })).toHaveCount(
      0,
    );
  });
});
