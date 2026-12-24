import Link from "next/link";
import { redirect } from "next/navigation";

import { RegisterForm } from "@/components/auth/register-form";
import styles from "@/components/auth/auth-form.module.scss";
import { LocalizedText } from "@/components/i18n/localized-text";
import { PublicFooter } from "@/components/public-shared/public-footer";
import { createServerSupabaseClient } from "@/lib/supabase/server";

export const metadata = {
  title: "Employer registration · Klinnova",
  description: "Create a Klinnova account to hire as an employer.",
};

const EMPLOYER_NEXT = "/employer/onboarding";
const EMPLOYER_GUIDE_STEPS = [
  "page.employerRegister.guideProfile",
  "page.employerRegister.guideVerification",
  "page.employerRegister.guidePublication",
] as const;

export default async function EmployerRegisterPage() {
  const supabase = await createServerSupabaseClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (user !== null) {
    redirect(EMPLOYER_NEXT);
  }

  return (
    <main className={`${styles.page} ${styles.registrationPage}`}>
      <Link className={styles.brand} href="/">
        Klinnova
      </Link>
      <div className={styles.registrationLayout}>
        <div className={styles.registrationMain}>
          <h1 className={styles.heading}>
            <LocalizedText message="page.employerRegister.heading" />
          </h1>
          <p className={styles.lead}>
            <LocalizedText message="page.employerRegister.lead" />
          </p>
          <RegisterForm nextPath={EMPLOYER_NEXT} />
          <p className={styles.footer}>
            <LocalizedText message="page.register.already" />{" "}
            <Link
              className={styles.link}
              href={`/login?next=${encodeURIComponent(EMPLOYER_NEXT)}`}
            >
              <LocalizedText message="auth.signIn" />
            </Link>
          </p>
        </div>
        <section
          className={styles.guide}
          aria-labelledby="employer-register-guide-heading"
        >
          <h2
            className={styles.guideHeading}
            id="employer-register-guide-heading"
          >
            <LocalizedText message="page.employerRegister.guideHeading" />
          </h2>
          <ol className={styles.guideList}>
            {EMPLOYER_GUIDE_STEPS.map((message) => (
              <li key={message}>
                <LocalizedText message={message} />
              </li>
            ))}
          </ol>
        </section>
      </div>
      <PublicFooter />
    </main>
  );
}
