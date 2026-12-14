"use client";

import { useQuery } from "@tanstack/react-query";
import { ChevronDown, ChevronRight, Pencil, Plus, PlusCircle } from "lucide-react";
import { useState } from "react";
import { Can } from "@/core/auth";
import { PageTitle } from "@/shared/layout/PageTitle";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import { CATEGORIES_KEY, fetchCategoryTree, type CategoryNode } from "./api";
import { CategoryForm } from "./CategoryForm";
import { pathTo } from "./treePath";

/** What the right-hand form is doing: adding (under a parent chain) or editing one category. */
type Selection = { mode: "add"; parentPath: number[] } | { mode: "edit"; id: number };

function TreeNode({
  node,
  level,
  selectedId,
  expanded,
  onToggle,
  onSelect,
  onAddUnder,
}: {
  node: CategoryNode;
  level: number;
  selectedId?: number;
  expanded: Set<number>;
  onToggle: (id: number) => void;
  onSelect: (id: number) => void;
  onAddUnder: (id: number) => void;
}) {
  const open = expanded.has(node.id);
  const hasChildren = node.children.length > 0;
  const selected = selectedId === node.id;
  return (
    <li
      role="treeitem"
      aria-expanded={hasChildren ? open : undefined}
      aria-selected={selected}
      className={cn(
        level > 0 &&
          "relative before:absolute before:-left-3 before:top-6 before:w-3 before:border-t-2 before:border-border",
      )}
    >
      <div
        className={cn(
          "flex min-w-60 items-center gap-2 rounded-lg border p-2 transition-colors",
          selected
            ? "border-transparent bg-linear-to-br from-primary to-violet-600 text-white"
            : "border-border bg-surface hover:border-primary",
        )}
      >
        <button
          type="button"
          aria-label={open ? `Collapse ${node.category_name}` : `Expand ${node.category_name}`}
          onClick={() => onToggle(node.id)}
          className={cn("size-6 shrink-0 rounded hover:bg-black/10", !hasChildren && "invisible")}
        >
          {open ? <ChevronDown className="size-4" /> : <ChevronRight className="size-4" />}
        </button>
        <button
          type="button"
          onClick={() => onSelect(node.id)}
          className="min-w-0 flex-1 text-left leading-tight"
        >
          <span className="block break-words font-medium">{node.category_name}</span>
          <small className={selected ? "text-white/80" : "text-muted"}>({node.id})</small>
        </button>
        <span
          className={cn(
            "shrink-0 rounded px-2 py-0.5 text-xs font-medium",
            node.status === 1 ? "bg-success text-white" : "bg-secondary text-white",
          )}
        >
          {node.status === 1 ? "Active" : "Inactive"}
        </span>
        <Can module="Category" action="ADD">
          <button
            type="button"
            aria-label={`Add sub category under ${node.category_name}`}
            title="Add sub category"
            onClick={() => onAddUnder(node.id)}
            className="inline-flex size-7 shrink-0 items-center justify-center rounded bg-success text-white hover:bg-success/90"
          >
            <Plus className="size-4" aria-hidden />
          </button>
        </Can>
      </div>
      {hasChildren && open && (
        <ul role="group" className="ml-3 mt-2 space-y-2 border-l-2 border-border pl-3">
          {node.children.map((child) => (
            <TreeNode
              key={child.id}
              node={child}
              level={level + 1}
              selectedId={selectedId}
              expanded={expanded}
              onToggle={onToggle}
              onSelect={onSelect}
              onAddUnder={onAddUnder}
            />
          ))}
        </ul>
      )}
    </li>
  );
}

/** Category tree on the left, add/edit form on the right (Angular `category-tree`). */
export function CategoryTreePage() {
  const tree = useQuery({
    queryKey: [CATEGORIES_KEY, "tree"],
    queryFn: ({ signal }) => fetchCategoryTree(signal),
  });
  const [selection, setSelection] = useState<Selection>({ mode: "add", parentPath: [] });
  const [expanded, setExpanded] = useState<Set<number>>(new Set());
  const nodes = tree.data ?? [];

  const toggle = (id: number) =>
    setExpanded((current) => {
      const next = new Set(current);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  const addUnder = (id: number) => {
    setExpanded((current) => new Set(current).add(id));
    setSelection({ mode: "add", parentPath: pathTo(nodes, id) });
  };
  const reset = () => setSelection({ mode: "add", parentPath: [] });

  return (
    <>
      {tree.isPending && <Loader />}
      <PageTitle
        title="Category Tree"
        breadcrumbs={[
          { label: "Category", href: "/category/category-list" },
          { label: "Category Tree", active: true },
        ]}
      />
      <div className="grid gap-4 lg:grid-cols-[minmax(300px,2fr)_3fr]">
        <Card className="self-start">
          <CardBody>
            <h2 className="mb-3 text-base">Category Tree</h2>
            {tree.isSuccess && nodes.length === 0 ? (
              <p className="text-muted">No Category created yet</p>
            ) : (
              <ul
                role="tree"
                aria-label="Categories"
                className="max-h-[75vh] space-y-2 overflow-auto pb-1 pr-1"
              >
                {nodes.map((node) => (
                  <TreeNode
                    key={node.id}
                    node={node}
                    level={0}
                    selectedId={selection.mode === "edit" ? selection.id : undefined}
                    expanded={expanded}
                    onToggle={toggle}
                    onSelect={(id) => setSelection({ mode: "edit", id })}
                    onAddUnder={addUnder}
                  />
                ))}
              </ul>
            )}
          </CardBody>
        </Card>
        <Card className="overflow-hidden">
          <div className="flex items-center justify-between gap-3 bg-linear-to-r from-primary to-violet-600 px-5 py-4 text-white">
            <h2 className="flex items-center gap-2 text-base text-white">
              {selection.mode === "edit" ? (
                <Pencil className="size-5" aria-hidden />
              ) : (
                <PlusCircle className="size-5" aria-hidden />
              )}
              {selection.mode === "edit" ? "Edit Category" : "Add New Category"}
            </h2>
            {selection.mode === "edit" && (
              <Can module="Category" action="ADD">
                <Button size="sm" variant="outline" onClick={reset}>
                  <Plus className="size-4" aria-hidden /> Add New Category
                </Button>
              </Can>
            )}
          </div>
          <CardBody>
            <CategoryForm
              key={
                selection.mode === "edit"
                  ? `edit-${selection.id}`
                  : `add-${selection.parentPath.join("-")}`
              }
              embedded
              categoryId={selection.mode === "edit" ? selection.id : undefined}
              parentPath={selection.mode === "add" ? selection.parentPath : undefined}
              onDone={reset}
            />
          </CardBody>
        </Card>
      </div>
    </>
  );
}
