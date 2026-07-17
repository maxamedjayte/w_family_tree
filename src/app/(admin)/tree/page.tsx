import Link from "next/link";
import TreeView, { type TreeNodeData } from "@/components/persons/TreeView";
import { PlusIcon } from "@/icons";
import { createClient } from "@/lib/supabase/server";

export const metadata = { title: "Family Tree | Family Tree" };

export default async function TreePage() {
  const supabase = await createClient();
  const { data } = await supabase
    .from("persons")
    .select("id,first_name,full_name,title,person_type,parent_id,gender,profile_photo");

  const rows = (data ?? []) as TreeNodeData[];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
          Family Tree
        </h2>
        <Link
          href="/persons/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
        >
          <PlusIcon />
          Add Person
        </Link>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <TreeView rows={rows} />
      </div>
    </div>
  );
}
