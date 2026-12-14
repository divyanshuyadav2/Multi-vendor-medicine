import { http } from "@/core/auth";
import { legacyListFetcher } from "@/shared/list/legacyList";
import type { ComboboxOption } from "@/shared/ui/Combobox";
import type { PermissionModule, Role } from "./types";

/** Query key shared by the list and the form, so saving refreshes the list. */
export const ROLES_KEY = "roles";

const ENDPOINT = {
  list: "roles",
  template: "permission",
  create: "role/create",
  update: (id: number) => `role/update/${id}`,
  remove: (id: number) => `role/delete/${id}`,
} as const;

interface Envelope {
  status: boolean;
  message?: string;
}

/** The Role List. `system: 1` also brings the built-in roles for an admin (view only); the server ignores it for anyone else. */
export const fetchRoles = legacyListFetcher<Role>(ENDPOINT.list, {
  recordsKey: "Roles",
  extra: { system: 1 },
});

export async function fetchRole(id: number, signal?: AbortSignal): Promise<Role | null> {
  const res = await http.get<{ Roles?: Role[] }>(`${ENDPOINT.list}/${id}`, {
    params: { system: 1 }, // a built-in role can be opened to look at (an admin only)
    signal,
  });
  return res.Roles?.[0] ?? null;
}

/** The checkboxes a new role starts from. Which modules appear depends on who is signed in. */
export async function fetchPermissionTemplate(signal?: AbortSignal) {
  const res = await http.get<{ records?: PermissionModule[] }>(ENDPOINT.template, { signal });
  return res.records ?? [];
}

export const saveRole = ({
  id,
  name,
  permission,
}: {
  id?: number;
  name: string;
  permission: PermissionModule[];
}) => http.post<Envelope>(id ? ENDPOINT.update(id) : ENDPOINT.create, { name, permission });

export const deleteRole = (id: number) => http.delete<Envelope>(ENDPOINT.remove(id));

export const ROLE_CHOICES_KEY = "role-choices";

/** Every role the signed-in user can hand out, as options for a searchable select. Several roles share a name, so the
 * creator tells them apart. Used where a role is given to someone (a vendor, a staff member, a sub admin). */
export async function fetchRoleChoices(signal?: AbortSignal): Promise<ComboboxOption[]> {
  const res = await http.get<{ Roles?: Role[] }>(ENDPOINT.list, {
    params: { is_limit: 0 },
    signal,
  });
  return (res.Roles ?? []).map((r) => ({
    value: String(r.id),
    label: r.name,
    hint: r.guard_name ? `Created by ${r.guard_name}` : undefined,
  }));
}
