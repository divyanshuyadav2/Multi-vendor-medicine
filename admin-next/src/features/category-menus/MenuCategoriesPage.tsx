"use client";

import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Checkbox } from "@/shared/ui/Checkbox";
import { Loader } from "@/shared/ui/Loader";
import {
  fetchMenuCategories,
  MENU_CATEGORIES_KEY,
  MENUS,
  saveMenuCategories,
  type MenuKind,
} from "./api";

/**
 * Pick which categories the storefront shows in one of its menus. Angular had two copies of this screen
 * (dropdown and sidebar) that differed only in the title, the heading and one number; here it is one.
 */
export function MenuCategoriesPage({ kind }: { kind: MenuKind }) {
  const menu = MENUS[kind];
  const categories = useQuery({
    queryKey: [MENU_CATEGORIES_KEY, kind],
    queryFn: ({ signal }) => fetchMenuCategories(kind, signal),
  });
  // What the admin has ticked since loading; until then, what the server says.
  const [edited, setEdited] = useState<Set<number> | null>(null);
  const ticked = edited ?? new Set((categories.data ?? []).filter((c) => c.shown).map((c) => c.id));

  const save = useApiMutation({
    run: saveMenuCategories,
    refresh: [[MENU_CATEGORIES_KEY, kind]],
    successMessage: "Categories updated successfully",
    feedback: "toast",
    onDone: () => setEdited(null),
  });

  const toggle = (id: number, on: boolean) => {
    const next = new Set(ticked);
    if (on) next.add(id);
    else next.delete(id);
    setEdited(next);
  };

  return (
    <>
      {(categories.isPending || save.isPending) && <Loader />}
      <PageTitle
        title={menu.title}
        breadcrumbs={[{ label: "Category Management" }, { label: menu.title, active: true }]}
      />
      <Card>
        <CardBody>
          <h2 className="mb-4 text-base">{menu.heading}</h2>
          {categories.isSuccess && categories.data.length === 0 && (
            <p className="text-muted">No Category created yet</p>
          )}
          <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
            {(categories.data ?? []).map((c) => (
              <Checkbox
                key={c.id}
                label={<span className="capitalize">{c.name}</span>}
                checked={ticked.has(c.id)}
                onChange={(e) => toggle(c.id, e.target.checked)}
              />
            ))}
          </div>
          <div className="mt-6 flex justify-center">
            <Button
              variant="navy"
              disabled={save.isPending || categories.isPending}
              onClick={() =>
                ticked.size === 0
                  ? notify.toast.error("Please select atleast 1 category")
                  : save.mutate({ kind, ids: [...ticked] })
              }
            >
              Save Changes
            </Button>
          </div>
        </CardBody>
      </Card>
    </>
  );
}
