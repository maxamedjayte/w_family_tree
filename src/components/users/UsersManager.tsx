"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Table,
  TableBody,
  TableCell,
  TableHeader,
  TableRow,
} from "@/components/ui/table";
import Button from "@/components/ui/button/Button";
import Label from "@/components/form/Label";
import { PlusIcon } from "@/icons";
import {
  createUser,
  updateUserRole,
  setUserActive,
  deleteUser,
} from "@/app/(admin)/users/actions";
import { ROLE_LABELS, type AppUser, type UserRole } from "@/lib/types";

const fieldClass =
  "h-11 w-full rounded-lg border border-gray-300 bg-transparent px-4 py-2.5 text-sm text-gray-800 focus:border-brand-300 focus:outline-hidden focus:ring-3 focus:ring-brand-500/10 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90";

export default function UsersManager({
  users,
  myRole,
  myId,
}: {
  users: AppUser[];
  myRole: "super_admin" | "admin";
  myId: string;
}) {
  const router = useRouter();
  const [isPending, startTransition] = useTransition();
  const [error, setError] = useState<string | null>(null);
  const [showForm, setShowForm] = useState(false);

  const roleOptions: UserRole[] =
    myRole === "super_admin"
      ? ["super_admin", "admin", "finance", "member"]
      : ["admin", "finance", "member"];

  // create form state
  const [email, setEmail] = useState("");
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
  const [password, setPassword] = useState("");
  const [role, setRole] = useState<UserRole>("member");

  function handleCreate(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await createUser({
        email,
        full_name: fullName,
        phone,
        password,
        role,
      });
      if (!res.ok) {
        setError(res.error);
        return;
      }
      setEmail("");
      setFullName("");
      setPhone("");
      setPassword("");
      setRole("member");
      setShowForm(false);
      router.refresh();
    });
  }

  function changeRole(id: string, r: UserRole) {
    setError(null);
    startTransition(async () => {
      const res = await updateUserRole(id, r);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  function toggleActive(id: string, next: boolean) {
    setError(null);
    startTransition(async () => {
      const res = await setUserActive(id, next);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  function removeUser(id: string, name: string) {
    if (!confirm(`Delete user "${name}"? This cannot be undone.`)) return;
    setError(null);
    startTransition(async () => {
      const res = await deleteUser(id);
      if (!res.ok) setError(res.error);
      else router.refresh();
    });
  }

  return (
    <div>
      <div className="mb-4 flex items-center justify-between">
        <p className="text-sm text-gray-500">{users.length} user(s)</p>
        <button
          onClick={() => setShowForm((s) => !s)}
          className="inline-flex items-center gap-2 rounded-lg bg-brand-500 px-4 py-2.5 text-sm font-medium text-white hover:bg-brand-600"
        >
          <PlusIcon />
          Add User
        </button>
      </div>

      {error && (
        <div className="mb-4 rounded-lg border border-error-200 bg-error-50 px-4 py-3 text-sm text-error-600 dark:border-error-500/30 dark:bg-error-500/10 dark:text-error-400">
          {error}
        </div>
      )}

      {showForm && (
        <form
          onSubmit={handleCreate}
          className="mb-6 rounded-2xl border border-gray-200 bg-white p-6 dark:border-gray-800 dark:bg-white/[0.03]"
        >
          <h3 className="mb-4 text-base font-medium text-gray-800 dark:text-white/90">
            New User
          </h3>
          <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
            <div>
              <Label>Full Name</Label>
              <input
                className={fieldClass}
                value={fullName}
                onChange={(e) => setFullName(e.target.value)}
                placeholder="Jane Doe"
              />
            </div>
            <div>
              <Label>Email</Label>
              <input
                type="email"
                className={fieldClass}
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                placeholder="jane@example.com"
              />
            </div>
            <div>
              <Label>Phone</Label>
              <input
                className={fieldClass}
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                placeholder="2526…"
              />
            </div>
            <div>
              <Label>Password</Label>
              <input
                type="text"
                className={fieldClass}
                value={password}
                onChange={(e) => setPassword(e.target.value)}
                placeholder="At least 6 characters"
              />
            </div>
            <div>
              <Label>Role</Label>
              <select
                className={fieldClass}
                value={role}
                onChange={(e) => setRole(e.target.value as UserRole)}
              >
                {roleOptions.map((r) => (
                  <option key={r} value={r}>
                    {ROLE_LABELS[r]}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-5">
            <Button size="sm" disabled={isPending}>
              {isPending ? "Creating…" : "Create User"}
            </Button>
          </div>
        </form>
      )}

      <div className="overflow-x-auto rounded-2xl border border-gray-200 bg-white dark:border-gray-800 dark:bg-white/[0.03]">
        <Table>
          <TableHeader className="border-b border-gray-200 bg-gray-50 dark:border-gray-800 dark:bg-white/[0.02]">
            <TableRow>
              {["Name", "Email", "Phone", "Role", "Status", ""].map((h) => (
                <TableCell
                  key={h}
                  isHeader
                  className="px-5 py-3 text-left text-xs font-medium uppercase text-gray-500 dark:text-gray-400"
                >
                  {h}
                </TableCell>
              ))}
            </TableRow>
          </TableHeader>
          <TableBody className="divide-y divide-gray-100 dark:divide-gray-800">
            {users.map((u) => {
              const isSelf = u.id === myId;
              // Admins cannot modify super admins.
              const locked = u.role === "super_admin" && myRole !== "super_admin";
              return (
                <TableRow key={u.id}>
                  <TableCell className="px-5 py-4 text-sm font-medium text-gray-800 dark:text-white/90">
                    {u.full_name ?? "—"} {isSelf && <span className="text-xs text-gray-400">(you)</span>}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {u.email}
                  </TableCell>
                  <TableCell className="px-5 py-4 text-sm text-gray-600 dark:text-gray-400">
                    {u.phone ?? "—"}
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <select
                      value={u.role}
                      disabled={locked || isPending}
                      onChange={(e) => changeRole(u.id, e.target.value as UserRole)}
                      className="h-9 rounded-lg border border-gray-300 bg-transparent px-3 text-sm text-gray-700 disabled:opacity-50 dark:border-gray-700 dark:bg-gray-900 dark:text-white/90"
                    >
                      {roleOptions.map((r) => (
                        <option key={r} value={r}>
                          {ROLE_LABELS[r]}
                        </option>
                      ))}
                      {locked && <option value="super_admin">Super Admin</option>}
                    </select>
                  </TableCell>
                  <TableCell className="px-5 py-4">
                    <span
                      className={`rounded-full px-2.5 py-0.5 text-xs font-medium ${
                        u.is_active
                          ? "bg-success-50 text-success-600 dark:bg-success-500/15 dark:text-success-400"
                          : "bg-error-50 text-error-600 dark:bg-error-500/15 dark:text-error-400"
                      }`}
                    >
                      {u.is_active ? "Active" : "Inactive"}
                    </span>
                  </TableCell>
                  <TableCell className="px-5 py-4 text-right text-sm">
                    {!locked && !isSelf && (
                      <div className="flex justify-end gap-3">
                        <button
                          onClick={() => toggleActive(u.id, !u.is_active)}
                          disabled={isPending}
                          className="text-gray-500 hover:underline disabled:opacity-50"
                        >
                          {u.is_active ? "Deactivate" : "Activate"}
                        </button>
                        {myRole === "super_admin" && (
                          <button
                            onClick={() => removeUser(u.id, u.full_name ?? u.email ?? "")}
                            disabled={isPending}
                            className="text-error-500 hover:underline disabled:opacity-50"
                          >
                            Delete
                          </button>
                        )}
                      </div>
                    )}
                  </TableCell>
                </TableRow>
              );
            })}
          </TableBody>
        </Table>
      </div>
    </div>
  );
}
