import Link from "next/link";
import PersonsTable from "@/components/persons/PersonsTable";
import { PlusIcon } from "@/icons";
import { createClient } from "@/lib/supabase/server";
import type { Person } from "@/lib/types";

export const metadata = { title: "Persons | Family Tree" };

export default async function PersonsPage() {
  const supabase = await createClient();
  const [{ data }, { data: cities }] = await Promise.all([
    supabase
      .from("persons")
      .select(
        "id,person_type,parent_id,first_name,full_name,gender,city_id,phone_number,birth_date,death_date"
      )
      .order("full_name", { ascending: true }),
    supabase.from("cities").select("id,name"),
  ]);

  const persons = (data ?? []) as Person[];
  const cityName = new Map((cities ?? []).map((c) => [c.id, c.name]));

  // child counts
  const counts = new Map<string, number>();
  for (const p of persons) {
    if (p.parent_id) counts.set(p.parent_id, (counts.get(p.parent_id) ?? 0) + 1);
  }

  const rows = persons.map((p) => ({
    id: p.id,
    person_type: p.person_type,
    first_name: p.first_name,
    full_name: p.full_name,
    gender: p.gender,
    city: p.city_id ? cityName.get(p.city_id) ?? null : null,
    phone_number: p.phone_number,
    birth_date: p.birth_date,
    death_date: p.death_date,
    child_count: counts.get(p.id) ?? 0,
  }));

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
          Persons
        </h2>
        <Link
          href="/persons/new"
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
        >
          <PlusIcon />
          Add Person
        </Link>
      </div>

      <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
        <PersonsTable rows={rows} />
      </div>
    </div>
  );
}
