import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { isSiteAdmin, OWNER_EMAIL } from "../../../lib/supabase/admin-access";
import { getServerSupabase } from "../../../lib/supabase/server";
import { sendOwnerLoginLink } from "../../interns/actions";

export const metadata: Metadata = { title: "Admin sign-in", robots: { index: false, follow: false } };

async function signIn(form: FormData) {
  "use server";

  const email = String(form.get("email") ?? "").trim().toLowerCase();
  const password = String(form.get("password") ?? "");
  if (email !== OWNER_EMAIL || !password) redirect("/admin/login?error=credentials");

  const supabase = await getServerSupabase();
  const { data, error } = await supabase.auth.signInWithPassword({ email, password });
  if (error) redirect("/admin/login?error=credentials");
  if (!isSiteAdmin(data.user)) {
    await supabase.auth.signOut();
    redirect("/admin/login?error=credentials");
  }
  redirect("/admin");
}

export default async function AdminLogin({
  searchParams,
}: {
  searchParams: Promise<{ error?: string }>;
}) {
  const { error } = await searchParams;
  const fieldClass = "w-full rounded-lg bg-slate-900/[0.035] border border-slate-900/[0.10] px-4 py-2.5 text-slate-200 text-sm";
  return (
    <main className="max-w-md mx-auto px-4 py-24">
      <div className="glass-card">
        <h1 className="text-3xl font-black text-slate-200 mb-2">Admin sign-in</h1>
        <p className="text-slate-400 text-sm mb-6">Sign in with the NAZSATS owner account.</p>
        <form action={signIn} className="space-y-4">
          <label className="block text-sm text-slate-400">
            Owner email
            <input className={fieldClass} name="email" type="email" autoComplete="username" required />
          </label>
          <label className="block text-sm text-slate-400">
            Password
            <input className={fieldClass} name="password" type="password" autoComplete="current-password" required />
          </label>
          {error === "credentials" && <p role="alert" className="text-red-700 text-sm">Sign-in failed. Check your email and password.</p>}
          <button type="submit" className="btn-primary w-full">Sign in</button>
        </form>
        <form action={sendOwnerLoginLink} className="mt-4">
          <button className="text-sm underline underline-offset-4">Email a sign-in link to the owner</button>
        </form>
      </div>
    </main>
  );
}
