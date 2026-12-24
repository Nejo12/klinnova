import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";

import { EmployerModerationDetail } from "@/components/internal-moderation/employer-moderation-detail";
import { VacancyModerationDetail } from "@/components/internal-moderation/vacancy-moderation-detail";

const employer = {
  employerProfileId: "employer-1",
  employerType: "private",
  displayName: "Example employer",
  companyName: null,
  onboardingCompleted: true,
  verificationState: "verified",
  suspended: false,
  suspendedAt: null,
  suspendedReason: null,
  auditEvents: [],
} as const;

const vacancy = {
  vacancyId: "vacancy-1",
  title: "Example vacancy",
  employerProfileId: employer.employerProfileId,
  publicationState: "published",
  moderated: false,
  moderatedAt: null,
  moderatedReason: null,
  auditEvents: [],
} as const;

describe("moderation action visibility", () => {
  it.each([false, true])(
    "keeps employer and vacancy details readable with canWriteModeration=%s",
    (canWriteModeration) => {
      render(
        <>
          <EmployerModerationDetail
            employer={{ ...employer, auditEvents: [] }}
            canWriteModeration={canWriteModeration}
            vacancies={[]}
            vacancyPage={1}
            vacancyLimit={50}
          />
          <VacancyModerationDetail
            vacancy={{ ...vacancy, auditEvents: [] }}
            canWriteModeration={canWriteModeration}
          />
        </>,
      );

      expect(
        screen.getAllByRole("heading", { name: "Audit history" }),
      ).toHaveLength(2);
      for (const name of [
        "Suspend employer",
        "Revoke verification",
        "Moderate vacancy",
      ]) {
        expect(screen.queryAllByRole("button", { name })).toHaveLength(
          canWriteModeration ? 1 : 0,
        );
      }
    },
  );
});
