"use client";

import { type Column } from "@/shared/list/DataTable";
import { ServerListTable } from "@/shared/list/ServerListTable";
import { type ListFetcher } from "@/shared/list/useServerList";

interface Attribute {
  id: number;
  attribute_name: string;
  created_at: string;
}

const NAMES = (
  "Apple Apricot Avocado Banana Blueberry Cherry Coconut Cranberry Date Dragonfruit Elderberry Fig Grape Guava " +
  "Honeydew Jackfruit Kiwi Lemon Lime Lychee Mango Melon Nectarine Orange Papaya Peach Pear Pineapple Plum Pomegranate " +
  "Quince Raspberry Strawberry Tangerine Watermelon Cantaloupe Currant Gooseberry Mulberry Persimmon Tamarind Olive Pumpkin Rhubarb Zucchini"
).split(" ");
const DATA: Attribute[] = NAMES.map((name, i) => ({
  id: i + 1,
  attribute_name: name,
  created_at: `2026-${String((i % 12) + 1).padStart(2, "0")}-15`,
}));

/** Stands in for the backend: filters, sorts and pages exactly as the Laravel list endpoints do. */
const fakeServer: ListFetcher<Attribute> = async (p) => {
  await new Promise((r) => setTimeout(r, 500));
  let rows = DATA.filter((r) => r.attribute_name.toLowerCase().includes(p.keyword.toLowerCase()));
  if (p.alphabet !== "All") rows = rows.filter((r) => r.attribute_name.startsWith(p.alphabet));
  if (p.orderBy && p.orderTo) {
    const key = p.orderBy as keyof Attribute;
    rows = [...rows].sort(
      (a, b) => String(a[key]).localeCompare(String(b[key])) * (p.orderTo === "asc" ? 1 : -1),
    );
  }
  const start = (p.page - 1) * p.perPage;
  return { records: rows.slice(start, start + p.perPage), total: rows.length };
};

const columns: Column<Attribute>[] = [
  { key: "no", header: "S.No", cell: (_row, index) => index + 1, className: "w-20" },
  { key: "name", header: "Name", sortKey: "attribute_name", cell: (r) => r.attribute_name },
  { key: "created", header: "Created At", sortKey: "created_at", cell: (r) => r.created_at },
];

export function ListDemo() {
  return (
    <ServerListTable
      bare
      alphabet
      queryKey="style-guide-demo"
      fetcher={fakeServer}
      columns={columns}
      getRowId={(r) => r.id}
      emptyText="No product attribute created yet"
    />
  );
}
