import CountriesManager from "@/components/locations/CountriesManager";
import { createClient } from "@/lib/supabase/server";
import type { Country } from "@/lib/types";

export const metadata = { title: "Countries | Family Tree" };

export default async function CountriesPage() {
  const supabase = await createClient();
  const [{ data: countries }, { data: persons }] = await Promise.all([
    supabase.from("countries").select("*").order("name"),
    supabase.from("persons").select("country_id"),
  ]);

  const counts: Record<string, number> = {};
  (persons ?? []).forEach((p: { country_id: string | null }) => {
    if (p.country_id) counts[p.country_id] = (counts[p.country_id] ?? 0) + 1;
  });

  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold text-gray-800 dark:text-white/90">Countries</h2>
      <CountriesManager countries={(countries ?? []) as Country[]} personCounts={counts} />
    </div>
  );
}
