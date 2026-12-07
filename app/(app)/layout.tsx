import { redirect } from "next/navigation";
import type { ReactNode } from "react";
import { SetupNeeded } from "@/components/setup-needed";
import { Shell } from "@/components/shell";
import { isConfigured } from "@/lib/supabase/env";
import { createClient } from "@/lib/supabase/server";

export const dynamic = "force-dynamic";

export default async function AppLayout({ children }: { children: ReactNode }) {
  if (!isConfigured) return <SetupNeeded />;
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims) redirect("/login");
  const name = claims.user_metadata?.name;
  return <Shell userId={claims.sub} email={claims.email ?? ""} signupName={typeof name === "string" ? name : ""}>{children}</Shell>;
}
