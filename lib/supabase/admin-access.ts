import type { User } from "@supabase/supabase-js";

export const OWNER_EMAIL = "nazsats@gmail.com";

export function isSiteAdmin(user: User | null): boolean {
  return !!user?.email_confirmed_at && user.email?.trim().toLowerCase() === OWNER_EMAIL;
}
