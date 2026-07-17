"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { childLastName, displayName } from "@/lib/persons/naming";
import type {
  Gender,
  PersonType,
  EmploymentStatus,
  MaritalStatus,
} from "@/lib/types";

export interface PersonInput {
  person_type: PersonType;
  parent_id: string | null;
  first_name: string;
  last_name?: string | null; // used only for ROOT (manual)
  nickname?: string | null;
  title?: string | null;
  biography?: string | null;
  gender?: Gender | null;
  employment_status?: EmploymentStatus | null;
  marital_status?: MaritalStatus | null;
  birth_date?: string | null;
  death_date?: string | null;
  country_id?: string | null;
  region_id?: string | null;
  city_id?: string | null;
  address?: string | null;
  phone_number?: string | null;
  profile_photo?: string | null;
}

type ActionResult = { ok: true; id: string } | { ok: false; error: string };

function clean(v?: string | null): string | null {
  const t = (v ?? "").trim();
  return t === "" ? null : t;
}

/**
 * Resolve the authoritative last_name + full_name for a person based on
 * its type and parent, so the client can never spoof the lineage.
 */
async function resolveNames(
  supabase: Awaited<ReturnType<typeof createClient>>,
  input: PersonInput
): Promise<{ last_name: string | null; full_name: string }> {
  if (input.person_type === "ROOT") {
    const last = clean(input.last_name);
    return {
      last_name: last,
      full_name: displayName(input.first_name, last),
    };
  }

  // PERSON
  if (!input.parent_id) {
    // A PERSON without a parent keeps only its own first name.
    return { last_name: null, full_name: displayName(input.first_name, null) };
  }

  const { data: parent } = await supabase
    .from("persons")
    .select("first_name,last_name")
    .eq("id", input.parent_id)
    .single();

  if (!parent) {
    return { last_name: null, full_name: displayName(input.first_name, null) };
  }

  const last = childLastName(parent);
  return { last_name: last, full_name: displayName(input.first_name, last) };
}

export async function createPerson(input: PersonInput): Promise<ActionResult> {
  const supabase = await createClient();

  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return { ok: false, error: "Not authenticated." };

  if (!clean(input.first_name)) {
    return { ok: false, error: "First name is required." };
  }

  const { last_name, full_name } = await resolveNames(supabase, input);

  const { data, error } = await supabase
    .from("persons")
    .insert({
      person_type: input.person_type,
      parent_id: input.person_type === "ROOT" ? null : input.parent_id,
      first_name: clean(input.first_name),
      last_name,
      full_name,
      nickname: clean(input.nickname),
      title: clean(input.title),
      biography: clean(input.biography),
      gender: input.gender ?? null,
      employment_status: input.employment_status ?? null,
      marital_status: input.marital_status ?? null,
      birth_date: clean(input.birth_date),
      death_date: clean(input.death_date),
      country_id: input.country_id ?? null,
      region_id: input.region_id ?? null,
      city_id: input.city_id ?? null,
      address: clean(input.address),
      phone_number: clean(input.phone_number),
      profile_photo: clean(input.profile_photo),
      created_by: user.id,
    })
    .select("id")
    .single();

  if (error) return { ok: false, error: error.message };

  revalidatePath("/persons");
  revalidatePath("/tree");
  return { ok: true, id: data.id };
}

export async function updatePerson(
  id: string,
  input: PersonInput
): Promise<ActionResult> {
  const supabase = await createClient();

  if (!clean(input.first_name)) {
    return { ok: false, error: "First name is required." };
  }

  const { last_name, full_name } = await resolveNames(supabase, input);

  const { error } = await supabase
    .from("persons")
    .update({
      person_type: input.person_type,
      parent_id: input.person_type === "ROOT" ? null : input.parent_id,
      first_name: clean(input.first_name),
      last_name,
      full_name,
      nickname: clean(input.nickname),
      title: clean(input.title),
      biography: clean(input.biography),
      gender: input.gender ?? null,
      employment_status: input.employment_status ?? null,
      marital_status: input.marital_status ?? null,
      birth_date: clean(input.birth_date),
      death_date: clean(input.death_date),
      country_id: input.country_id ?? null,
      region_id: input.region_id ?? null,
      city_id: input.city_id ?? null,
      address: clean(input.address),
      phone_number: clean(input.phone_number),
      profile_photo: clean(input.profile_photo),
    })
    .eq("id", id);

  if (error) return { ok: false, error: error.message };

  revalidatePath("/persons");
  revalidatePath(`/persons/${id}`);
  revalidatePath("/tree");
  return { ok: true, id };
}

export async function deletePerson(id: string): Promise<ActionResult> {
  const supabase = await createClient();

  // Block deletion when this person still has children.
  const { count } = await supabase
    .from("persons")
    .select("id", { count: "exact", head: true })
    .eq("parent_id", id);

  if ((count ?? 0) > 0) {
    return {
      ok: false,
      error: `Cannot delete: this person has ${count} child record(s). Reassign or remove them first.`,
    };
  }

  const { error } = await supabase.from("persons").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };

  revalidatePath("/persons");
  revalidatePath("/tree");
  return { ok: true, id };
}
