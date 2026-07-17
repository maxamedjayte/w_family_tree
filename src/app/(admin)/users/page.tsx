import { redirect } from "next/navigation";
import UsersManager from "@/components/users/UsersManager";
import { createClient } from "@/lib/supabase/server";
import type { AppUser } from "@/lib/types";

export const metadata = { title: "Users | Family Tree" };

export default async function UsersPage() {
  const supabase = await createClient();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) redirect("/signin");

  const { data: me } = await supabase
    .from("app_users")
    .select("role")
    .eq("id", user.id)
    .single();

  if (me?.role !== "super_admin" && me?.role !== "admin") {
    redirect("/");
  }

  const { data } = await supabase
    .from("app_users")
    .select("*")
    .order("created_at", { ascending: true });

  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold text-gray-800 dark:text-white/90">
        Users &amp; Roles
      </h2>
      <UsersManager
        users={(data ?? []) as AppUser[]}
        myRole={me.role as "super_admin" | "admin"}
        myId={user.id}
      />
    </div>
  );
}
