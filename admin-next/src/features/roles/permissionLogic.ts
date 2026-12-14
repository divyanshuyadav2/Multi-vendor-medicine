import type { PermissionModule } from "./types";

/** Switching a module on ticks every action under it, off clears them all (Angular `parentCheckbox`). */
export function toggleModule(
  modules: PermissionModule[],
  index: number,
  on: boolean,
): PermissionModule[] {
  return modules.map((m, i) =>
    i === index
      ? { ...m, is_checked: on, permission: m.permission.map((a) => ({ ...a, is_checked: on })) }
      : m,
  );
}

/** Ticking an action switches its module on; the module stays on while any of its actions is ticked. */
export function toggleAction(
  modules: PermissionModule[],
  moduleIndex: number,
  actionIndex: number,
  on: boolean,
): PermissionModule[] {
  return modules.map((m, i) => {
    if (i !== moduleIndex) return m;
    const permission = m.permission.map((a, j) =>
      j === actionIndex ? { ...a, is_checked: on } : a,
    );
    return { ...m, permission, is_checked: permission.some((a) => a.is_checked) };
  });
}

/**
 * The checkboxes to show for a role: the server's template (so a module added later appears), with the role's saved
 * ticks laid over it. Modules a role still carries from the past that the template no longer has are dropped.
 */
export function mergeWithTemplate(
  template: PermissionModule[],
  saved: PermissionModule[],
): PermissionModule[] {
  const byName = new Map(saved.map((m) => [m.name, m]));
  return template.map((module) => {
    const old = byName.get(module.name);
    if (!old) return module;
    const ticks = new Map(old.permission.map((a) => [a.name, a.is_checked]));
    return {
      ...module,
      is_checked: old.is_checked,
      permission: module.permission.map((a) => ({ ...a, is_checked: ticks.get(a.name) ?? false })),
    };
  });
}

/** True when at least one action somewhere is ticked: a role with nothing switched on would be useless. */
export const hasAnyPermission = (modules: PermissionModule[]) =>
  modules.some((m) => m.permission.some((a) => a.is_checked));
