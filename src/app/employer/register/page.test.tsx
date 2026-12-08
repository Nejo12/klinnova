import { render, screen, within } from "@testing-library/react";
import { afterEach, describe, expect, it, vi } from "vitest";

import EmployerRegisterPage from "@/app/employer/register/page";
import { LocaleProvider } from "@/components/i18n/locale-provider";

const { getUser, redirect } = vi.hoisted(() => ({
  getUser: vi.fn(),
  redirect: vi.fn((to: string) => {
    throw new Error(`redirect:${to}`);
  }),
}));

vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/supabase/server", () => ({
  createServerSupabaseClient: async () => ({ auth: { getUser } }),
}));
vi.mock("@/app/auth/actions", () => ({ registerAction: vi.fn() }));
vi.mock("@/components/public-shared/public-footer", () => ({
  PublicFooter: () => null,
}));

afterEach(() => {
  delete document.documentElement.dataset.locale;
  vi.clearAllMocks();
});

describe("EmployerRegisterPage", () => {
  it.each([
    {
      locale: "en",
      heading: "What happens next",
      profile:
        /confirming your email.*individual or household.*organisation profile.*complete your employer details/i,
      verification:
        /request verification.*manually.*requirements for your employer type/i,
      publication:
        /permission.*private draft.*verified.*publication requirements/i,
      signIn: "Sign in",
      submit: "Create account",
    },
    {
      locale: "de",
      heading: "So geht es weiter",
      profile:
        /bestätige deine e-mail-adresse.*einzelperson oder für einen haushalt.*organisationsprofil.*ergänze danach deine arbeitgeberangaben/i,
      verification:
        /beantrage die verifizierung.*manuell.*anforderungen für deinen profiltyp/i,
      publication:
        /anlegen darfst.*privaten entwurf.*verifiziert.*veröffentlichungsvoraussetzungen/i,
      signIn: "Anmelden",
      submit: "Konto erstellen",
    },
  ])(
    "shows localized guidance and keeps the signup and sign-in destinations in $locale",
    async ({
      locale,
      heading,
      profile,
      verification,
      publication,
      signIn,
      submit,
    }) => {
      document.documentElement.dataset.locale = locale;
      getUser.mockResolvedValue({ data: { user: null } });
      const { container } = render(
        <LocaleProvider>{await EmployerRegisterPage()}</LocaleProvider>,
      );

      const guide = within(screen.getByRole("region", { name: heading }));
      expect(
        guide.getByRole("heading", { name: heading, level: 2 }),
      ).toBeVisible();
      expect(guide.getAllByRole("listitem")).toHaveLength(3);
      expect(guide.getByText(profile)).toBeVisible();
      expect(guide.getByText(verification)).toBeVisible();
      expect(guide.getByText(publication)).toBeVisible();
      expect(screen.getByRole("link", { name: signIn })).toHaveAttribute(
        "href",
        "/login?next=%2Femployer%2Fonboarding",
      );
      expect(screen.getByRole("button", { name: submit })).toBeVisible();
      expect(container.querySelector('form input[name="next"]')).toHaveValue(
        "/employer/onboarding",
      );
    },
  );

  it("redirects signed-in users to employer onboarding", async () => {
    getUser.mockResolvedValue({ data: { user: { id: "employer" } } });

    await expect(EmployerRegisterPage()).rejects.toThrow(
      "redirect:/employer/onboarding",
    );
  });
});
