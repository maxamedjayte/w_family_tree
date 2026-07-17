import { createClient } from "@/lib/supabase/server";
import { EMPLOYMENT_LABELS, MARITAL_LABELS } from "@/lib/types";

export const metadata = { title: "Reports | Family Tree" };

type Row = {
  gender: string | null;
  employment_status: string | null;
  marital_status: string | null;
  death_date: string | null;
  country_id: string | null;
  region_id: string | null;
  city_id: string | null;
};

function tally<T extends string>(items: (T | null)[]): Map<T, number> {
  const m = new Map<T, number>();
  for (const v of items) {
    if (v == null) continue;
    m.set(v, (m.get(v) ?? 0) + 1);
  }
  return m;
}

function CountList({
  title,
  rows,
  total,
}: {
  title: string;
  rows: { label: string; value: number }[];
  total: number;
}) {
  const sorted = [...rows].sort((a, b) => b.value - a.value);
  const max = Math.max(1, ...sorted.map((r) => r.value));
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <h3 className="mb-4 text-base font-medium text-gray-800 dark:text-white/90">
        {title}
      </h3>
      {sorted.length === 0 ? (
        <p className="text-sm text-gray-400">No data yet.</p>
      ) : (
        <div className="space-y-3">
          {sorted.map((r) => (
            <div key={r.label}>
              <div className="mb-1 flex justify-between text-sm text-gray-600 dark:text-gray-400">
                <span>{r.label}</span>
                <span>
                  {r.value}
                  {total ? ` · ${Math.round((r.value / total) * 100)}%` : ""}
                </span>
              </div>
              <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800">
                <div
                  className="h-2 rounded-full bg-brand-500"
                  style={{ width: `${(r.value / max) * 100}%` }}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export default async function ReportsPage() {
  const supabase = await createClient();

  const [
    { data: persons },
    { data: countries },
    { data: regions },
    { data: cities },
    { data: educations },
  ] = await Promise.all([
    supabase
      .from("persons")
      .select(
        "gender,employment_status,marital_status,death_date,country_id,region_id,city_id"
      ),
    supabase.from("countries").select("id,name"),
    supabase.from("regions").select("id,name"),
    supabase.from("cities").select("id,name"),
    supabase.from("person_educations").select("level"),
  ]);

  const rows = (persons ?? []) as Row[];
  const total = rows.length;

  const cName = new Map((countries ?? []).map((c) => [c.id, c.name]));
  const rName = new Map((regions ?? []).map((r) => [r.id, r.name]));
  const ctName = new Map((cities ?? []).map((c) => [c.id, c.name]));

  const byCountry = tally(rows.map((r) => r.country_id));
  const byRegion = tally(rows.map((r) => r.region_id));
  const byCity = tally(rows.map((r) => r.city_id));
  const byGender = tally(rows.map((r) => r.gender));
  const byEmployment = tally(rows.map((r) => r.employment_status));
  const byMarital = tally(rows.map((r) => r.marital_status));
  const byEduLevel = tally((educations ?? []).map((e) => e.level as string | null));

  const living = rows.filter((r) => !r.death_date).length;

  const toRows = (m: Map<string, number>, nameMap?: Map<string, string>) =>
    [...m.entries()].map(([k, v]) => ({
      label: nameMap ? nameMap.get(k) ?? "Unknown" : k,
      value: v,
    }));

  const stats = [
    { label: "Total Persons", value: total },
    { label: "Living", value: living },
    { label: "Deceased", value: total - living },
    { label: "Countries", value: byCountry.size },
    { label: "Regions", value: byRegion.size },
    { label: "Cities", value: byCity.size },
  ];

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
          Reports
        </h2>
        <p className="mt-1 text-sm text-gray-500">
          Where your family lives and how they&apos;re doing.
        </p>
      </div>

      <div className="grid grid-cols-2 gap-4 sm:grid-cols-3 xl:grid-cols-6">
        {stats.map((s) => (
          <div
            key={s.label}
            className="rounded-2xl border border-gray-200 bg-white p-4 dark:border-gray-800 dark:bg-white/[0.03]"
          >
            <p className="text-xs text-gray-500">{s.label}</p>
            <p className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
              {s.value}
            </p>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <CountList title="People by Country" rows={toRows(byCountry, cName)} total={total} />
        <CountList title="People by Region" rows={toRows(byRegion, rName)} total={total} />
        <CountList title="People by City" rows={toRows(byCity, ctName)} total={total} />
        <CountList
          title="Gender"
          rows={toRows(byGender).map((r) => ({
            ...r,
            label: r.label[0].toUpperCase() + r.label.slice(1),
          }))}
          total={total}
        />
        <CountList
          title="Employment Status"
          rows={toRows(byEmployment).map((r) => ({
            ...r,
            label: EMPLOYMENT_LABELS[r.label as keyof typeof EMPLOYMENT_LABELS] ?? r.label,
          }))}
          total={total}
        />
        <CountList
          title="Marital Status"
          rows={toRows(byMarital).map((r) => ({
            ...r,
            label: MARITAL_LABELS[r.label as keyof typeof MARITAL_LABELS] ?? r.label,
          }))}
          total={total}
        />
        <CountList title="Education Levels" rows={toRows(byEduLevel)} total={total} />
      </div>
    </div>
  );
}
