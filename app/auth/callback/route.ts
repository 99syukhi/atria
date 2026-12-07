import type { EmailOtpType } from "@supabase/supabase-js";
import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";

// Links in "confirm your email" and "reset password" messages land here.
export async function GET(request: NextRequest) {
  const q = request.nextUrl.searchParams;
  const next = q.get("next") === "/reset" ? "/reset" : "/";
  const go = (to: string) => NextResponse.redirect(new URL(to, request.url));

  const supabase = await createClient();
  const code = q.get("code");
  const tokenHash = q.get("token_hash");

  if (tokenHash) {
    const { error } = await supabase.auth.verifyOtp({
      type: (q.get("type") ?? "email") as EmailOtpType,
      token_hash: tokenHash,
    });
    return go(error ? "/login?notice=expired" : next);
  }
  if (code) {
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return go(next);
    // The link was opened in a different browser from the one that asked for it.
    return go(next === "/reset" ? "/login?notice=same-browser" : "/login?notice=confirmed");
  }
  return go("/login?notice=expired");
}
