import { redirect } from "next/navigation";

import {
  cancelCandidateAccountDeletionAction,
  confirmCandidateAccountDeletionAction,
} from "@/app/candidate/account/delete/actions";
import { DeleteAccountPanel } from "@/components/account-deletion/delete-account-panel";
import { CandidateAppHeader } from "@/components/candidate-nav/candidate-app-header";
import { loadAccountCapabilities } from "@/lib/employer/load-capabilities";
import { loadCandidateCompletionStatus } from "@/lib/onboarding/candidate-completion-status";
import { createServerSupabaseClient } from "@/lib/supabase/server";

import styles from "../../page.module.scss";

export const dynamic = "force-dynamic";

export const metadata = {
  title: "Delete account · Klinnova",
};

export default async function CandidateDeleteAccountPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (user === null) {
    redirect("/login?next=/candidate/account/delete");
  }

  const [capabilities, completion] = await Promise.all([
    loadAccountCapabilities(supabase),
    loadCandidateCompletionStatus(supabase),
  ]);
  const dualCapability =
    capabilities?.hasCandidateProfile === true &&
    capabilities.hasEmployerProfile === true;
  const showEmployerNav = capabilities?.hasEmployerProfile === true;

  return (
    <>
      <div className={styles.standaloneHeader}>
        <CandidateAppHeader
          current="account"
          showEmployerNav={showEmployerNav}
          showNotifications={completion.status === "complete"}
        />
      </div>
      <DeleteAccountPanel
        dualCapability={dualCapability}
        confirmAction={confirmCandidateAccountDeletionAction}
        cancelAction={cancelCandidateAccountDeletionAction}
      />
    </>
  );
}
