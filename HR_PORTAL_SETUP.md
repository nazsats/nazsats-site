# NAZSATS intern and HR portal

Use `/interns` for interns and `/admin/interns` for the owner. The dashboard is reachable from the **Interns** tab in the existing admin after signing in at `/admin/login`.

## Before deploying from GitHub to Vercel

1. Run [the HR portal migration](supabase/intern-portal.sql) in the SQL Editor for the Supabase project used by this website. Test it in a separate project first if you maintain staging.
2. In the Vercel project, set **`SITE_ADMIN_EMAILS`** to the verified email you already use to sign into the site admin. Separate multiple owner addresses with commas. An existing Auth user can also be granted access by setting trusted Supabase `app_metadata.role` to `site_admin`. This setting controls access to the entire existing site admin and owner-only APIs.
3. Set **`INTERN_PORTAL_ORIGIN`** to the Vercel or custom site origin, such as `https://nazsats.com`. Add that origin followed by `/interns/auth/callback` to Supabase **Authentication → URL Configuration → Redirect URLs**. Use the same origin the intern visits so the PKCE cookie is available when they return.
4. Enable the email provider in Supabase Auth. Use the Magic Link template with the confirmation URL and configure SMTP for real intern addresses. Ensure new email users can register so a rostered intern can sign in for the first time. The roster and row policies still gate HR access.
5. Deploy the website from GitHub through the existing Vercel project. Sign in as owner, open **Manage roster → Import the private roster**, choose the local JSON prepared from the joining letters, and test one intern account before sharing the link. Matching addresses are skipped during an import.

For local testing use `npm run dev`, set the owner variable in `.env.local`, and allow `http://localhost:3000/interns/auth/callback` in the development Supabase project. The portal uses the existing Supabase environment variables. The service-role key must stay on the server.

## Daily use

- Import and review the roster, including any schedule exceptions. Each intern can request a sign-in link at the email address on the roster. They must open it in the browser where they requested it.
- Check-in and check-out are separate from account sign-in and sign-out. Attendance uses the server clock and Asia/Kolkata time. Check-in is limited to weekdays within the placement and unavailable during approved leave. Early or late check-ins are recorded at their actual time. The dashboard shows late arrival from that day's original scheduled start.
- Use the roster date filter to see the day's attendance and updates. Select an intern for history, review of submitted tasks and leave requests, and the private document checklist.
- For historical WhatsApp updates, open the intern's profile and choose **Record a past WhatsApp update**. Use the original local date and enter the work completed, blockers and next steps. The record is labeled WhatsApp. It does not create an attendance event or overwrite an existing update.
- Keep identity files and joining letters in the private records store. The portal stores checklist statuses and leaves file handling to your existing process. Keep the local roster JSON out of the repository.

Email authentication setup is described in the [Supabase Magic Link reference](https://supabase.com/docs/reference/javascript/auth-signinwithotp) and [PKCE flow guide](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
