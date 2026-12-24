import type { ReactNode } from "react";

import { InternalNav } from "@/components/internal-shared/internal-nav";
import { loadInternalAccess } from "@/lib/internal/access";
import { createServerSupabaseClient } from "@/lib/supabase/server";

type InternalLayoutProps = {
  children: ReactNode;
};

export default async function InternalLayout({
  children,
}: InternalLayoutProps) {
  const supabase = await createServerSupabaseClient();
  const access = await loadInternalAccess(supabase);

  return (
    <>
      {access.ok ? <InternalNav permissions={access.permissions} /> : null}
      {children}
    </>
  );
}
