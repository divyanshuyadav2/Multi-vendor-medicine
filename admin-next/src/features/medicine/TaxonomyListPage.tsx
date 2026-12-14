"use client";

import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import { Pencil, Plus, Trash2 } from "lucide-react";
import { useState } from "react";
import { toast } from "sonner";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { PageTitle } from "@/shared/layout/PageTitle";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import {
  deleteDivision,
  deletePacking,
  deleteSalt,
  fetchDivisions,
  fetchPackings,
  fetchSalts,
  saveDivision,
  savePacking,
  saveSalt,
  type DivisionItem,
  type PackingItem,
  type SaltItem,
} from "./api";

type Kind = "division" | "salt" | "packing";

const CONFIG: Record<
  Kind,
  {
    title: string;
    singular: string;
    placeholder: string;
    queryKey: string;
  }
> = {
  division: {
    title: "Divisions (Gastro, Cardio, etc.)",
    singular: "Division",
    placeholder: "e.g. Gastro, Cardio, Neuro",
    queryKey: "medicine-divisions",
  },
  salt: {
    title: "Salts (Same Salt, Different Brands)",
    singular: "Salt",
    placeholder: "e.g. Paracetamol 500mg, Pantoprazole 40mg",
    queryKey: "medicine-salts",
  },
  packing: {
    title: "Packings (1*10*10, 100ml, 100g, 400 gm, Strip, Box, Vial)",
    singular: "Packing",
    placeholder: "e.g. 1*10*10, 100ml, 100g, 400 gm, 1 Strip, 1 Vial",
    queryKey: "medicine-packings",
  },
};

export function TaxonomyListPage({ kind, startAdding = false }: { kind: Kind; startAdding?: boolean }) {
  const cfg = CONFIG[kind];
  const qc = useQueryClient();
  const confirm = useConfirm();

  const [showForm, setShowForm] = useState(startAdding);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [unitType, setUnitType] = useState("strip");
  const [packSize, setPackSize] = useState("");
  const [search, setSearch] = useState("");

  const query = useQuery<(DivisionItem | SaltItem | PackingItem)[]>({
    queryKey: [cfg.queryKey],
    queryFn: async ({ signal }) => {
      if (kind === "division") return fetchDivisions(signal);
      if (kind === "salt") return fetchSalts(signal);
      return fetchPackings(signal);
    },
  });

  const saveMut = useMutation({
    mutationFn: async () => {
      if (kind === "division") {
        await saveDivision({ name, description, status: true }, editingId ?? undefined);
      } else if (kind === "salt") {
        await saveSalt({ name, description, status: true }, editingId ?? undefined);
      } else {
        await savePacking({ name, unit_type: unitType, pack_size: packSize, status: true }, editingId ?? undefined);
      }
    },
    onSuccess: () => {
      toast.success(`${cfg.singular} ${editingId ? "updated" : "created"} successfully`);
      qc.invalidateQueries({ queryKey: [cfg.queryKey] });
      resetForm();
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to save"),
  });

  const delMut = useMutation({
    mutationFn: async (id: number) => {
      if (kind === "division") return deleteDivision(id);
      if (kind === "salt") return deleteSalt(id);
      return deletePacking(id);
    },
    onSuccess: () => {
      toast.success(`${cfg.singular} deleted`);
      qc.invalidateQueries({ queryKey: [cfg.queryKey] });
    },
    onError: (e) => toast.error(e instanceof Error ? e.message : "Failed to delete"),
  });

  function resetForm() {
    setShowForm(false);
    setEditingId(null);
    setName("");
    setDescription("");
    setUnitType("strip");
    setPackSize("");
  }

  function startEdit(item: DivisionItem | SaltItem | PackingItem) {
    setEditingId(item.id);
    setName(item.name);
    if ("description" in item) {
      setDescription(item.description || "");
    }
    if ("unit_type" in item) {
      setUnitType(item.unit_type || "unit");
      setPackSize(item.pack_size || "");
    }
    setShowForm(true);
  }

  const rows = (query.data ?? []).filter((r) =>
    r.name.toLowerCase().includes(search.trim().toLowerCase()),
  );

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <PageTitle title={cfg.title} />
        <Button
          onClick={() => {
            resetForm();
            setShowForm(true);
          }}
        >
          <Plus className="mr-1 size-4" />
          Add {cfg.singular}
        </Button>
      </div>

      {showForm && (
        <Card>
          <CardBody className="space-y-3">
            <h3 className="text-sm font-semibold text-heading">
              {editingId ? `Edit ${cfg.singular}` : `Add ${cfg.singular}`}
            </h3>
            <div className="grid gap-3 md:grid-cols-3">
              <div>
                <label className="mb-1 block text-xs font-medium text-heading">{cfg.singular} Name *</label>
                <Input
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={cfg.placeholder}
                />
              </div>
              {kind === "packing" ? (
                <>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-heading">Unit Type</label>
                    <select
                      className="h-10 w-full rounded-md border border-border bg-surface px-3 text-sm"
                      value={unitType}
                      onChange={(e) => setUnitType(e.target.value)}
                    >
                      <option value="quantity">Quantity</option>
                      <option value="box">Box (e.g. 1*10*10)</option>
                      <option value="strip">Strip (e.g. 1*10)</option>
                      <option value="capsule">Capsule</option>
                      <option value="tablet">Tablet</option>
                      <option value="syrup">Syrup / Liquid (ml)</option>
                      <option value="gram">Powder / Ointment (g / gm)</option>
                      <option value="vial">Vial / Injection</option>
                    </select>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-heading">Pack Size</label>
                    <Input
                      value={packSize}
                      onChange={(e) => setPackSize(e.target.value)}
                      placeholder="e.g. 1*10*10, 100ml, 100g, 400 gm"
                    />
                  </div>
                </>
              ) : (
                <div className="md:col-span-2">
                  <label className="mb-1 block text-xs font-medium text-heading">Description</label>
                  <Input
                    value={description}
                    onChange={(e) => setDescription(e.target.value)}
                    placeholder="Optional notes"
                  />
                </div>
              )}
            </div>
            <div className="flex gap-2">
              <Button
                disabled={!name.trim() || saveMut.isPending}
                onClick={() => saveMut.mutate()}
              >
                {saveMut.isPending ? "Saving..." : "Save"}
              </Button>
              <Button variant="outline" onClick={resetForm}>
                Cancel
              </Button>
            </div>
          </CardBody>
        </Card>
      )}

      <Card>
        <CardBody className="space-y-3">
          <div className="max-w-xs">
            <Input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={`Search ${cfg.singular.toLowerCase()}s...`}
            />
          </div>

          {query.isLoading ? (
            <Loader />
          ) : rows.length === 0 ? (
            <p className="py-6 text-center text-sm text-muted">No {cfg.singular.toLowerCase()}s found.</p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead>
                  <tr className="border-b border-border text-xs uppercase text-muted">
                    <th className="py-2 pr-4">Name</th>
                    <th className="py-2 pr-4">{kind === "packing" ? "Unit / Size" : "Description"}</th>
                    <th className="py-2 pr-4">Status</th>
                    <th className="py-2 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {rows.map((item) => (
                    <tr key={item.id} className="border-b border-border/60">
                      <td className="py-2.5 pr-4 font-medium text-heading">{item.name}</td>
                      <td className="py-2.5 pr-4 text-muted">
                        {"unit_type" in item
                          ? `${item.unit_type}${item.pack_size ? ` (${item.pack_size})` : ""}`
                          : item.description || "—"}
                      </td>
                      <td className="py-2.5 pr-4">
                        <span className="rounded bg-emerald-500/10 px-2 py-0.5 text-xs text-emerald-700">
                          {item.status ? "Active" : "Inactive"}
                        </span>
                      </td>
                      <td className="py-2.5 text-right">
                        <div className="inline-flex gap-1">
                          <Button variant="ghost" size="sm" onClick={() => startEdit(item)}>
                            <Pencil className="size-4" />
                          </Button>
                          <Button
                            variant="ghost"
                            size="sm"
                            onClick={async () => {
                              const ok = await confirm({
                                title: `Delete ${cfg.singular}?`,
                                text: `Are you sure you want to delete "${item.name}"?`,
                              });
                              if (ok) delMut.mutate(item.id);
                            }}
                          >
                            <Trash2 className="size-4 text-danger" />
                          </Button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardBody>
      </Card>
    </div>
  );
}
