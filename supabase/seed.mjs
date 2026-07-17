// Seed script: creates the first SUPER ADMIN login account.
// Run AFTER applying supabase/schema.sql in the Supabase SQL editor.
// (Alternative to supabase/seed_admin.sql — use whichever is convenient.)
//
//   node supabase/seed.mjs "email@example.com" "Password123!" "Full Name" "2526..."
//
// Reads Supabase credentials from .env.local.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { dirname, join } from "node:path";
import { createClient } from "@supabase/supabase-js";

const __dirname = dirname(fileURLToPath(import.meta.url));

// --- load .env.local -------------------------------------------------
function loadEnv() {
  const env = {};
  try {
    const raw = readFileSync(join(__dirname, "..", ".env.local"), "utf8");
    for (const line of raw.split("\n")) {
      const m = line.match(/^\s*([A-Z0-9_]+)\s*=\s*(.*)\s*$/);
      if (m) env[m[1]] = m[2].trim();
    }
  } catch {
    /* ignore */
  }
  return env;
}

const env = loadEnv();
const URL = env.NEXT_PUBLIC_SUPABASE_URL;
const SERVICE_KEY = env.SUPABASE_SERVICE_ROLE_KEY;

if (!URL || !SERVICE_KEY) {
  console.error("Missing NEXT_PUBLIC_SUPABASE_URL or SUPABASE_SERVICE_ROLE_KEY in .env.local");
  process.exit(1);
}

const [email, password, fullName, phone] = process.argv.slice(2);
if (!email || !password) {
  console.error('Usage: node supabase/seed.mjs "email" "password" "Full Name" "phone"');
  process.exit(1);
}

const supabase = createClient(URL, SERVICE_KEY, {
  auth: { autoRefreshToken: false, persistSession: false },
});

const { data, error } = await supabase.auth.admin.createUser({
  email,
  password,
  email_confirm: true,
  user_metadata: {
    full_name: fullName || email,
    phone: phone || null,
    role: "super_admin",
  },
});

if (error) {
  console.error("Failed to create user:", error.message);
  process.exit(1);
}

// Make sure the app_users row is super_admin (in case the trigger defaulted it).
await supabase
  .from("app_users")
  .update({
    role: "super_admin",
    full_name: fullName || email,
    phone: phone || null,
    is_active: true,
  })
  .eq("id", data.user.id);

console.log("✅ Super admin created:", email, "(id:", data.user.id + ")");
process.exit(0);
