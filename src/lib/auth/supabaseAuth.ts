export function hasSupabaseAuthConfig() {
  return Boolean(process.env.NEXT_PUBLIC_SUPABASE_URL && process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY);
}

export function authProviderLabel() {
  return hasSupabaseAuthConfig() ? "Supabase Auth configured" : "Local Prisma session auth";
}

export const supabaseAuthBoundary =
  "Supabase Auth is the preferred hosted beta direction. Local development currently uses Prisma-backed sessions so the app runs without committed secrets or hosted services.";
