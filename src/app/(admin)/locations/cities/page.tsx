import CitiesManager from "@/components/locations/CitiesManager";
import { createClient } from "@/lib/supabase/server";
import type { Country, Region, City } from "@/lib/types";

export const metadata = { title: "Cities | Family Tree" };

export default async function CitiesPage() {
  const supabase = await createClient();
  const [{ data: countries }, { data: regions }, { data: cities }, { data: persons }] =
    await Promise.all([
      supabase.from("countries").select("*").order("name"),
      supabase.from("regions").select("*").order("name"),
      supabase.from("cities").select("*").order("name"),
      supabase.from("persons").select("city_id"),
    ]);

  const counts: Record<string, number> = {};
  (persons ?? []).forEach((p: { city_id: string | null }) => {
    if (p.city_id) counts[p.city_id] = (counts[p.city_id] ?? 0) + 1;
  });

  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold text-gray-800 dark:text-white/90">Cities</h2>
      <CitiesManager
        countries={(countries ?? []) as Country[]}
        regions={(regions ?? []) as Region[]}
        cities={(cities ?? []) as City[]}
        personCounts={counts}
      />
    </div>
  );
}
