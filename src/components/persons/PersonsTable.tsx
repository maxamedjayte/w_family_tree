"use client";

import React, { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import { useCurrentUser } from "@/context/UserContext";
import { deletePerson } from "@/app/(admin)/persons/actions";
import type { Person } from "@/lib/types";

type Row = Pick<
  Person,
  | "id"
  | "person_type"
  | "first_name"
  | "full_name"
  | "gender"
  | "city"
  | "phone_number"
  | "birth_date"
  | "death_date"
> & { child_count: number };

export default function PersonsTable({ rows }: { rows: Row[] }) {
  const router = useRouter();
  const { isAdmin } = useCurrentUser();
  const [q, setQ] = useState("");
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);

  const filtered = useMemo(() => {
    const s = q.trim().toLowerCase();
    if (!s) return rows;
    return rows.filter((r) =>
      (r.full_name ?? r.first_name).toLowerCase().includes(s)
    );
  }, [rows, q]);

  function handleDelete(id: string, name: string) {
    if (!confirm(`Delete "${name}"? This cannot be undone.`)) return;
    setError(null);
    startTransition(async () => {
      const res = await deletePerson(id);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between gap-3">
        <input
          value={q}
          onChange={(e) => setQ(e.target.value)}
          placeholder="Search by name…"
          className="h-11 w-full max-w-xs rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
        />
        <span className="shrink-0 text-sm text-gray-500">
          {filtered.length} of {rows.length}
        </span>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
          {error}
        </div>
      )}

      <div className="overflow-x-auto rounded-xl border border-gray-200 dark:border-gray-800">
        <Table>
          <TableHeader className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]">
            <TableRow>
              {["Name", "Type", "Gender", "Children", "City", "Phone", ""].map(
                (h) => (
                  <TableCell
                    key={h}
                    isHeader
                    className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400"
                  >
                    {h}
                  </TableCell>
                )
              )}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {filtered.map((r) => (
              <TableRow key={r.id} className="hover:bg-gray-50 dark:hover:bg-white/[0.02]">
                <TableCell className="px-5 py-4">
                  <Link
                    href={`/persons/${r.id}`}
                    className="font-medium text-gray-800 hover:text-brand-500 dark:text-white/90"
                  >
                    {r.full_name ?? r.first_name}
                  </Link>
                </TableCell>
                <TableCell className="px-5 py-4">
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                      r.person_type === "ROOT"
                        ? "bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400"
                        : "bg-gray-100 text-gray-600 dark:bg-white/5 dark:text-gray-400"
                    }`}
                  >
                    {r.person_type}
                  </span>
                </TableCell>
                <TableCell className="px-5 py-4 text-sm capitalize text-gray-600 dark:text-gray-400">
                  {r.gender ?? "—"}
                </TableCell>
                <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {r.child_count}
                </TableCell>
                <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {r.city ?? "—"}
                </TableCell>
                <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                  {r.phone_number ?? "—"}
                </TableCell>
                <TableCell className="px-5 py-4 text-right">
                  {isAdmin && (
                    <div className="flex justify-end gap-2 text-sm">
                      <Link
                        href={`/persons/${r.id}/edit`}
                        className="text-brand-500 hover:underline"
                      >
                        Edit
                      </Link>
                      <button
                        onClick={() =>
                          handleDelete(r.id, r.full_name ?? r.first_name)
                        }
                        disabled={isPending}
                        className="text-error-500 hover:underline disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </div>
                  )}
                </TableCell>
              </TableRow>
            ))}
            {filtered.length === 0 && (
              <TableRow>
                <TableCell className="px-5 py-10 text-center text-sm text-gray-400">
                  No persons found.
                </TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
