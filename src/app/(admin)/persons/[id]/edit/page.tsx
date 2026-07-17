import { notFound } from "next/navigation";
import PageBreadcrumb from "@/components/common/PageBreadCrumb";
import ComponentCard from "@/components/common/ComponentCard";
import PersonForm, { type ParentOption } from "@/components/persons/PersonForm";
import { createClient } from "@/lib/supabase/server";
import type { Person, Country, Region, City } from "@/lib/types";

export const metadata = { title: "Edit Person | Family Tree" };

export default async function EditPersonPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  const supabase = await createClient();

  const [{ data: person }, { data: all }, { data: countries }, { data: regions }, { data: cities }] =
    await Promise.all([
      supabase.from("persons").select("*").eq("id", id).single(),
      supabase
        .from("persons")
        .select("id,first_name,last_name,full_name")
        .order("full_name", { ascending: true }),
      supabase.from("countries").select("*").order("name"),
      supabase.from("regions").select("*").order("name"),
      supabase.from("cities").select("*").order("name"),
    ]);

  if (!person) notFound();

  // A person cannot be its own parent.
  const parents = ((all ?? []) as ParentOption[]).filter((p) => p.id !== id);

  return (
    <div>
      <PageBreadcrumb pageTitle="Edit Person" />
      <ComponentCard title={`Edit: ${(person as Person).full_name ?? (person as Person).first_name}`}>
        <PersonForm
          parents={parents}
          countries={(countries ?? []) as Country[]}
          regions={(regions ?? []) as Region[]}
          cities={(cities ?? []) as City[]}
          initial={person as Person}
        />
      </ComponentCard>
    </div>
  );
}
