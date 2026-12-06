# NAZSATS intern and HR portal

Use `/interns` for interns and `/admin/interns` for the owner. The dashboard is reachable from the **Interns** tab in the existing admin after signing in at `/admin/login`.

## Before deploying from GitHub to Vercel

1. Run the full [HR portal migration](supabase/intern-portal.sql) in the SQL Editor for this website’s Supabase project, including on an existing installation. It preserves existing records and requires approvals for staff accounts and browsers. Apply the SQL before deploying the updated website.
2. **`nazsats@gmail.com`** is the sole application owner. It must be verified in Supabase Auth. Sign in at `/admin/login` with the existing Supabase password, or request an email sign-in link at that page. The existing site admin and HR approvals share this owner. Vercel or Supabase project membership is managed through those providers.
3. Set **`INTERN_PORTAL_ORIGIN=https://www.nazsats.com`** in the Vercel production project if overriding the default. In Supabase **Authentication → URL Configuration**, set the site URL to `https://www.nazsats.com` and add the exact redirect URL `https://www.nazsats.com/interns/auth/callback`. Keep any existing redirect entries used by other app flows. The bare domain redirects to `www`, so share the `www` portal link to use the same origin throughout email sign-in.
4. Enable the email provider in Supabase Auth. Use the Magic Link template with the confirmation URL and configure SMTP for staff addresses. Enable new email users so the verified owner or a rostered person can sign in for the first time. The roster, account approval and browser approval gate staff access.
5. Optionally set a stable, server-only **`INTERN_BROWSER_SIGNING_KEY`** shared by all instances of that deployment. Use a high-entropy value. With no dedicated key, browser proof uses the existing server-side Supabase service key. Changing the key means staff must request browser approval again.
6. Deploy the website from GitHub through the existing Vercel project. Sign in as owner, open **Manage roster → Import the private roster**, and choose the local JSON prepared from the joining letters. Matching addresses are skipped during import. Test email verification and both approvals with one rostered account before sending the portal link to the team.

For local testing use `npm run dev` and allow `http://localhost:3000/interns/auth/callback` in the development Supabase project. The portal uses the existing Supabase environment variables. Keep the service-role key and browser signing key on the server.

## Daily use

- Add or import staff as interns, employees or HR interns. Ask each person to sign in using their registered email and open the link in the browser where they requested it. They can then name that browser and request access.
- Open **Approval queue**, select the person, and approve their verified account and the browser separately. A new browser or private browsing profile requires its own approval. Clearing or expiring the browser’s cookie requires a fresh request. The browser name and browser details help identify the request. They do not prove which physical computer is in use.
- Revoke a single browser, or suspend the account to revoke all its browser approvals. The portal and database enforce both approvals on access, attendance, work submissions, and leave.
- Check-in and check-out are separate from account sign-in and sign-out. Attendance uses the server clock and Asia/Kolkata time. Check-in is limited to weekdays within the placement and unavailable during approved leave. Early or late check-ins are recorded at their actual time. The dashboard shows late arrival from that day's original scheduled start.
- Use the roster date filter to see the day's attendance and updates. Select an intern for history, review of submitted tasks and leave requests, and the private document checklist.
- For historical WhatsApp updates, open the intern's profile and choose **Record a past WhatsApp update**. Use the original local date and enter the work completed, blockers and next steps. The record is labeled WhatsApp. It does not create an attendance event or overwrite an existing update.
- Keep identity files and joining letters in the private records store. The portal stores checklist statuses and leaves file handling to your existing process. Keep the local roster JSON out of the repository.

Email authentication setup is described in the [Supabase Magic Link reference](https://supabase.com/docs/reference/javascript/auth-signinwithotp) and [PKCE flow guide](https://supabase.com/docs/guides/auth/sessions/pkce-flow).
