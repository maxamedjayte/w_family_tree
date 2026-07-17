import RegionsManager from "@/components/locations/RegionsManager";
import { createClient } from "@/lib/supabase/server";
import type { Country, Region } from "@/lib/types";

export const metadata = { title: "Regions | Family Tree" };

export default async function RegionsPage() {
  const supabase = await createClient();
  const [{ data: countries }, { data: regions }, { data: persons }] = await Promise.all([
    supabase.from("countries").select("*").order("name"),
    supabase.from("regions").select("*").order("name"),
    supabase.from("persons").select("region_id"),
  ]);

  const counts: Record<string, number> = {};
  (persons ?? []).forEach((p: { region_id: string | null }) => {
    if (p.region_id) counts[p.region_id] = (counts[p.region_id] ?? 0) + 1;
  });

  return (
    <div>
      <h2 className="mb-6 text-xl font-semibold text-gray-800 dark:text-white/90">Regions</h2>
      <RegionsManager
        countries={(countries ?? []) as Country[]}
        regions={(regions ?? []) as Region[]}
        personCounts={counts}
      />
    </div>
  );
}
