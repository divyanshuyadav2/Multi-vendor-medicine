"use client";

import { useQuery } from "@tanstack/react-query";
import { useEffect, useState } from "react";
import { useFormContext, useWatch } from "react-hook-form";
import { Button } from "@/shared/ui/Button";
import { Combobox } from "@/shared/ui/Combobox";
import { Input } from "@/shared/ui/Input";
import { fetchChildren } from "@/features/categories/api";
import { PRODUCT_FORM_KEY, searchCategories } from "./formApi";
import type { ProductFormValues } from "./productSchema";

interface Level {
  options: { id: number; category_name: string }[];
  /** The chosen option's id as text, "" for none. */
  value: string;
}

/**
 * "Select Category": the old admin's cascading dropdowns (`app-multilevel-category`). The first one lists the top
 * level ("Parent Id"), each choice opens "Sub-Category(level-N)" with its children, and the category is taken once a
 * choice has no children under it. For a product that already has a category the chain is opened down its path.
 */
function CategoryCascade() {
  const { control, setValue } = useFormContext<ProductFormValues>();
  const category = useWatch({ control, name: "category" });
  const [levels, setLevels] = useState<Level[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    let live = true;
    (async () => {
      setLoading(true);
      try {
        const chain: Level[] = [];
        let parent: number | null = null;
        for (let depth = 0; ; depth++) {
          const options = await fetchChildren(parent);
          if (options.length === 0) break;
          const want = category?.path[depth];
          const hit = want ? options.find((o) => o.category_name === want) : undefined;
          chain.push({ options, value: hit ? String(hit.id) : "" });
          if (!hit) break;
          parent = hit.id;
        }
        if (live) setLevels(chain);
      } finally {
        if (live) setLoading(false);
      }
    })();
    return () => {
      live = false;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps -- only opens the chain once, for the product's own category
  }, []);

  /** The category is the deepest choice made so far: a parent can be taken as it is, or narrowed down further. */
  function take(chosen: Level[]) {
    const path = chosen
      .filter((l) => l.value)
      .map((l) => l.options.find((o) => String(o.id) === l.value)?.category_name ?? "");
    const last = chosen.filter((l) => l.value).at(-1);
    setValue(
      "category",
      last && path.length ? { id: Number(last.value), name: path[path.length - 1], path } : null,
      { shouldDirty: true },
    );
  }

  async function choose(depth: number, value: string) {
    const kept = levels.slice(0, depth + 1).map((l, i) => (i === depth ? { ...l, value } : l));
    setLevels(kept);
    take(kept);
    if (!value) return;
    setLoading(true);
    try {
      const children = await fetchChildren(Number(value));
      if (children.length > 0) setLevels([...kept, { options: children, value: "" }]);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="space-y-3">
      {levels.map((level, depth) => (
        <div key={depth} className="space-y-1">
          <label className="block text-sm font-medium text-heading">
            {depth === 0 ? "Parent Id" : `Sub-Category(level-${depth})`}
          </label>
          <Combobox
            aria-label={depth === 0 ? "Parent Id" : `Sub-Category(level-${depth})`}
            placeholder="Select Category"
            clearable
            options={level.options.map((o) => ({ value: String(o.id), label: o.category_name }))}
            value={level.value}
            onChange={(v) => void choose(depth, v)}
          />
        </div>
      ))}
      {loading && <p className="text-sm text-muted">Loading...</p>}
    </div>
  );
}

/** Step 2: search for the category the product belongs to and pick one. */
export function ProductCategoryStep({ onPicked }: { onPicked: () => void }) {
  const { control, setValue } = useFormContext<ProductFormValues>();
  const category = useWatch({ control, name: "category" });
  const [typed, setTyped] = useState("");
  const [searched, setSearched] = useState("");
  const results = useQuery({
    queryKey: [PRODUCT_FORM_KEY, "category-search", searched],
    queryFn: ({ signal }) => searchCategories(searched, signal),
    enabled: searched !== "",
  });

  const pick = (id: number, name: string, path: string[]) => {
    setValue("category", { id, name, path: path.length ? path : [name] }, { shouldDirty: true });
    onPicked();
  };

  return (
    <div className="space-y-5">
      <p className="font-semibold text-heading">Search tool:</p>
      <div className="flex flex-wrap gap-2">
        <Input
          type="search"
          className="max-w-xl"
          aria-label="Search category"
          placeholder="Example: hats, jeans, smartphone, etc."
          value={typed}
          onChange={(e) => setTyped(e.target.value)}
          onKeyDown={(e) => {
            if (e.key === "Enter") {
              e.preventDefault(); // this step sits inside the product form, which must not be submitted
              setSearched(typed.trim());
            }
          }}
        />
        <Button
          type="button"
          className="rounded-full bg-neutral-900 text-white hover:bg-neutral-800"
          onClick={() => setSearched(typed.trim())}
        >
          Search
        </Button>
        <Button
          type="button"
          className="rounded-full bg-neutral-900 text-white hover:bg-neutral-800"
          onClick={() => {
            setTyped("");
            setSearched("");
          }}
        >
          Clear Search
        </Button>
      </div>

      {results.data && results.data.length > 0 && (
        <ul className="space-y-2">
          {results.data.map((c) => (
            <li key={c.id} className="flex items-center gap-3 rounded-md border border-border p-2">
              <Button
                type="button"
                size="sm"
                className="bg-sidebar text-white hover:bg-sidebar/90"
                onClick={() => pick(c.id, c.category_name, c.pathByName)}
              >
                Select
              </Button>
              <span>{c.pathByName.join(" > ")}</span>
            </li>
          ))}
        </ul>
      )}
      {results.isSuccess && results.data.length === 0 && (
        <p className="text-center text-muted">No category found!</p>
      )}

      {category && (
        <div>
          <p className="mb-2 font-medium text-heading">Summary of your selected category</p>
          <table className="w-full border border-border text-left">
            <thead className="bg-surface-muted">
              <tr>
                <th className="p-2">Category Name</th>
                <th className="p-2">Classification Path</th>
                <th className="p-2 text-right">Remove</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td className="p-2">{category.name}</td>
                <td className="p-2">{category.path.join(" > ")}</td>
                <td className="p-2 text-right">
                  <Button
                    type="button"
                    size="sm"
                    className="bg-sidebar text-white hover:bg-sidebar/90"
                    onClick={() => setValue("category", null, { shouldDirty: true })}
                  >
                    Remove
                  </Button>
                </td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      <div className="flex items-center gap-3 text-muted" aria-hidden="true">
        <span className="h-px flex-1 bg-border" />
        <span className="font-semibold">OR</span>
        <span className="h-px flex-1 bg-border" />
      </div>
      <div>
        <p className="mb-2 font-semibold text-heading">Select Category:</p>
        <CategoryCascade />
      </div>
    </div>
  );
}
