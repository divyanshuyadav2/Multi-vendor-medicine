import {
  CreditCard,
  ShoppingBag,
  ShoppingCart,
  Package,
  Store,
  UserCog,
  Users,
  UserRound,
  type LucideIcon,
} from "lucide-react";
import { money } from "@/features/orders/format";
import { Card, CardBody } from "@/shared/ui/Card";
import type { DashboardSummary } from "./types";

interface Tile {
  title: string;
  icon: LucideIcon;
  value: (s: DashboardSummary) => string | number;
  /** Shown to admins and sub admins only (a vendor has no sub admins). */
  adminOnly?: boolean;
}

const TILES: Tile[] = [
  { title: "Sales", icon: ShoppingBag, value: (s) => money(s.total_sales) },
  { title: "Orders", icon: ShoppingCart, value: (s) => s.total_orders },
  { title: "Payments", icon: CreditCard, value: (s) => money(s.total_payments) },
  { title: "Medicines", icon: Package, value: (s) => s.total_products },
  { title: "Stores", icon: Store, value: (s) => s.total_stores },
  { title: "Staff", icon: UserRound, value: (s) => s.total_staff },
  { title: "Patients", icon: Users, value: (s) => s.total_users },
  { title: "Sub Admins", icon: UserCog, value: (s) => s.total_sub_admin, adminOnly: true },
];

/** The totals of the account (Angular dashboard stat cards). */
export function StatTiles({
  summary,
  isAdmin,
}: {
  summary: DashboardSummary | undefined;
  isAdmin: boolean;
}) {
  return (
    <ul className="grid grid-cols-2 gap-4 lg:grid-cols-4" aria-label="Totals">
      {TILES.filter((t) => isAdmin || !t.adminOnly).map(({ title, icon: Icon, value }) => (
        <li key={title}>
          <Card className="h-full">
            <CardBody className="text-center">
              <span className="mx-auto mb-3 flex size-16 items-center justify-center rounded-full bg-surface-muted">
                <Icon className="size-8" aria-hidden />
              </span>
              <h3 className="mb-2 text-base font-semibold text-heading">{title}</h3>
              <p className="text-2xl font-semibold text-highlight">
                {summary ? value(summary) : "—"}
              </p>
            </CardBody>
          </Card>
        </li>
      ))}
    </ul>
  );
}
