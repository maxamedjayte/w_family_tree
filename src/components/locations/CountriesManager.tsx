"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import Button from "@/components/ui/button/Button";
import Label from "@/components/form/Label";
import { Table, TableBody, TableCell, TableHeader, TableRow } from "@/components/ui/table";
import { createCountry, deleteCountry } from "@/app/(admin)/locations/actions";
import type { Country } from "@/lib/types";

const fieldClass =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default function CountriesManager({
  countries,
  personCounts,
}: {
  countries: Country[];
  personCounts: Record<string, number>;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [name, setName] = useState("");
  const [code, setCode] = useState("");

  function add(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createCountry(name, code);
      if (!res.ok) return setError(res.error);
      setName("");
      setCode("");
      router.refresh();
    });
  }

  function remove(id: string, n: string) {
    if (!confirm(`Delete "${n}"? Its regions and cities will also be removed.`)) return;
    startTransition(async () => {
      const res = await deleteCountry(id);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
          {error}
        </div>
      )}

      <form onSubmit={add} className="flex flex-wrap items-end gap-3">
        <div className="min-w-[200px] flex-1">
          <Label>Country name</Label>
          <input className={fieldClass} value={name} onChange={(e) => setName(e.target.value)} placeholder="e.g. Somalia" />
        </div>
        <div className="w-28">
          <Label>Code</Label>
          <input className={fieldClass} value={code} onChange={(e) => setCode(e.target.value)} placeholder="SO" />
        </div>
        <Button size="sm" disabled={isPending}>Add Country</Button>
      </form>

      <div className="overflow-x-auto rounded-2xl border border-gray-200 dark:border-gray-800">
        <Table>
          <TableHeader className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]">
            <TableRow>
              {["Country", "Code", "People", ""].map((h) => (
                <TableCell key={h} isHeader className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400">
                  {h}
                </TableCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {countries.map((c) => (
              <TableRow key={c.id}>
                <TableCell className="px-5 py-4 text-sm font-medium text-gray-800 dark:text-white/90">{c.name}</TableCell>
                <TableCell className="px-5 py-4 text-sm text-gray-500">{c.code ?? "—"}</TableCell>
                <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">{personCounts[c.id] ?? 0}</TableCell>
                <TableCell className="px-5 py-4 text-right">
                  <button onClick={() => remove(c.id, c.name)} disabled={isPending} className="text-sm text-error-500 hover:underline disabled:opacity-50">
                    Delete
                  </button>
                </TableCell>
              </TableRow>
            ))}
            {countries.length === 0 && (
              <TableRow>
                <TableCell className="px-5 py-8 text-center text-sm text-gray-400">No countries yet.</TableCell>
              </TableRow>
            )}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
