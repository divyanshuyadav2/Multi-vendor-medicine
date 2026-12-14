"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowDown, ArrowUp, CircleCheck } from "lucide-react";
import { useState } from "react";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import {
  cycleText,
  planChange,
  planPrice,
  renewsText,
  type AccountItemId,
  type Plan,
} from "./accountForm";
import {
  fetchChoosablePlans,
  fetchMembership,
  fetchPreview,
  MEMBERSHIP_KEY,
  PLANS_KEY,
  SUBSCRIPTIONS_KEY,
  subscribeToPlan,
} from "./api";
import { PlanPaymentPanel } from "./PlanPaymentPanel";

/** The old SELECT button: the plan cards' own blue. */
const SELECT_BLUE = "bg-[#0672cb] text-white hover:bg-[#0672cb]/90";
const BADGE = {
  current: "bg-success/15 text-success",
  upgrade: "bg-primary/15 text-primary",
  downgrade: "bg-danger/15 text-danger",
} as const;
const LABEL = { current: "Current Plan", upgrade: "Upgrade", downgrade: "Downgrade" } as const;
const ICON = { current: CircleCheck, upgrade: ArrowUp, downgrade: ArrowDown } as const;
/**
 * Change Plan (the vendor): the plans to choose from, each marked Current, Upgrade or Downgrade, then a saved card and
 * what it will cost. An upgrade starts today with the unused days credited; a downgrade waits for the paid period to end.
 */
export function ChangePlanTab({ onOpen }: { onOpen: (id: AccountItemId) => void }) {
  const [chosen, setChosen] = useState<Plan | null>(null);
  const plans = useQuery({
    queryKey: [PLANS_KEY, "active"],
    queryFn: ({ signal }) => fetchChoosablePlans(signal),
  });
  const membership = useQuery({
    queryKey: [MEMBERSHIP_KEY],
    queryFn: ({ signal }) => fetchMembership(signal),
  });
  const preview = useQuery({
    queryKey: [MEMBERSHIP_KEY, "preview", chosen?.id],
    queryFn: ({ signal }) => fetchPreview(chosen!.id, signal),
    enabled: chosen !== null,
  });
  const save = useApiMutation({
    run: subscribeToPlan,
    refresh: [[MEMBERSHIP_KEY], [SUBSCRIPTIONS_KEY]],
    onDone: () => onOpen("membership"),
  });

  if (plans.isPending || membership.isPending) return <Loader />;
  if (plans.isError || membership.isError) {
    return (
      <p role="alert" className="text-danger">
        The plans could not be loaded.
      </p>
    );
  }
  const current = membership.data.membership;
  return (
    <div className="space-y-6">
      {save.isPending && <Loader />}
      <div className="flex justify-end">
        <Button
          type="button"
          size="sm"
          className="rounded-full bg-sidebar px-5 text-white"
          onClick={() => onOpen("membership")}
        >
          Back
        </Button>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-base font-semibold uppercase text-heading">Membership Plans</h3>
        <p className="text-sm text-muted">
          Membership Plan <span aria-hidden>/</span> List
        </p>
      </div>
      {plans.data.length === 0 ? (
        <p className="text-muted">No plans are available yet.</p>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
          {plans.data.map((plan) => {
            const change = planChange(current, plan);
            return (
              <li
                key={plan.id}
                aria-label={plan.nickname}
                className={cn(
                  "flex flex-col rounded-lg border bg-surface p-5 text-center shadow-sm",
                  change === "current" ? "border-success" : "border-border",
                  chosen?.id === plan.id && "ring-2 ring-[#0672cb]",
                )}
              >
                <div className="flex-1">
                  {change && (
                    <span
                      className={cn(
                        "mb-2 inline-flex items-center gap-1 rounded px-2 py-0.5 text-xs font-medium",
                        BADGE[change],
                      )}
                    >
                      {(() => {
                        const Icon = ICON[change];
                        return <Icon className="size-3" aria-hidden />;
                      })()}
                      {LABEL[change]}
                    </span>
                  )}
                  <h3 className="text-xl text-heading">{plan.nickname}</h3>
                  <p className="mt-2 text-4xl font-bold text-heading">
                    {planPrice(plan.unit_amount)}
                  </p>
                  <p className="mt-1 text-sm font-medium">{cycleText(plan.recurring)}</p>
                  <p className="mt-1 text-xs text-muted">
                    {plan.unit_amount === 0
                      ? "Cancelled after one year, unless a membership plan is chosen"
                      : renewsText(plan.recurring)}
                  </p>
                </div>
                <Button
                  type="button"
                  className={cn("mt-5 w-full rounded-sm font-bold uppercase", SELECT_BLUE)}
                  disabled={change === "current"}
                  onClick={() => setChosen(plan)}
                >
                  {change === "current" ? "CURRENT" : "SELECT"}
                </Button>
              </li>
            );
          })}
        </ul>
      )}

      {chosen && (
        <PlanPaymentPanel
          plan={chosen}
          preview={preview.data}
          previewFailed={preview.isError}
          current={current}
          busy={save.isPending}
          onCancel={() => setChosen(null)}
          onSubscribe={(paymentMethod) => save.mutate({ planId: chosen.id, paymentMethod })}
        />
      )}
    </div>
  );
}
