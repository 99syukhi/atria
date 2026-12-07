import type { Metadata } from "next";
import { SetupNeeded } from "@/components/setup-needed";
import { isConfigured } from "@/lib/supabase/env";
import { LoginForm } from "./login-form";

export const metadata: Metadata = { title: "Log in" };

export default async function LoginPage({ searchParams }: { searchParams: Promise<{ notice?: string }> }) {
  if (!isConfigured) return <SetupNeeded />;
  return <LoginForm notice={(await searchParams).notice} />;
}
