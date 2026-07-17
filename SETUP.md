# Family Tree Management System — Setup

Built on the TailAdmin Next.js template (Next 16 · React 19 · Tailwind v4) with **Supabase** for auth, database, and storage.

## 1. Prerequisites

- Node 18+ (tested on v22)
- A Supabase project. `.env.local` already contains the URL and keys you provided.

> ⚠️ **DNS note:** During setup the Supabase host `vtqiuliucvxlpxopdaxm.supabase.co` did **not resolve** from this machine (Fortinet DNS returned "Non-existent domain"), while `supabase.com` and `google.com` resolved fine. Before anything works, confirm:
> 1. The Supabase project actually exists and is **not paused** (Supabase dashboard → your project).
> 2. This machine's network/DNS is not blocking `*.supabase.co` (try `nslookup vtqiuliucvxlpxopdaxm.supabase.co`; if it fails but the project exists, it's a corporate DNS/VPN filter).

## 2. Apply the database schema

Open the Supabase dashboard → **SQL Editor** → paste the entire contents of
[`supabase/schema.sql`](supabase/schema.sql) → **Run**.

This creates:

- `app_users` — **login accounts** with roles `super_admin | admin | finance | member` (1:1 with Supabase Auth)
- `persons` — the **family tree** (Person Profiles), fully separate from login users
- Auto-user trigger on signup, RLS policies, and the `person-photos` storage bucket.

> **Why two tables?** `app_users` = people who can log in (a handful). `persons` = family members in the tree (possibly thousands, most with no login). They are different things, so they are different tables.

### To reset first (clear old tables)

If the project has leftover tables, run [`supabase/reset.sql`](supabase/reset.sql) first, then `schema.sql`.

## 3. Create your first Super Admin

**Option A — pure SQL (recommended, no Node needed):** run [`supabase/seed_admin.sql`](supabase/seed_admin.sql) in the SQL Editor. It creates **Mohamed Nur** (`mohamedjayte16@gmail.com` / `maxamed123`, phone `252616981411`) as `super_admin`.

**Option B — Node script** (needs the machine to reach Supabase):
```bash
node supabase/seed.mjs "you@example.com" "YourPassword123" "Your Name" "2526..."
```

All other users are created **inside the app** (Users page) — there is no public sign-up.

## 4. Run the app

```bash
npm run dev
```

Open http://localhost:3000 → you'll be redirected to `/signin`. Log in with the super admin.

## Roles & permissions

| Role         | Persons (family tree)      | Users management |
|--------------|----------------------------|------------------|
| super_admin  | full CRUD                  | full, incl. delete & manage other admins |
| admin        | full CRUD                  | create/edit users (cannot touch super admins) |
| finance      | read-only *(module TBD)*   | none |
| member       | read-only                  | none |

RLS enforces this at the database level (via the `app_users.role` column); the UI hides actions accordingly.

## The naming logic (Somali patronymic)

- Each **PERSON** stores only their own `first_name` + a `parent_id`.
- When you pick a parent, `last_name` auto-fills to the **parent's own two names**
  (parent's first name + grandfather's first name).
- The displayed **Full Name** is the 3-name form `first_name + last_name`
  (e.g. `Mohamed Nur Hashi`) — shown as a disabled field in the form.
- A **ROOT** person (the origin of a line) has no parent; you type its
  `first_name` and `last_name` (the father's name) manually, e.g. `Warsame` + `Abdi`.

## Project structure

```
src/
  lib/supabase/        client.ts · server.ts · admin.ts · middleware.ts
  lib/persons/naming.ts   the patronymic name helpers
  context/UserContext.tsx current profile + role + signOut
  app/(admin)/
    page.tsx            dashboard
    persons/            list · new · [id] · [id]/edit · actions.ts
    users/              list + manager · actions.ts   (admin only)
    tree/               collapsible family tree view
  components/persons/   PersonForm · PersonsTable · TreeView
  components/users/     UsersManager
supabase/schema.sql     run once in the SQL editor
supabase/seed.mjs       create the first super admin
```
