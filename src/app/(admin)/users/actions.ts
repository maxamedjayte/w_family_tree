"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { createAdminClient } from "@/lib/supabase/admin";
import type { UserRole } from "@/lib/types";

type ActionResult = { ok: true } | { ok: false; error: string };

const ASSIGNABLE: UserRole[] = ["super_admin", "admin", "finance", "member"];

type AdminAuth =
  | { ok: false; error: string }
  | { ok: true; role: "super_admin" | "admin"; userId: string };

/** Verifies the caller is an admin/super_admin. */
async function requireAdmin(): Promise<AdminAuth> {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  const { data: profile } = await supabase
    .from("app_users")
    .select("role")
    .eq("id", user.id)
    .single();

  const role = profile?.role as UserRole | undefined;
  if (role !== "super_admin" && role !== "admin") {
    return { ok: false, error: "You do not have permission to manage users." };
  }
  return { ok: true, role, userId: user.id };
}

export async function createUser(input: {
  email: string;
  password: string;
  full_name: string;
  phone?: string;
  role: UserRole;
}): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: auth.error };

  if (!ASSIGNABLE.includes(input.role)) {
    return { ok: false, error: "Invalid role." };
  }
  // Only a super_admin may create another super_admin.
  if (input.role === "super_admin" && auth.role !== "super_admin") {
    return { ok: false, error: "Only a Super Admin can create a Super Admin." };
  }
  if (!input.email.trim() || input.password.length < 6) {
    return { ok: false, error: "Email and a 6+ character password are required." };
  }

  const phone = input.phone?.trim() || null;

  const admin = createAdminClient();
  const { data, error } = await admin.auth.admin.createUser({
    email: input.email.trim(),
    password: input.password,
    email_confirm: true,
    user_metadata: {
      full_name: input.full_name.trim(),
      phone,
      role: input.role,
    },
  });

  if (error) return { ok: false, error: error.message };

  // Ensure the row reflects the chosen role/phone (trigger also seeds it).
  await admin
    .from("app_users")
    .update({ role: input.role, full_name: input.full_name.trim(), phone })
    .eq("id", data.user.id);

  revalidatePath("/users");
  return { ok: true };
}

export async function updateUserRole(
  targetId: string,
  role: UserRole
): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: auth.error };

  if (!ASSIGNABLE.includes(role)) return { ok: false, error: "Invalid role." };
  if (role === "super_admin" && auth.role !== "super_admin") {
    return { ok: false, error: "Only a Super Admin can grant Super Admin." };
  }

  const admin = createAdminClient();
  const { error } = await admin.from("app_users").update({ role }).eq("id", targetId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/users");
  return { ok: true };
}

export async function setUserActive(
  targetId: string,
  isActive: boolean
): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: auth.error };

  const admin = createAdminClient();
  const { error } = await admin
    .from("app_users")
    .update({ is_active: isActive })
    .eq("id", targetId);
  if (error) return { ok: false, error: error.message };

  // Ban / unban at the auth level so inactive users cannot sign in.
  await admin.auth.admin.updateUserById(targetId, {
    ban_duration: isActive ? "none" : "876000h", // ~100 years
  });

  revalidatePath("/users");
  return { ok: true };
}

export async function deleteUser(targetId: string): Promise<ActionResult> {
  const auth = await requireAdmin();
  if (!auth.ok) return { ok: false, error: auth.error };
  if (auth.role !== "super_admin") {
    return { ok: false, error: "Only a Super Admin can delete users." };
  }
  if (auth.userId === targetId) {
    return { ok: false, error: "You cannot delete your own account." };
  }

  const admin = createAdminClient();
  const { error } = await admin.auth.admin.deleteUser(targetId);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/users");
  return { ok: true };
}
