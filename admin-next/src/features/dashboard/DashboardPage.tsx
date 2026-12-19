"use client";

import { useQuery } from "@tanstack/react-query";
import {
  AlertTriangle,
  Boxes,
  IndianRupee,
  Layers,
  PackagePlus,
  Pill,
  ShoppingBag,
  Store,
  Users,
} from "lucide-react";
import Link from "next/link";
import { http, usePermission, useSessionStore } from "@/core/auth";
import { money } from "@/features/orders/format";
import { PageTitle } from "@/shared/layout/PageTitle";
import { Card, CardBody } from "@/shared/ui/Card";
import { DASHBOARD_KEY, fetchDashboard } from "./api";
import { ComparisonCard } from "./comparison/ComparisonCard";
import { SalesChartCard } from "./SalesChartCard";

interface BatchAlert {
  id: number;
  product_id: number;
  product_name: string;
  packing_name: string;
  batch_number: string;
  expiry_date?: string;
  quantity: number;
  expired?: boolean;
}

interface MedicineAlertsData {
  total_medicines: number;
  total_divisions: number;
  total_salts: number;
  total_packings: number;
  expiring_soon: BatchAlert[];
  low_stock: BatchAlert[];
}

/** Curemedz Pharmacy Control Center Dashboard. */
export function DashboardPage() {
  const allowed = usePermission("Dashboard", "VIEW");
  const user = useSessionStore((s) => s.user);
  const isAdmin = user?.user_type === "admin" || user?.user_type === "sub_admin";

  const summary = useQuery({
    queryKey: [DASHBOARD_KEY, "summary"],
    queryFn: ({ signal }) => fetchDashboard(signal),
    enabled: allowed,
  });

  const alerts = useQuery({
    queryKey: [DASHBOARD_KEY, "medicine-alerts"],
    queryFn: ({ signal }) => http.get<MedicineAlertsData>("dashboard/medicine-alerts", { signal }),
    enabled: Boolean(user),
  });

  const s = summary.data;
  const a = alerts.data;

  const kpis = [
    {
      label: "Medicines",
      value: a?.total_medicines ?? s?.total_products ?? 0,
      icon: Pill,
      tone: "bg-teal-500/10 text-teal-700",
      href: "/product/product-list",
    },
    ...(isAdmin
      ? [
          {
            label: "Retailer Stores",
            value: s?.total_stores ?? 0,
            icon: Store,
            tone: "bg-sky-500/10 text-sky-700",
            href: "/store/store-list",
          },
          {
            label: "Patients",
            value: s?.total_users ?? 0,
            icon: Users,
            tone: "bg-indigo-500/10 text-indigo-700",
            href: "/user-management/user-list",
          },
        ]
      : []),
    {
      label: "Orders",
      value: s?.total_orders ?? 0,
      icon: ShoppingBag,
      tone: "bg-amber-500/10 text-amber-700",
      href: "/order-management/orders",
    },
    {
      label: "Revenue (INR)",
      value: money(s?.total_sales ?? 0),
      icon: IndianRupee,
      tone: "bg-emerald-500/10 text-emerald-700",
      href: "/report/sales-report",
    },
  ];

  const shortcuts = [
    { label: "Add Medicine", href: "/product/add-products", icon: PackagePlus, primary: true },
    {
      label: `Divisions (${a?.total_divisions ?? 0})`,
      href: "/division/division-list",
      icon: Layers,
    },
    { label: `Salts (${a?.total_salts ?? 0})`, href: "/salt/salt-list", icon: Pill },
    { label: `Packings (${a?.total_packings ?? 0})`, href: "/packing/packing-list", icon: Boxes },
    { label: "Orders", href: "/order-management/orders", icon: ShoppingBag },
  ];

  return (
    <div className="space-y-5">
      <PageTitle
        title="Curemedz Pharmacy Control Center"
        hideBack
        breadcrumbs={[{ label: "Dashboard", active: true }]}
      />

      {summary.isError && (
        <p role="alert" className="text-sm text-danger">
          {summary.error.message}
        </p>
      )}

      {/* Greeting & Quick Actions */}
      <Card className="border-[#006a63]/20 bg-gradient-to-r from-[#006a63] to-[#004d48] text-white">
        <CardBody className="flex flex-wrap items-center justify-between gap-4 p-5">
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-teal-200">
              Curemedz India • INR (₹)
            </p>
            <h2 className="mt-1 text-xl font-bold">Welcome back, {user?.first_name || "Admin"}!</h2>
            <p className="mt-0.5 text-sm text-teal-100">
              {user?.user_type === "vendor"
                ? "Retailer Pharmacy Panel"
                : "Platform Operations & Medicine Catalog"}
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {shortcuts.map((sc) => {
              const Icon = sc.icon;
              return (
                <Link
                  key={sc.href}
                  href={sc.href}
                  className={
                    sc.primary
                      ? "inline-flex items-center gap-1.5 rounded-md bg-white px-3.5 py-2 text-xs font-semibold text-teal-900 shadow-sm hover:bg-teal-50"
                      : "inline-flex items-center gap-1.5 rounded-md bg-white/10 px-3 py-2 text-xs font-medium text-white hover:bg-white/20"
                  }
                >
                  <Icon className="size-4" />
                  {sc.label}
                </Link>
              );
            })}
          </div>
        </CardBody>
      </Card>

      {/* Top Pharmacy KPI Cards */}
      {allowed && (
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-5">
          {kpis.map((k) => {
            const Icon = k.icon;
            return (
              <Link key={k.label} href={k.href} className="block">
                <Card className="h-full transition hover:border-teal-600/40">
                  <CardBody className="flex items-center justify-between gap-3 p-4">
                    <div>
                      <p className="text-xs font-medium text-muted">{k.label}</p>
                      <p className="mt-1 text-xl font-bold text-heading">{k.value}</p>
                    </div>
                    <span
                      className={`flex size-10 items-center justify-center rounded-lg ${k.tone}`}
                    >
                      <Icon className="size-5" />
                    </span>
                  </CardBody>
                </Card>
              </Link>
            );
          })}
        </div>
      )}

      {/* Main 2-Column Grid: Sales Chart + Expiry / Low-Stock Batch Alerts */}
      <div className="grid gap-4 xl:grid-cols-[2fr_1fr]">
        {allowed && (
          <div className="min-w-0 space-y-4">
            <SalesChartCard />
            <ComparisonCard />
          </div>
        )}

        <div className="space-y-4">
          <Card>
            <CardBody className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-heading">
                  <AlertTriangle className="size-4 text-amber-600" />
                  Expiring Batches (90 Days)
                </h3>
                <span className="rounded bg-amber-500/10 px-2 py-0.5 text-xs font-medium text-amber-700">
                  {a?.expiring_soon?.length ?? 0}
                </span>
              </div>
              {!a?.expiring_soon?.length ? (
                <p className="py-3 text-xs text-muted">No batches expiring within 90 days.</p>
              ) : (
                <ul className="divide-y divide-border/60 text-xs">
                  {a.expiring_soon.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <Link
                          href={`/product/manage-inventory/${b.product_id}`}
                          className="block truncate font-medium text-heading hover:text-teal-700"
                        >
                          {b.product_name}
                        </Link>
                        <span className="text-muted">
                          {b.packing_name} • Batch {b.batch_number}
                        </span>
                      </div>
                      <span
                        className={
                          b.expired
                            ? "shrink-0 rounded bg-red-500/10 px-2 py-0.5 font-semibold text-red-700"
                            : "shrink-0 rounded bg-amber-500/10 px-2 py-0.5 font-medium text-amber-700"
                        }
                      >
                        {b.expiry_date}
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>

          <Card>
            <CardBody className="space-y-3 p-4">
              <div className="flex items-center justify-between">
                <h3 className="flex items-center gap-2 text-sm font-semibold text-heading">
                  <Boxes className="size-4 text-rose-600" />
                  Low-Stock Batches (≤ 25)
                </h3>
                <span className="rounded bg-rose-500/10 px-2 py-0.5 text-xs font-medium text-rose-700">
                  {a?.low_stock?.length ?? 0}
                </span>
              </div>
              {!a?.low_stock?.length ? (
                <p className="py-3 text-xs text-muted">All active batches are well-stocked.</p>
              ) : (
                <ul className="divide-y divide-border/60 text-xs">
                  {a.low_stock.map((b) => (
                    <li key={b.id} className="flex items-center justify-between gap-2 py-2">
                      <div className="min-w-0">
                        <Link
                          href={`/product/manage-inventory/${b.product_id}`}
                          className="block truncate font-medium text-heading hover:text-teal-700"
                        >
                          {b.product_name}
                        </Link>
                        <span className="text-muted">
                          {b.packing_name} • Batch {b.batch_number}
                        </span>
                      </div>
                      <span className="shrink-0 rounded bg-rose-500/10 px-2 py-0.5 font-semibold text-rose-700">
                        {b.quantity} left
                      </span>
                    </li>
                  ))}
                </ul>
              )}
            </CardBody>
          </Card>
        </div>
      </div>
    </div>
  );
}
