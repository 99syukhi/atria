import { Logo } from "./courtyard";

export const SetupNeeded = () => (
  <main className="splash">
    <Logo />
    <h1>One step left: connect Supabase</h1>
    <p>Copy <code>.env.example</code> to <code>.env.local</code>, paste in your project URL and publishable key, then restart <code>npm run dev</code>. The README has every step.</p>
  </main>
);
