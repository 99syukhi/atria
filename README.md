# Atria

Your own space for work and school: dashboard, planner, projects, notes, grades, links, focus timer and habits. Everything is saved to your account, so it's the same on every device.

Built with Next.js (App Router, TypeScript), plain CSS and Supabase.

## Run it for the first time

You need [Node.js](https://nodejs.org) 22 or newer.

1. **Make a Supabase project.** Sign up at [supabase.com](https://supabase.com), press **New project** and wait a minute. The Free plan is enough.
2. **Make the tables.** In the project, open **SQL Editor**, open `supabase/schema.sql`, copy everything inside it, paste it in and press **Run**. Then do the same with `2-projects-and-grades.sql`, `3-courses.sql`, `4-studies.sql`, `5-part-credits.sql` and `6-repeat-and-courtyard.sql`, in that order.
3. **Add your keys.** Copy `.env.example` to a new file called `.env.local`. Press **Connect** at the top of your Supabase project and copy the **Project URL** and **Publishable key** into it. Never use the secret key here.
4. **Allow the login links.** In **Authentication > URL Configuration**, set Site URL to `http://localhost:3000` and add `http://localhost:3000/**` under Redirect URLs.
5. **Start it.** In a terminal in this folder:

   ```
   npm install
   npm run dev
   ```

   Open http://localhost:3000 and create your account.

## Put it online

1. Push this folder to a GitHub repository. `.env.local` is left out on purpose.
2. On [vercel.com](https://vercel.com), import the repository and add the same two values from `.env.local` as environment variables.
3. In Supabase **Authentication > URL Configuration**, change Site URL to your new address and add `https://your-address/**` to Redirect URLs.

## Before other people sign up

- **Email.** Supabase's built-in email only reaches members of your Supabase organization, 2 messages an hour. For anyone else, connect an email service under **Authentication > Emails > SMTP Settings**. Until then, only the email address you use for Supabase can confirm an account or reset a password.
- **Links opened on another device.** Once you have your own email service you can edit the email templates. Use `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=email` for confirming, and `{{ .SiteURL }}/auth/callback?token_hash={{ .TokenHash }}&type=recovery&next=/reset` for resetting. Then those links work on any device.
- **Pausing.** Free projects pause after about a week without use. Your data stays; reopen the project from the Supabase dashboard.
- **Private writing.** People can only open their own notes, projects and grades in Atria, but whoever manages the Supabase project can read the database. Say so in your privacy policy.
- **Legal.** A public product that stores personal data needs a privacy policy.

## Where things are

| What | Where |
| --- | --- |
| Colours for dawn, day, dusk and night | top of `app/globals.css` |
| Pages | `app/(app)/` |
| Log in, sign up, reset | `app/login`, `app/reset`, `app/auth/callback` |
| Arches, plants and logo | `components/courtyard.tsx` |
| What you can earn for your courtyard, and the drawings | `lib/treasures.ts`, `components/treasures.tsx` |
| Saving and syncing | `lib/store.tsx` |
| Note editor | `components/rich-editor.tsx` |
| Fonts and colours in notes | `lib/looks.ts`, `app/rich.css` |
| Grades: the rules for passing | `lib/grades.ts` |
| Grades: the screens | `app/(app)/grades`, `components/grades.tsx`, `components/grade-stats.tsx` |
| Focus timer | `lib/timer.tsx` |
| Database and privacy rules | `supabase/` |

Changes from another device appear when you open Atria or come back to its tab.
