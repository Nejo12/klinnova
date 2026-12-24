import { CandidateAppHeader } from "@/components/candidate-nav/candidate-app-header";

type CandidateApplicationsPageHeaderProps = {
  showEmployerNav: boolean;
  showNotifications?: boolean;
  displayName?: string | null;
};

/**
 * Shared header for `/candidate/applications` and
 * `/candidate/applications/[applicationId]` — both routes in the
 * Applications family, so the nav link is always marked current on either.
 */
export function CandidateApplicationsPageHeader({
  showEmployerNav,
  showNotifications = true,
  displayName = null,
}: CandidateApplicationsPageHeaderProps) {
  return (
    <CandidateAppHeader
      current="applications"
      showEmployerNav={showEmployerNav}
      showNotifications={showNotifications}
      displayName={displayName}
    />
  );
}
