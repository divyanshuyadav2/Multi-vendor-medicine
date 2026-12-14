import type { StaffMember } from "@/features/staff/types";

export const staffName = (m: Pick<StaffMember, "first_name" | "last_name" | "email">) =>
  `${m.first_name ?? ""} ${m.last_name ?? ""}`.trim() || m.email;

export const staffPhone = (m: Pick<StaffMember, "calling_code" | "mobile">) =>
  m.mobile ? `${m.calling_code ?? ""} ${m.mobile}`.trim() : "-";

/** The staff whose name, position, email or phone holds every word typed (so "QA Tester" and "staff yopmail" work). */
export function filterStaff(list: StaffMember[], keyword: string): StaffMember[] {
  const words = keyword.toLowerCase().split(/\s+/).filter(Boolean);
  if (words.length === 0) return list;
  return list.filter((m) => {
    const haystack = [staffName(m), m.employee_position_name, m.email, m.mobile, m.calling_code]
      .join(" ")
      .toLowerCase();
    return words.every((w) => haystack.includes(w));
  });
}

/** The ids with `ids` all switched on (or all off), keeping whatever was chosen outside `ids` (a search narrows the list). */
export function toggleAll(selected: number[], ids: number[], on: boolean): number[] {
  const rest = selected.filter((id) => !ids.includes(id));
  return on ? [...rest, ...ids] : rest;
}
