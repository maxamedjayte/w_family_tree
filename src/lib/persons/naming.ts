/**
 * Somali patronymic naming helpers.
 *
 * A person stores only their own `first_name` plus a `last_name` that is
 * derived from their parent. The `last_name` equals the PARENT's OWN TWO
 * NAMES: parent.first_name + parent's father's first name.
 *
 * Example chain:  Warsame Abdi (ROOT) → Hashi → Nur → Mohamed
 *   ROOT Warsame:  first_name="Warsame", last_name="Abdi"        (entered manually)
 *   Hashi:         last_name = "Warsame" + "Abdi"  = "Warsame Abdi"
 *   Nur:           last_name = "Hashi"   + "Warsame" = "Hashi Warsame"
 *   Mohamed:       last_name = "Nur"     + "Hashi"  = "Nur Hashi"
 *
 * The displayed 3-name form is always `first_name + " " + last_name`
 *   Mohamed → "Mohamed Nur Hashi"
 */

export interface ParentLike {
  first_name: string;
  last_name?: string | null;
}

function firstToken(value?: string | null): string {
  return (value ?? "").trim().split(/\s+/)[0] ?? "";
}

/**
 * The last_name a child should receive, given its parent record.
 * = parent's first name + parent's father's first name.
 */
export function childLastName(parent: ParentLike): string {
  const grandFather = firstToken(parent.last_name);
  return [parent.first_name?.trim(), grandFather].filter(Boolean).join(" ").trim();
}

/**
 * The 3-name display value: first_name + last_name.
 */
export function displayName(
  firstName?: string | null,
  lastName?: string | null
): string {
  return [firstName?.trim(), lastName?.trim()].filter(Boolean).join(" ").trim();
}
