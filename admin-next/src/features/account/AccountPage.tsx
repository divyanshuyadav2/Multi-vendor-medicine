"use client";

import {
  ArrowUpToLine,
  Crown,
  Globe,
  History,
  List,
  Plus,
  Receipt,
  Shield,
  User,
  UserCheck,
} from "lucide-react";
import { useState } from "react";
import { useSessionStore } from "@/core/auth";
import { PaymentHistoryPage } from "@/features/payment-history/PaymentHistoryPage";
import { PageTitle } from "@/shared/layout/PageTitle";
import { Card, CardBody } from "@/shared/ui/Card";
import { cn } from "@/shared/utils/cn";
import { accountItemsFor, accountNavFor, ITEM_HINT, type AccountItemId } from "./accountForm";
import { AddPlanTab } from "./AddPlanTab";
import { ChangePlanTab } from "./ChangePlanTab";
import { LanguageTab } from "./LanguageTab";
import { MembershipTab } from "./MembershipTab";
import { PlansTab } from "./PlansTab";
import { ProfileTab } from "./ProfileTab";
import { SecurityTab } from "./SecurityTab";
import { SubscriptionsTab } from "./SubscriptionsTab";

/** The items whose title says "Manage your ..." under it, as the old page did. */
const MANAGED: AccountItemId[] = [
  "profile",
  "security",
  "membership",
  "payment-history",
  "membership-history",
];

const ICONS = {
  profile: User,
  security: Shield,
  "language-settings": Globe,
  "add-plan": Plus,
  plans: List,
  membership: Crown,
  "membership-history": History,
  "payment-history": Receipt,
  "change-plan": ArrowUpToLine,
  subscribers: UserCheck,
} as const;

/** Account Management (the old "Account Settings"): a list on the left, the chosen item on the right. */
export function AccountPage() {
  const [active, setActive] = useState<AccountItemId>("profile");
  const userType = useSessionStore((s) => s.user?.user_type);
  const items = accountItemsFor(userType);
  const item = items.find((i) => i.id === active) ?? items[0];
  // the signed-in user is not known while the page is first drawn on the server (or for a customer): nothing to show
  if (!item) return <PageTitle title="Account Settings" hideBack />;
  return (
    <>
      <PageTitle title="Account Settings" hideBack />
      <div className="grid gap-4 md:grid-cols-[14rem_1fr]">
        <nav aria-label="Account settings" className="rounded-lg border border-border bg-surface">
          <ul>
            {accountNavFor(userType).map((i) => {
              const Icon = ICONS[i.id];
              return (
                <li key={i.id}>
                  <button
                    type="button"
                    aria-current={active === i.id ? "page" : undefined}
                    onClick={() => setActive(i.id)}
                    className={cn(
                      "flex w-full items-center gap-2 px-4 py-3 text-left hover:bg-surface-muted",
                      active === i.id && "bg-surface-muted font-medium text-primary",
                    )}
                  >
                    <Icon className="size-4" aria-hidden /> {i.label}
                  </button>
                </li>
              );
            })}
          </ul>
        </nav>
        <Card>
          <CardBody className="space-y-5">
            <div>
              <h2 className="text-base font-semibold">{item.label}</h2>
              {ITEM_HINT[item.id] ? (
                <p className="text-sm text-muted">{ITEM_HINT[item.id]}</p>
              ) : (
                MANAGED.includes(item.id) && (
                  <p className="text-sm text-muted">Manage your {item.label.toLowerCase()}</p>
                )
              )}
            </div>
            {item.id === "profile" && <ProfileTab />}
            {item.id === "security" && <SecurityTab />}
            {item.id === "language-settings" && <LanguageTab />}
            {item.id === "add-plan" && <AddPlanTab onAdded={() => setActive("plans")} />}
            {item.id === "plans" && <PlansTab />}
            {item.id === "membership" && <MembershipTab onOpen={setActive} />}
            {item.id === "payment-history" && <PaymentHistoryPage />}
            {item.id === "membership-history" && <SubscriptionsTab />}
            {item.id === "subscribers" && <SubscriptionsTab admin />}
            {item.id === "change-plan" && <ChangePlanTab onOpen={setActive} />}
          </CardBody>
        </Card>
      </div>
    </>
  );
}
