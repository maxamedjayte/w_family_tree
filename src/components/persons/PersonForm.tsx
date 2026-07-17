"use client";

import React, { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import SearchableSelect from "@/components/ui/SearchableSelect";
import { createClient } from "@/lib/supabase/client";
import { childLastName, displayName } from "@/lib/persons/naming";
import { createPerson, updatePerson, type PersonInput } from "@/app/(admin)/persons/actions";
import {
  EMPLOYMENT_LABELS,
  MARITAL_LABELS,
  type Person,
  type PersonType,
  type Gender,
  type EmploymentStatus,
  type MaritalStatus,
  type Country,
  type Region,
  type City,
} from "@/lib/types";

export interface ParentOption {
  id: string;
  first_name: string;
  last_name: string | null;
  full_name: string | null;
}

const fieldClass =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 shadow-theme-xs placeholder:text-gray-400 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

const disabledClass =
  "h-11 w-full rounded-lg border border-gray-300 bg-gray-100 px-4 py-2.5 text-sm text-gray-500 cursor-not-allowed dark:border-gray-700 dark:bg-gray-800 dark:text-gray-400";

export default function PersonForm({
  parents,
  countries,
  regions,
  cities,
  initial,
  defaultParentId = null,
}: {
  parents: ParentOption[];
  countries: Country[];
  regions: Region[];
  cities: City[];
  initial?: Person;
  defaultParentId?: string | null;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const [personType, setPersonType] = useState<PersonType>(
    initial?.person_type ?? "PERSON"
  );
  const [parentId, setParentId] = useState<string | null>(
    initial?.parent_id ?? defaultParentId
  );
  const [firstName, setFirstName] = useState(initial?.first_name ?? "");
  const [rootLastName, setRootLastName] = useState(
    initial?.person_type === "ROOT" ? initial?.last_name ?? "" : ""
  );
  const [nickname, setNickname] = useState(initial?.nickname ?? "");
  const [title, setTitle] = useState(initial?.title ?? "");
  const [biography, setBiography] = useState(initial?.biography ?? "");
  const [gender, setGender] = useState<Gender | "">(initial?.gender ?? "");
  const [employment, setEmployment] = useState<EmploymentStatus | "">(
    initial?.employment_status ?? ""
  );
  const [marital, setMarital] = useState<MaritalStatus | "">(
    initial?.marital_status ?? ""
  );
  const [birthDate, setBirthDate] = useState(initial?.birth_date ?? "");
  // Alive unless a death date is on record.
  const [isAlive, setIsAlive] = useState(!initial?.death_date);
  const [deathDate, setDeathDate] = useState(initial?.death_date ?? "");
  const [countryId, setCountryId] = useState<string | null>(initial?.country_id ?? null);
  const [regionId, setRegionId] = useState<string | null>(initial?.region_id ?? null);
  const [cityId, setCityId] = useState<string | null>(initial?.city_id ?? null);
  const [address, setAddress] = useState(initial?.address ?? "");
  const [phone, setPhone] = useState(initial?.phone_number ?? "");
  const [photo, setPhoto] = useState<string | null>(initial?.profile_photo ?? null);
  const [uploading, setUploading] = useState(false);

  const regionOptions = useMemo(
    () =>
      regions
        .filter((r) => !countryId || r.country_id === countryId)
        .map((r) => ({ value: r.id, label: r.name })),
    [regions, countryId]
  );
  const cityOptions = useMemo(
    () =>
      cities
        .filter((c) => !regionId || c.region_id === regionId)
        .map((c) => ({ value: c.id, label: c.name })),
    [cities, regionId]
  );

  const parentOptions = useMemo(
    () =>
      parents.map((p) => ({
        value: p.id,
        label: p.full_name ?? p.first_name,
      })),
    [parents]
  );
  const selectedParent = useMemo(
    () => parents.find((p) => p.id === parentId) ?? null,
    [parents, parentId]
  );

  const derivedLastName = useMemo(() => {
    if (personType === "ROOT") return rootLastName.trim();
    if (!selectedParent) return "";
    return childLastName(selectedParent);
  }, [personType, rootLastName, selectedParent]);

  const derivedFullName = useMemo(
    () => displayName(firstName, derivedLastName),
    [firstName, derivedLastName]
  );

  async function handlePhoto(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    if (!file.type.startsWith("image/")) {
      setError("Please choose an image file.");
      return;
    }
    setUploading(true);
    setError(null);
    try {
      const supabase = createClient();
      const ext = (file.name.split(".").pop() || "jpg").toLowerCase();
      const path = `${Date.now()}-${Math.random().toString(36).slice(2)}.${ext}`;
      const { error: upErr } = await supabase.storage
        .from("person-photos")
        .upload(path, file, { upsert: true, contentType: file.type });
      if (upErr) {
        setError("Photo upload failed: " + upErr.message);
        return;
      }
      const { data } = supabase.storage.from("person-photos").getPublicUrl(path);
      setPhoto(data.publicUrl);
    } finally {
      setUploading(false);
    }
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);

    if (!firstName.trim()) {
      setError("First name is required.");
      return;
    }
    if (personType === "ROOT" && !rootLastName.trim()) {
      setError("Root person needs a last name (e.g. the father's name).");
      return;
    }
    if (personType === "PERSON" && !parentId) {
      setError("Please choose a parent for this person.");
      return;
    }

    const input: PersonInput = {
      person_type: personType,
      parent_id: personType === "ROOT" ? null : parentId,
      first_name: firstName,
      last_name: personType === "ROOT" ? rootLastName : null,
      nickname,
      title,
      biography,
      gender: gender || null,
      employment_status: employment || null,
      marital_status: marital || null,
      birth_date: birthDate,
      death_date: isAlive ? null : deathDate,
      country_id: countryId,
      region_id: regionId,
      city_id: cityId,
      address,
      phone_number: phone,
      profile_photo: photo,
    };

    startTransition(async () => {
      const res = initial
        ? await updatePerson(initial.id, input)
        : await createPerson(input);
      if (!res.ok) {
        setError(res.error);
        return;
      }
      router.push(`/persons/${res.id}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6">
      {error && (
        <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
          {error}
        </div>
      )}

      {/* Person type */}
      <div>
        <Label>Person Type</Label>
        <div className="flex gap-3">
          {(["ROOT", "PERSON"] as PersonType[]).map((t) => (
            <button
              type="button"
              key={t}
              onClick={() => setPersonType(t)}
              className={`flex-1 rounded-lg border px-4 py-3 text-sm font-medium transition ${
                personType === t
                  ? "border-brand-500 bg-brand-50 text-brand-600 dark:bg-brand-500/10 dark:text-brand-400"
                  : "border-gray-300 text-gray-600 hover:bg-gray-50 dark:border-gray-700 dark:text-gray-400 dark:hover:bg-white/5"
              }`}
            >
              {t === "ROOT" ? "🌳 Root (big parent)" : "👤 Person (has a parent)"}
            </button>
          ))}
        </div>
        <p className="mt-1.5 text-xs text-gray-500">
          {personType === "ROOT"
            ? "The origin of a family line. Enter the first name and the father's name manually."
            : "Belongs under a parent. Pick the parent — the last name is filled automatically."}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        {/* First name */}
        <div>
          <Label>
            First Name <span className="text-error-500">*</span>
          </Label>
          <input
            className={fieldClass}
            value={firstName}
            onChange={(e) => setFirstName(e.target.value)}
            placeholder="e.g. Mohamed"
          />
        </div>

        {/* Parent (PERSON) or manual last name (ROOT) */}
        {personType === "ROOT" ? (
          <div>
            <Label>
              Last Name (father&apos;s name){" "}
              <span className="text-error-500">*</span>
            </Label>
            <input
              className={fieldClass}
              value={rootLastName}
              onChange={(e) => setRootLastName(e.target.value)}
              placeholder="e.g. Abdi"
            />
          </div>
        ) : (
          <div>
            <Label>
              Parent <span className="text-error-500">*</span>
            </Label>
            <SearchableSelect
              options={parentOptions}
              value={parentId}
              onChange={setParentId}
              placeholder="Search and select a parent…"
              emptyText="No persons found — add a Root first"
            />
          </div>
        )}
      </div>

      {/* Auto full name preview */}
      <div>
        <Label>Full Name (auto)</Label>
        <input className={disabledClass} value={derivedFullName} disabled readOnly />
        <p className="mt-1.5 text-xs text-gray-500">
          Generated from the first name and the parent&apos;s name — the displayed
          3-name form.
        </p>
      </div>

      <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
        <div>
          <Label>Title</Label>
          <input
            className={fieldClass}
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Duke of Edinburgh, Engineer…"
          />
        </div>
        <div>
          <Label>Nickname</Label>
          <input
            className={fieldClass}
            value={nickname}
            onChange={(e) => setNickname(e.target.value)}
          />
        </div>
        <div>
          <Label>Gender</Label>
          <select
            className={fieldClass}
            value={gender}
            onChange={(e) => setGender(e.target.value as Gender | "")}
          >
            <option value="">Select gender</option>
            <option value="male">Male</option>
            <option value="female">Female</option>
          </select>
        </div>
        <div>
          <Label>Phone Number</Label>
          <input
            className={fieldClass}
            value={phone}
            onChange={(e) => setPhone(e.target.value)}
            placeholder="+252…"
          />
        </div>
        <div>
          <Label>Employment Status</Label>
          <select
            className={fieldClass}
            value={employment}
            onChange={(e) => setEmployment(e.target.value as EmploymentStatus | "")}
          >
            <option value="">Select status</option>
            {(Object.keys(EMPLOYMENT_LABELS) as EmploymentStatus[]).map((k) => (
              <option key={k} value={k}>
                {EMPLOYMENT_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Marital Status</Label>
          <select
            className={fieldClass}
            value={marital}
            onChange={(e) => setMarital(e.target.value as MaritalStatus | "")}
          >
            <option value="">Select status</option>
            {(Object.keys(MARITAL_LABELS) as MaritalStatus[]).map((k) => (
              <option key={k} value={k}>
                {MARITAL_LABELS[k]}
              </option>
            ))}
          </select>
        </div>
        <div>
          <Label>Birth Date</Label>
          <input
            type="date"
            className={fieldClass}
            value={birthDate ?? ""}
            onChange={(e) => setBirthDate(e.target.value)}
          />
        </div>
      </div>

      {/* Location: Country > Region > City */}
      <div>
        <h4 className="mb-3 text-sm font-semibold text-gray-700 dark:text-gray-300">
          Location
        </h4>
        <div className="grid grid-cols-1 gap-5 md:grid-cols-3">
          <div>
            <Label>Country</Label>
            <SearchableSelect
              options={countries.map((c) => ({ value: c.id, label: c.name }))}
              value={countryId}
              onChange={(v) => {
                setCountryId(v);
                setRegionId(null);
                setCityId(null);
              }}
              placeholder="Select country…"
            />
          </div>
          <div>
            <Label>Region</Label>
            <SearchableSelect
              options={regionOptions}
              value={regionId}
              onChange={(v) => {
                setRegionId(v);
                setCityId(null);
              }}
              placeholder="Select region…"
              emptyText="Pick a country first"
            />
          </div>
          <div>
            <Label>City</Label>
            <SearchableSelect
              options={cityOptions}
              value={cityId}
              onChange={setCityId}
              placeholder="Select city…"
              emptyText="Pick a region first"
            />
          </div>
        </div>
      </div>

      {/* Alive / death date */}
      <div>
        <div className="flex items-center justify-between rounded-lg border border-gray-200 px-4 py-3 dark:border-gray-800">
          <div>
            <span className="text-sm font-medium text-gray-800 dark:text-white/90">
              Is alive?
            </span>
            <p className="text-xs text-gray-500">
              Turn off to record a date of death.
            </p>
          </div>
          <button
            type="button"
            role="switch"
            aria-checked={isAlive}
            onClick={() => {
              setIsAlive((v) => {
                const next = !v;
                if (next) setDeathDate(""); // became alive -> clear death date
                return next;
              });
            }}
            className={`relative h-6 w-11 rounded-full transition ${
              isAlive ? "bg-success-500" : "bg-gray-300 dark:bg-gray-700"
            }`}
          >
            <span
              className={`absolute top-0.5 h-5 w-5 rounded-full bg-white transition ${
                isAlive ? "left-[22px]" : "left-0.5"
              }`}
            />
          </button>
        </div>

        {!isAlive && (
          <div className="mt-4">
            <Label>Death Date</Label>
            <input
              type="date"
              className={fieldClass}
              value={deathDate ?? ""}
              onChange={(e) => setDeathDate(e.target.value)}
            />
          </div>
        )}
      </div>

      <div>
        <Label>Address</Label>
        <textarea
          className="min-h-[80px] w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
          value={address}
          onChange={(e) => setAddress(e.target.value)}
          placeholder="Street / neighbourhood (entered manually)"
        />
      </div>

      <div>
        <Label>Biography</Label>
        <textarea
          className="min-h-[120px] w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
          value={biography}
          onChange={(e) => setBiography(e.target.value)}
          placeholder="Short life story, notes, achievements…"
        />
      </div>

      <div>
        <Label>Profile Photo</Label>
        <div className="flex items-center gap-4">
          {photo ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img
              src={photo}
              alt="Profile"
              className="h-16 w-16 rounded-full object-cover"
            />
          ) : (
            <div className="flex h-16 w-16 items-center justify-center rounded-full bg-gray-100 text-gray-400 dark:bg-gray-800">
              N/A
            </div>
          )}
          <div className="flex flex-col gap-1">
            <input
              type="file"
              accept="image/*"
              onChange={handlePhoto}
              disabled={uploading}
              className="text-sm text-gray-600 file:mr-3 file:rounded-lg file:border-0 file:bg-brand-500 file:px-4 file:py-2 file:text-sm file:font-medium file:text-white hover:file:bg-brand-600 dark:text-gray-400"
            />
            {uploading && <span className="text-xs text-brand-500">Uploading…</span>}
            {photo && !uploading && (
              <button
                type="button"
                onClick={() => setPhoto(null)}
                className="w-fit text-xs text-error-500 hover:underline"
              >
                Remove photo
              </button>
            )}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-3">
        <Button size="sm" disabled={isPending || uploading}>
          {isPending ? "Saving…" : initial ? "Update Person" : "Create Person"}
        </Button>
        <button
          type="button"
          onClick={() => router.back()}
          className="rounded-lg px-4 py-3 text-sm font-medium text-gray-600 hover:bg-gray-100 dark:text-gray-400 dark:hover:bg-white/5"
        >
          Cancel
        </button>
      </div>
    </form>
  );
}
