"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Label from "@/components/form/Label";
import Button from "@/components/ui/button/Button";
import { useCurrentUser } from "@/context/UserContext";
import { EDUCATION_LEVELS, type WorkExperience, type Education } from "@/lib/types";
import {
  addWorkExperience,
  deleteWorkExperience,
  addEducation,
  deleteEducation,
} from "@/app/(admin)/persons/work-education-actions";

const fieldClass =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

function fmt(d: string | null) {
  return d ? new Date(d).toLocaleDateString() : "";
}
function period(from: string | null, to: string | null, present: boolean) {
  const f = fmt(from) || "?";
  const t = present ? "Present" : fmt(to) || "?";
  return `${f} — ${t}`;
}

function Card({
  title,
  subtitle,
  meta,
  onDelete,
  canEdit,
  pending,
}: {
  title: string;
  subtitle: string;
  meta: string;
  onDelete: () => void;
  canEdit: boolean;
  pending: boolean;
}) {
  return (
    <div className="flex items-start justify-between gap-3 rounded-lg border border-gray-200 p-4 dark:border-gray-800">
      <div>
        <p className="text-sm font-medium text-gray-800 dark:text-white/90">{title}</p>
        {subtitle && <p className="text-sm text-gray-600 dark:text-gray-400">{subtitle}</p>}
        <p className="mt-1 text-xs text-gray-400">{meta}</p>
      </div>
      {canEdit && (
        <button
          onClick={onDelete}
          disabled={pending}
          className="text-xs text-error-500 hover:underline disabled:opacity-50"
        >
          Remove
        </button>
      )}
    </div>
  );
}

// ============================ WORK ============================
export function WorkExperienceSection({
  personId,
  items,
}: {
  personId: string;
  items: WorkExperience[];
}) {
  const router = useRouter();
  const { isAdmin } = useCurrentUser();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState({
    company: "",
    position: "",
    work_place: "",
    country: "Somalia",
    city: "Mogadishu",
    from_date: "",
    to_date: "",
    present: false,
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await addWorkExperience(personId, f);
      if (!res.ok) return setError(res.error);
      setF({ company: "", position: "", work_place: "", country: "Somalia", city: "Mogadishu", from_date: "", to_date: "", present: false });
      setOpen(false);
      router.refresh();
    });
  }
  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteWorkExperience(id, personId);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
          Work Experience ({items.length})
        </h3>
        {isAdmin && (
          <button onClick={() => setOpen((o) => !o)} className="text-sm text-brand-500 hover:underline">
            {open ? "Cancel" : "+ Add"}
          </button>
        )}
      </div>

      {error && <p className="mb-3 text-sm text-error-500">{error}</p>}

      {open && (
        <form onSubmit={submit} className="mb-5 grid grid-cols-1 gap-4 rounded-lg border border-gray-100 p-4 dark:border-gray-800 md:grid-cols-2">
          <div><Label>Company</Label><input className={fieldClass} value={f.company} onChange={(e) => setF({ ...f, company: e.target.value })} /></div>
          <div><Label>Position</Label><input className={fieldClass} value={f.position} onChange={(e) => setF({ ...f, position: e.target.value })} /></div>
          <div><Label>Work Place</Label><input className={fieldClass} value={f.work_place} onChange={(e) => setF({ ...f, work_place: e.target.value })} /></div>
          <div><Label>Country</Label><input className={fieldClass} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></div>
          <div><Label>City</Label><input className={fieldClass} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
          <div><Label>From</Label><input type="date" className={fieldClass} value={f.from_date} onChange={(e) => setF({ ...f, from_date: e.target.value })} /></div>
          {!f.present && (
            <div><Label>To</Label><input type="date" className={fieldClass} value={f.to_date} onChange={(e) => setF({ ...f, to_date: e.target.value })} /></div>
          )}
          <label className="flex items-center gap-2 self-end text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" checked={f.present} onChange={(e) => setF({ ...f, present: e.target.checked })} />
            Currently working here
          </label>
          <div className="md:col-span-2"><Button size="sm" disabled={isPending}>{isPending ? "Saving…" : "Save"}</Button></div>
        </form>
      )}

      <div className="space-y-3">
        {items.length === 0 && <p className="text-sm text-gray-400">No work experience recorded.</p>}
        {items.map((w) => (
          <Card
            key={w.id}
            title={[w.position, w.company].filter(Boolean).join(" @ ") || "—"}
            subtitle={[w.work_place, [w.city, w.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
            meta={period(w.from_date, w.to_date, w.present)}
            onDelete={() => remove(w.id)}
            canEdit={isAdmin}
            pending={isPending}
          />
        ))}
      </div>
    </div>
  );
}

// ============================ EDUCATION ============================
export function EducationSection({
  personId,
  items,
}: {
  personId: string;
  items: Education[];
}) {
  const router = useRouter();
  const { isAdmin } = useCurrentUser();
  const [isPending, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [f, setF] = useState({
    level: "",
    education_place: "",
    country: "Somalia",
    city: "Mogadishu",
    from_date: "",
    to_date: "",
    present: false,
  });

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await addEducation(personId, f);
      if (!res.ok) return setError(res.error);
      setF({ level: "", education_place: "", country: "Somalia", city: "Mogadishu", from_date: "", to_date: "", present: false });
      setOpen(false);
      router.refresh();
    });
  }
  function remove(id: string) {
    startTransition(async () => {
      const res = await deleteEducation(id, personId);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]">
      <div className="mb-4 flex items-center justify-between">
        <h3 className="text-base font-medium text-gray-800 dark:text-white/90">
          Education ({items.length})
        </h3>
        {isAdmin && (
          <button onClick={() => setOpen((o) => !o)} className="text-sm text-brand-500 hover:underline">
            {open ? "Cancel" : "+ Add"}
          </button>
        )}
      </div>

      {error && <p className="mb-3 text-sm text-error-500">{error}</p>}

      {open && (
        <form onSubmit={submit} className="mb-5 grid grid-cols-1 gap-4 rounded-lg border border-gray-100 p-4 dark:border-gray-800 md:grid-cols-2">
          <div>
            <Label>Level</Label>
            <select className={fieldClass} value={f.level} onChange={(e) => setF({ ...f, level: e.target.value })}>
              <option value="">Select level</option>
              {EDUCATION_LEVELS.map((l) => (
                <option key={l} value={l}>{l}</option>
              ))}
            </select>
          </div>
          <div><Label>Education Place</Label><input className={fieldClass} value={f.education_place} onChange={(e) => setF({ ...f, education_place: e.target.value })} /></div>
          <div><Label>Country</Label><input className={fieldClass} value={f.country} onChange={(e) => setF({ ...f, country: e.target.value })} /></div>
          <div><Label>City</Label><input className={fieldClass} value={f.city} onChange={(e) => setF({ ...f, city: e.target.value })} /></div>
          <div><Label>From</Label><input type="date" className={fieldClass} value={f.from_date} onChange={(e) => setF({ ...f, from_date: e.target.value })} /></div>
          {!f.present && (
            <div><Label>To</Label><input type="date" className={fieldClass} value={f.to_date} onChange={(e) => setF({ ...f, to_date: e.target.value })} /></div>
          )}
          <label className="flex items-center gap-2 self-end text-sm text-gray-700 dark:text-gray-300">
            <input type="checkbox" checked={f.present} onChange={(e) => setF({ ...f, present: e.target.checked })} />
            Currently studying
          </label>
          <div className="md:col-span-2"><Button size="sm" disabled={isPending}>{isPending ? "Saving…" : "Save"}</Button></div>
        </form>
      )}

      <div className="space-y-3">
        {items.length === 0 && <p className="text-sm text-gray-400">No education recorded.</p>}
        {items.map((ed) => (
          <Card
            key={ed.id}
            title={ed.level || "—"}
            subtitle={[ed.education_place, [ed.city, ed.country].filter(Boolean).join(", ")].filter(Boolean).join(" · ")}
            meta={period(ed.from_date, ed.to_date, ed.present)}
            onDelete={() => remove(ed.id)}
            canEdit={isAdmin}
            pending={isPending}
          />
        ))}
      </div>
    </div>
  );
}
