import Link from "next/link";

import {
  CandidateNav,
  type CandidateNavDestination,
} from "@/components/candidate-nav/candidate-nav";
import { CandidateNotificationUtility } from "@/components/candidate-notifications/candidate-notification-utility";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-switcher";

import styles from "./candidate-nav.module.scss";

type CandidateAppHeaderProps = {
  current?: CandidateNavDestination;
  unreadNotificationsCount?: number;
  showEmployerNav: boolean;
  /** Hide the Notifications utility until candidate onboarding is complete. */
  showNotifications?: boolean;
  /** The candidate matches page uses a plain "/" brand link in its failure state, before a session is confirmed. */
  brandHref?: string;
  displayName?: string | null;
};

/**
 * The single header used across every authenticated candidate page
 * (M5.1 Unit B / D-M5-20). Consolidates what were previously five
 * inconsistent per-page header implementations into one coherent pattern.
 */
export function CandidateAppHeader({
  current,
  unreadNotificationsCount,
  showEmployerNav,
  showNotifications = true,
  brandHref = "/candidate",
  displayName = null,
}: CandidateAppHeaderProps) {
  return (
    <div className={styles.header}>
      <Link className={styles.brand} href={brandHref}>
        Klinnova
      </Link>
      <div className={styles.headerActions}>
        <CandidateNav current={current} />
        {brandHref !== "/" && showNotifications ? (
          <CandidateNotificationUtility
            unreadCount={unreadNotificationsCount}
          />
        ) : null}
        <WorkspaceSwitcher
          current="candidate"
          hasCandidate
          hasEmployer={showEmployerNav}
          displayName={displayName}
        />
      </div>
    </div>
  );
}
