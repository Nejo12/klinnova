"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

import styles from "@/components/internal-verification/internal-verification.module.scss";
import type { InternalPermission } from "@/lib/internal/access";

const destinations = [
  {
    href: "/internal/verification",
    label: "Verification",
    permission: "review_verification",
  },
  {
    href: "/internal/employers",
    label: "Employers",
    permission: "read_moderation",
  },
  {
    href: "/internal/metrics",
    label: "M5 metrics",
    permission: "read_metrics",
  },
] as const satisfies readonly {
  href: string;
  label: string;
  permission: InternalPermission;
}[];

export function InternalNav({
  permissions,
}: {
  permissions: readonly InternalPermission[];
}) {
  const pathname = usePathname();

  return (
    <nav className={styles.nav} aria-label="Internal">
      {destinations
        .filter(({ permission }) => permissions.includes(permission))
        .map(({ href, label }) => {
          const current = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <Link
              key={href}
              className={
                current
                  ? `${styles.navLink} ${styles.navLinkActive}`
                  : styles.navLink
              }
              href={href}
              aria-current={current ? "page" : undefined}
            >
              {label}
            </Link>
          );
        })}
    </nav>
  );
}
