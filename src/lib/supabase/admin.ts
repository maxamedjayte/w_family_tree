import { createClient } from "@supabase/supabase-js";

/**
 * Privileged Supabase client using the service role key.
 * NEVER import this into a Client Component — server-side only
 * (Server Actions / Route Handlers). Bypasses Row Level Security.
 */
export function createAdminClient() {
  return createClient(
    process.env.NEXT_PUBLIC_SUPABASE_URL!,
    process.env.SUPABASE_SERVICE_ROLE_KEY!,
    {
      auth: {
        autoRefreshToken: false,
        persistSession: false,
      },
    }
  );
}
