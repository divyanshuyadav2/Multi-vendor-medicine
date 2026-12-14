import { hasAnyPermission, mergeWithTemplate, toggleAction, toggleModule } from "./permissionLogic";
import type { PermissionModule } from "./types";

const mod = (name: string, ticks: boolean[] = [false, false]): PermissionModule => ({
  name,
  is_checked: ticks.some(Boolean),
  permission: ["VIEW", "ADD"].map((n, i) => ({ name: n, is_checked: ticks[i] ?? false })),
});

describe("permission checkboxes", () => {
  it("switching a module on ticks all its actions, off clears them", () => {
    const on = toggleModule([mod("Product"), mod("Store")], 0, true);
    expect(on[0]).toMatchObject({ is_checked: true });
    expect(on[0].permission.every((a) => a.is_checked)).toBe(true);
    expect(on[1].is_checked).toBe(false);
    const off = toggleModule(on, 0, false);
    expect(off[0].permission.some((a) => a.is_checked)).toBe(false);
  });

  it("ticking an action switches its module on, unticking the last one switches it off", () => {
    const one = toggleAction([mod("Product")], 0, 1, true);
    expect(one[0].is_checked).toBe(true);
    expect(one[0].permission.map((a) => a.is_checked)).toEqual([false, true]);
    const both = toggleAction(one, 0, 0, true);
    expect(toggleAction(both, 0, 1, false)[0].is_checked).toBe(true); // VIEW is still ticked
    expect(toggleAction(toggleAction(both, 0, 1, false), 0, 0, false)[0].is_checked).toBe(false);
  });

  it("does not change the list it was given", () => {
    const list = [mod("Product")];
    toggleModule(list, 0, true);
    expect(list[0].is_checked).toBe(false);
  });

  it("lays a role's ticks over the server template", () => {
    const template = [mod("Product"), mod("Store"), mod("Chat")];
    const saved = [mod("Product", [true, false]), mod("Gone", [true, true])];
    const merged = mergeWithTemplate(template, saved);
    expect(merged.map((m) => m.name)).toEqual(["Product", "Store", "Chat"]); // "Gone" is dropped
    expect(merged[0].permission.map((a) => a.is_checked)).toEqual([true, false]);
    expect(merged[1].is_checked).toBe(false);
  });

  it("knows when nothing is ticked", () => {
    expect(hasAnyPermission([mod("A"), mod("B")])).toBe(false);
    expect(hasAnyPermission([mod("A"), mod("B", [false, true])])).toBe(true);
  });
});
