"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { getBrowserSupabase } from "../../../lib/supabase/browser";
import { OWNER_EMAIL } from "../../../lib/supabase/admin-access";
import { sendOwnerLoginLink } from "../../interns/actions";

export default function AdminLogin() {
  const router = useRouter();
  const [password, setPassword] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    setLoading(true);
    const supabase = getBrowserSupabase();
    const { error } = await supabase.auth.signInWithPassword({ email: OWNER_EMAIL, password });
    setLoading(false);
    if (error) {
      setError(error.message);
      return;
    }
    router.replace("/admin");
    router.refresh();
  }

  return (
    <div className="max-w-md mx-auto px-4 py-32">
      <div className="glass-card">
        <h1 className="text-3xl font-black text-slate-200 mb-2">
          Admin <span className="gradient-text">Login</span>
        </h1>
        <p className="text-slate-500 text-sm mb-6">Sign in with the NAZSATS owner account.</p>

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label htmlFor="owner-email" className="block text-xs text-slate-500 mb-1">Owner email</label>
            <input
              id="owner-email"
              type="email"
              readOnly
              value={OWNER_EMAIL}
              className="w-full rounded-lg bg-slate-900/[0.035] border border-slate-900/[0.10] px-4 py-2.5 text-slate-200 text-sm outline-none focus:border-orange-500/50"
            />
          </div>
          <div>
            <label className="block text-xs text-slate-500 mb-1">Password</label>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full rounded-lg bg-slate-900/[0.035] border border-slate-900/[0.10] px-4 py-2.5 text-slate-200 text-sm outline-none focus:border-orange-500/50"
            />
          </div>

          {error && <p className="text-red-400 text-sm">{error}</p>}

          <button type="submit" disabled={loading} className="btn-primary w-full">
            {loading ? "Signing in…" : "Sign in →"}
          </button>
        </form>
        <form action={sendOwnerLoginLink} className="mt-4">
          <button className="text-sm underline underline-offset-4">Email a sign-in link to the owner</button>
        </form>
      </div>
    </div>
  );
}
