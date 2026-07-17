import Link from "next/link";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import {
  EMPLOYMENT_LABELS,
  MARITAL_LABELS,
  type Person,
  type WorkExperience,
  type Education,
} from "@/lib/types";
import {
  WorkExperienceSection,
  EducationSection,
} from "@/components/persons/WorkEducationSections";

export const metadata = { title: "Person | Family Tree" };

function fmtDate(d: string | null) {
  return d ? new Date(d).toLocaleDateString() : "—";
}

export default async function PersonDetailPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const { data: person } = await supabase
    .from("persons")
    .select("*")
    .eq("id", id)
    .single();

  if (!person) notFound();
  const p = person as Person;

  const [
    { data: parent },
    { data: children },
    { data: work },
    { data: education },
    { data: country },
    { data: region },
    { data: city },
  ] = await Promise.all([
    p.parent_id
      ? supabase
          .from("persons")
          .select("id,full_name,first_name")
          .eq("id", p.parent_id)
          .single()
      : Promise.resolve({ data: null }),
    supabase
      .from("persons")
      .select("id,full_name,first_name,gender")
      .eq("parent_id", id)
      .order("full_name"),
    supabase
      .from("person_work_experiences")
      .select("*")
      .eq("person_id", id)
      .order("from_date", { ascending: false }),
    supabase
      .from("person_educations")
      .select("*")
      .eq("person_id", id)
      .order("from_date", { ascending: false }),
    p.country_id
      ? supabase.from("countries").select("name").eq("id", p.country_id).single()
      : Promise.resolve({ data: null }),
    p.region_id
      ? supabase.from("regions").select("name").eq("id", p.region_id).single()
      : Promise.resolve({ data: null }),
    p.city_id
      ? supabase.from("cities").select("name").eq("id", p.city_id).single()
      : Promise.resolve({ data: null }),
  ]);

  const name = p.full_name ?? p.first_name;
  const locationParts = [city?.name, region?.name, country?.name].filter(Boolean);

  const facts: [string, string][] = [
    ["Type", p.person_type],
    ["Nickname", p.nickname ?? "—"],
    ["Gender", p.gender ?? "—"],
    ["Status", p.death_date ? "Deceased" : "Living"],
    ["Marital", p.marital_status ? MARITAL_LABELS[p.marital_status] : "—"],
    ["Employment", p.employment_status ? EMPLOYMENT_LABELS[p.employment_status] : "—"],
    ["Birth Date", fmtDate(p.birth_date)],
    ...(p.death_date
      ? ([["Death Date", fmtDate(p.death_date)]] as [string, string][])
      : []),
    ["Location", locationParts.length ? locationParts.join(", ") : "—"],
    ["Phone", p.phone_number ?? "—"],
    ["Address", p.address ?? "—"],
  ];

  return (
    <div>
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <Link href="/persons" className="text-sm text-brand-500 hover:underline">
          ← Back to Persons
        </Link>
        <Link
          href={`/persons/${id}/edit`}
          className="inline-flex items-center gap-2 rounded-lg border border-gray-300 px-4 py-2 text-sm font-medium text-gray-700 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-300 dark:hover:bg-white/5"
        >
          Edit
        </Link>
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        {/* Profile card */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
          <div className="flex flex-col items-center text-center">
            {p.profile_photo ? (
              // eslint-disable-next-line @next/next/no-img-element
              <img
                src={p.profile_photo}
                alt={name}
                className="h-24 w-24 rounded-full object-cover"
              />
            ) : (
              <div className="flex h-24 w-24 items-center justify-center rounded-full bg-brand-500 text-2xl font-semibold text-white">
                {p.first_name[0]?.toUpperCase()}
              </div>
            )}
            <h2 className="mt-4 text-lg font-semibold text-gray-800 dark:text-white/90">
              {name}
            </h2>
            {p.title && (
              <p className="mt-0.5 text-sm text-gray-500 dark:text-gray-400">
                {p.title}
              </p>
            )}
            <span
              className={`mt-2 rounded-full px-3 py-0.5 text-xs font-medium ${
                p.person_type === "ROOT"
                  ? "bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400"
                  : "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400"
              }`}
            >
              {p.person_type}
            </span>
            {parent && (
              <p className="mt-3 text-sm text-gray-500">
                Child of{" "}
                <Link
                  href={`/persons/${parent.id}`}
                  className="text-brand-500 hover:underline"
                >
                  {parent.full_name ?? parent.first_name}
                </Link>
              </p>
            )}
          </div>
        </div>

        {/* Details */}
        <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03] lg:col-span-2">
          <h3 className="mb-4 text-base font-medium text-gray-800 dark:text-white/90">
            Details
          </h3>
          <dl className="grid grid-cols-1 gap-x-6 gap-y-4 sm:grid-cols-2">
            {facts.map(([k, v]) => (
              <div key={k}>
                <dt className="text-xs uppercase text-gray-400">{k}</dt>
                <dd className="mt-0.5 text-sm text-gray-800 capitalize dark:text-white/90">
                  {v}
                </dd>
              </div>
            ))}
          </dl>

          {p.biography && (
            <div className="mt-6 border-t border-gray-100 pt-4 dark:border-gray-800">
              <h4 className="mb-2 text-xs uppercase text-gray-400">Biography</h4>
              <p className="whitespace-pre-line text-sm text-gray-700 dark:text-gray-300">
                {p.biography}
              </p>
            </div>
          )}
        </div>
      </div>

      {/* Work & Education */}
      <div className="mt-6 grid grid-cols-1 gap-6 lg:grid-cols-2">
        <WorkExperienceSection
          personId={id}
          items={(work ?? []) as WorkExperience[]}
        />
        <EducationSection
          personId={id}
          items={(education ?? []) as Education[]}
        />
      </div>

      {/* Children */}
      <div className="mt-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
        <div className="mb-4 flex items-center justify-between">
          <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
            Children ({children?.length ?? 0})
          </h3>
          <Link
            href={`/persons/new?parent=${id}`}
            className="text-sm text-brand-500 hover:underline"
          >
            + Add child
          </Link>
        </div>
        {children && children.length > 0 ? (
          <div className="flex flex-wrap gap-2">
            {children.map((c) => (
              <Link
                key={c.id}
                href={`/persons/${c.id}`}
                className="rounded-lg border border-gray-200 px-3 py-2 text-sm text-gray-700 hover:border-brand-300 hover:text-brand-500 dark:border-gray-700 dark:text-gray-300"
              >
                {c.full_name ?? c.first_name}
              </Link>
            ))}
          </div>
        ) : (
          <p className="text-sm text-gray-400">No children recorded.</p>
        )}
      </div>
    </div>
  );
}
