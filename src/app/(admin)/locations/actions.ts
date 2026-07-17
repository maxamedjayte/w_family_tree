"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";

type Result = { ok: true } | { ok: false; error: string };

function clean(v?: string | null) {
  const t = (v ?? "").trim();
  return t === "" ? null : t;
}

function revalidateLocations() {
  revalidatePath("/locations/countries");
  revalidatePath("/locations/regions");
  revalidatePath("/locations/cities");
}

// ---------------- Countries ----------------
export async function createCountry(name: string, code?: string): Promise<Result> {
  if (!clean(name)) return { ok: false, error: "Country name is required." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("countries")
    .insert({ name: name.trim(), code: clean(code) });
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

export async function updateCountry(id: string, name: string, code?: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("countries")
    .update({ name: name.trim(), code: clean(code) })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

export async function deleteCountry(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("countries").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

// ---------------- Regions ----------------
export async function createRegion(countryId: string, name: string): Promise<Result> {
  if (!countryId) return { ok: false, error: "Choose a country first." };
  if (!clean(name)) return { ok: false, error: "Region name is required." };
  const supabase = await createClient();
  const { error } = await supabase
    .from("regions")
    .insert({ country_id: countryId, name: name.trim() });
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

export async function updateRegion(id: string, countryId: string, name: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase
    .from("regions")
    .update({ country_id: countryId, name: name.trim() })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

export async function deleteRegion(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("regions").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

// ---------------- Cities ----------------
export async function createCity(regionId: string, name: string): Promise<Result> {
  if (!regionId) return { ok: false, error: "Choose a region first." };
  if (!clean(name)) return { ok: false, error: "City name is required." };
  const supabase = await createClient();
  // Denormalize country_id from the region for easier reporting.
  const { data: region } = await supabase
    .from("regions")
    .select("country_id")
    .eq("id", regionId)
    .single();
  const { error } = await supabase.from("cities").insert({
    region_id: regionId,
    country_id: region?.country_id ?? null,
    name: name.trim(),
  });
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

export async function updateCity(id: string, regionId: string, name: string): Promise<Result> {
  const supabase = await createClient();
  const { data: region } = await supabase
    .from("regions")
    .select("country_id")
    .eq("id", regionId)
    .single();
  const { error } = await supabase
    .from("cities")
    .update({ region_id: regionId, country_id: region?.country_id ?? null, name: name.trim() })
    .eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}

export async function deleteCity(id: string): Promise<Result> {
  const supabase = await createClient();
  const { error } = await supabase.from("cities").delete().eq("id", id);
  if (error) return { ok: false, error: error.message };
  revalidateLocations();
  return { ok: true };
}
