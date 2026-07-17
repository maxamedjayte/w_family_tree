"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

function clean(v?: string | null) {
  const t = (v ?? "").trim();
  return t === "" ? null : t;
}

export interface WorkInput {
  company?: string | null;
  position?: string | null;
  work_place?: string | null;
  country?: string | null;
  city?: string | null;
  from_date?: string | null;
  to_date?: string | null;
  present?: boolean;
}

export interface EducationInput {
  level?: string | null;
  education_place?: string | null;
  country?: string | null;
  city?: string | null;
  from_date?: string | null;
  to_date?: string | null;
  present?: boolean;
}

export async function addWorkExperience(
  personId: string,
  input: WorkInput
): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("person_work_experiences").insert({
    person_id: personId,
    company: clean(input.company),
    position: clean(input.position),
    work_place: clean(input.work_place),
    country: clean(input.country) ?? "Somalia",
    city: clean(input.city) ?? "Mogadishu",
    from_date: clean(input.from_date),
    to_date: input.present ? null : clean(input.to_date),
    present: !!input.present,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/persons/${personId}`);
  return { ok: true };
}

export async function deleteWorkExperience(
  id: string,
  personId: string
): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("person_work_experiences").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/persons/${personId}`);
  return { ok: true };
}

export async function addEducation(
  personId: string,
  input: EducationInput
): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("person_educations").insert({
    person_id: personId,
    level: clean(input.level),
    education_place: clean(input.education_place),
    country: clean(input.country) ?? "Somalia",
    city: clean(input.city) ?? "Mogadishu",
    from_date: clean(input.from_date),
    to_date: input.present ? null : clean(input.to_date),
    present: !!input.present,
  });
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/persons/${personId}`);
  return { ok: true };
}

export async function deleteEducation(
  id: string,
  personId: string
): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("person_educations").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidatePath(`/persons/${personId}`);
  return { ok: true };
}
