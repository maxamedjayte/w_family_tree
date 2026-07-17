import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import PersonForm, { type ParentOption } from "@/components/persons/PersonForm";
import { createClient } from "@/lib/supabase/server";
import type { Country, Region, City } from "@/lib/types";

export const metadata = { title: "Add Person | Family Tree" };

export default async function NewPersonPage({
  searchParams,
}: {
  searchParams: Promise<{ parent?: string }>;
}) {
  const { parent } = await searchParams;
  const supabase = await createClient();
  const [{ data }, { data: countries }, { data: regions }, { data: cities }] =
    await Promise.all([
      supabase
        .from("persons")
        .select("id,first_name,last_name,full_name")
        .order("full_name", { ascending: true }),
      supabase.from("countries").select("*").order("name"),
      supabase.from("regions").select("*").order("name"),
      supabase.from("cities").select("*").order("name"),
    ]);

  const parents = (data ?? []) as ParentOption[];

  return (
    <div>
      <PageBreadcrumb pageTitle="Add Person" />
      <ComponentCard title="New Person Profile">
        <PersonForm
          parents={parents}
          countries={(countries ?? []) as Country[]}
          regions={(regions ?? []) as Region[]}
          cities={(cities ?? []) as City[]}
          defaultParentId={parent ?? null}
        />
      </ComponentCard>
    </div>
  );
}
