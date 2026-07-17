import type { Metadata } from "next";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { GroupIcon, BoxCubeIcon, UserCircleIcon, ShootingStarIcon } from "@/icons";
import type { Person } from "@/lib/types";

export const metadata: Metadata = {
  title: "Dashboard | Family Tree",
  description: "Family Tree management dashboard",
};

function StatCard({
  icon,
  label,
  value,
}: {
  icon: React.ReactNode;
  label: string;
  value: number | string;
}) {
  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-5 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-500 dark:bg-brand-500/10">
        {icon}
      </div>
      <div className="mt-4">
        <p className="text-sm text-gray-500 dark:text-gray-400">{label}</p>
        <h4 className="mt-1 text-2xl font-bold text-gray-800 dark:text-white/90">
          {value}
        </h4>
      </div>
    </div>
  );
}

export default async function Dashboard() {
  const supabase = await createClient();

  const [{ data: persons }, { count: userCount }] = await Promise.all([
    supabase.from("persons").select("id,person_type,gender,full_name,first_name,death_date,created_at"),
    supabase.from("app_users").select("id", { count: "exact", head: true }),
  ]);

  const all = (persons ?? []) as Person[];
  const total = all.length;
  const roots = all.filter((p) => p.person_type === "ROOT").length;
  const living = all.filter((p) => !p.death_date).length;
  const male = all.filter((p) => p.gender === "male").length;
  const female = all.filter((p) => p.gender === "female").length;

  const recent = [...all]
    .sort((a, b) => (a.created_at < b.created_at ? 1 : -1))
    .slice(0, 6);

  return (
    <div className="space-y-6">
      <div>
        <h2 className="text-xl font-semibold text-gray-800 dark:text-white/90">
          Dashboard
        </h2>
        <p className="mt-1 text-sm text-gray-500">Overview of your family tree.</p>
      </div>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard icon={<GroupIcon />} label="Total Persons" value={total} />
        <StatCard icon={<BoxCubeIcon />} label="Root Lines" value={roots} />
        <StatCard icon={<ShootingStarIcon />} label="Living" value={living} />
        <StatCard icon={<UserCircleIcon />} label="System Users" value={userCount ?? 0} />
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Gender split */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <h3 className="mb-4 text-base font-medium text-gray-800 dark:text-white/90">
            Gender Breakdown
          </h3>
          <div className="space-y-4">
            {[
              { label: "Male", value: male, color: "bg-brand-500" },
              { label: "Female", value: female, color: "bg-pink-500" },
            ].map((g) => {
              const known = male + female;
              const pct = known ? Math.round((g.value / known) * 100) : 0;
              return (
                <div key={g.label}>
                  <div className="mb-1 flex justify-between text-sm text-gray-600 dark:text-gray-400">
                    <span>{g.label}</span>
                    <span>
                      {g.value} ({pct}%)
                    </span>
                  </div>
                  <div className="h-2 w-full rounded-full bg-gray-100 dark:bg-gray-800">
                    <div
                      className={`h-2 rounded-full ${g.color}`}
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Recent persons */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] lg:col-span-2">
          <div className="mb-4 flex items-center justify-between">
            <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
              Recently Added
            </h3>
            <Link href="/persons" className="text-sm text-brand-500 hover:underline">
              View all
            </Link>
          </div>
          {recent.length === 0 ? (
            <p className="text-sm text-gray-400">
              No persons yet.{" "}
              <Link href="/persons/new" className="text-brand-500 hover:underline">
                Add the first one →
              </Link>
            </p>
          ) : (
            <ul className="divide-y divide-gray-100 dark:divide-gray-800">
              {recent.map((p) => (
                <li key={p.id}>
                  <Link
                    href={`/persons/${p.id}`}
                    className="flex items-center justify-between py-3 hover:opacity-80"
                  >
                    <span className="flex items-center gap-3">
                      <span className="flex h-9 w-9 items-center justify-center rounded-full bg-brand-500 text-sm font-semibold text-white">
                        {p.first_name[0]?.toUpperCase()}
                      </span>
                      <span className="text-sm font-medium text-gray-800 dark:text-white/90">
                        {p.full_name ?? p.first_name}
                      </span>
                    </span>
                    <span className="text-xs text-gray-400">{p.person_type}</span>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
}
