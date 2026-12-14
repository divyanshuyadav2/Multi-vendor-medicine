import type { ModulePermission } from "./types";

/** Port of Angular `AuthService.checkpermission`: true only if the module and action exist and are checked. */
export function hasPermission(
  permissions: ModulePermission[] | null | undefined,
  module: string,
  action: string,
): boolean {
  const entry = permissions?.find((p) => p.name === module);
  return entry?.permission?.some((p) => p.name === action && p.is_checked) ?? false;
}
