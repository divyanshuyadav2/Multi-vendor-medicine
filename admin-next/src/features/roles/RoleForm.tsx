"use client";

import { useQuery } from "@tanstack/react-query";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { Field } from "@/shared/forms/Field";
import { fetchPermissionTemplate, fetchRole, ROLES_KEY, saveRole } from "./api";
import { hasAnyPermission, mergeWithTemplate, toggleAction, toggleModule } from "./permissionLogic";
import type { PermissionModule } from "./types";

/** Add (no id) or edit (with id) a role: its name and the permissions it grants. */
export function RoleForm({ roleId }: { roleId?: number }) {
  const router = useRouter();
  const editing = roleId !== undefined;
  const template = useQuery({
    queryKey: [ROLES_KEY, "template"],
    queryFn: ({ signal }) => fetchPermissionTemplate(signal),
  });
  const existing = useQuery({
    queryKey: [ROLES_KEY, "one", roleId],
    queryFn: ({ signal }) => fetchRole(roleId!, signal),
    enabled: editing,
  });
  // What the admin typed and ticked; until they touch something, the saved role (or the empty template) is shown.
  const [name, setName] = useState<string | null>(null);
  const [edited, setEdited] = useState<PermissionModule[] | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const base = template.data
    ? existing.data
      ? mergeWithTemplate(template.data, existing.data.permission)
      : template.data
    : [];
  const modules = edited ?? base;
  const shownName = name ?? existing.data?.name ?? "";

  const save = useApiMutation({
    run: saveRole,
    refresh: [[ROLES_KEY]],
    onDone: () => router.push("/role-management/role-list"),
  });

  function onSubmit(e: React.FormEvent) {
    e.preventDefault();
    setSubmitted(true);
    if (!shownName.trim()) return;
    if (!hasAnyPermission(modules)) return notify.error("Please select at least one permission");
    save.mutate({ id: roleId, name: shownName.trim(), permission: modules });
  }

  // A role the user did not create can be looked at but not changed (the server refuses the change too).
  const readOnly = editing && existing.data?.editable === false;
  const title = !editing ? "Add New Role" : readOnly ? "View Role" : "Edit Role";
  return (
    <>
      {(save.isPending || template.isPending || (editing && existing.isPending)) && <Loader />}
      <PageTitle
        title={title}
        breadcrumbs={[
          { label: "Role Management", href: "/role-management/role-list" },
          { label: title, active: true },
        ]}
      />
      <Card>
        <CardBody>
          {editing && existing.isSuccess && !existing.data ? (
            <p role="alert" className="text-danger">
              This role was not found, or you cannot change it.
            </p>
          ) : (
            <form noValidate onSubmit={onSubmit} className="space-y-6">
              {readOnly && (
                <p
                  role="status"
                  className="rounded-md bg-surface-muted px-3 py-2 text-sm text-muted"
                >
                  You can only view this role. Only the person who created it, or an administrator,
                  can change it.
                </p>
              )}
              <fieldset disabled={readOnly} className="space-y-6">
                <Field
                  label="Role"
                  required
                  error={submitted && !shownName.trim() ? "Role name is required" : undefined}
                  className="max-w-xl"
                >
                  <Input
                    placeholder="Enter Role Name"
                    value={shownName}
                    onChange={(e) => setName(e.target.value)}
                  />
                </Field>
                <fieldset>
                  <legend className="mb-2 text-sm font-medium text-heading">Permissions</legend>
                  <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
                    {modules.map((module, i) => (
                      <div key={module.name}>
                        <Checkbox
                          className="font-medium"
                          label={module.name}
                          checked={Boolean(module.is_checked)} // old roles have modules without the flag: off, as the server reads them
                          onChange={(e) => setEdited(toggleModule(modules, i, e.target.checked))}
                        />
                        <ul className="mt-1 space-y-1 pl-6">
                          {module.permission.map((action, j) => (
                            <li key={action.name}>
                              <Checkbox
                                label={action.name}
                                aria-label={`${module.name} ${action.name}`}
                                checked={Boolean(action.is_checked)}
                                onChange={(e) =>
                                  setEdited(toggleAction(modules, i, j, e.target.checked))
                                }
                              />
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </fieldset>
              </fieldset>
              <div className="flex justify-end gap-3">
                <Button
                  type="button"
                  variant="secondary"
                  onClick={() => router.push("/role-management/role-list")}
                >
                  {readOnly ? "Back" : "Cancel"}
                </Button>
                {!readOnly && (
                  <Button
                    type="submit"
                    className="bg-[#153450] hover:bg-[#153450]/90"
                    disabled={save.isPending}
                  >
                    {editing ? "Update" : "Submit"}
                  </Button>
                )}
              </div>
            </form>
          )}
        </CardBody>
      </Card>
    </>
  );
}
