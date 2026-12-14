"use client";

import { useQuery } from "@tanstack/react-query";
import Link from "next/link";
import { CircleAlert, CircleX, Crown } from "lucide-react";
import { useSessionStore } from "@/core/auth";
import { CARDS_KEY, fetchCards } from "@/features/payment-methods/api";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Alert } from "@/shared/ui/Alert";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { shortMoney } from "@/shared/utils/money";
import { cycleText, isFreeTrial, type AccountItemId } from "./accountForm";
import {
  cancelMembership,
  cancelPlannedChange,
  fetchMembership,
  MEMBERSHIP_KEY,
  SUBSCRIPTIONS_KEY,
} from "./api";

const day = (stamp: string | null | undefined) => (stamp ? stamp.slice(0, 10) : "—");

/**
 * My Membership: the plan in force, its price, when it renews, the plan change planned for its end, and the buttons to
 * change or end it. Only the vendor changes the membership; a staff member sees their vendor's and nothing to press.
 */
export function MembershipTab({ onOpen }: { onOpen: (id: AccountItemId) => void }) {
  const confirm = useConfirm();
  const isVendor = useSessionStore((s) => s.user?.user_type === "vendor");
  const found = useQuery({
    queryKey: [MEMBERSHIP_KEY],
    queryFn: ({ signal }) => fetchMembership(signal),
  });
  const cards = useQuery({ queryKey: [CARDS_KEY], queryFn: ({ signal }) => fetchCards(signal) });
  const refresh = [[MEMBERSHIP_KEY], [SUBSCRIPTIONS_KEY]];
  const end = useApiMutation({ run: cancelMembership, refresh });
  const keep = useApiMutation({ run: cancelPlannedChange, refresh });

  if (found.isPending) return <Loader />;
  if (found.isError) {
    return (
      <p role="alert" className="text-danger">
        The membership could not be loaded.
      </p>
    );
  }
  const { membership, pending } = found.data;

  async function askEnd(id: string) {
    const yes = await confirm({
      title: "Cancel membership",
      text: "Your membership ends now and the plan will not renew. Are you sure?",
      confirmText: "Cancel membership",
      tone: "danger",
    });
    if (yes) end.mutate(id);
  }

  if (!membership) {
    return (
      <div className="space-y-4 py-6 text-center">
        <p className="text-muted">There is no active membership.</p>
        {isVendor && (
          <Button type="button" onClick={() => onOpen("change-plan")}>
            Purchase a Plan
          </Button>
        )}
      </div>
    );
  }
  const card = membership.payment_method_detail?.card;
  const trial = isFreeTrial(membership);
  return (
    <div className="space-y-6">
      {(end.isPending || keep.isPending) && <Loader />}
      <section className="space-y-4 rounded-lg border border-border p-5">
        <div className="flex items-center justify-between gap-3">
          <h3 className="flex items-center gap-2 text-base font-semibold">
            <Crown className="size-5 text-warning" aria-hidden />
            {isVendor ? "Current Membership" : "Vendor Subscription"}
          </h3>
          {trial ? (
            <span className="rounded-full bg-info/15 px-2.5 py-0.5 text-xs font-medium text-info">
              Free Trial
            </span>
          ) : (
            <span className="rounded-full bg-success/15 px-2.5 py-0.5 text-xs font-medium text-success">
              Active
            </span>
          )}
        </div>
        <div className="grid gap-5 md:grid-cols-2">
          <div>
            {trial ? (
              <>
                <p className="text-3xl font-bold text-heading">Free Trial Membership</p>
                <p className="text-3xl font-bold text-primary">Free</p>
                <p className="mt-2 text-sm text-muted">
                  You are currently on a Free Trial Membership.
                </p>
              </>
            ) : (
              <>
                <p className="text-2xl font-semibold text-heading">{membership.plan_nickname}</p>
                <p className="mt-1">
                  <span className="text-2xl font-bold">{shortMoney(membership.plan_amount)}</span>{" "}
                  <span className="text-muted">
                    {cycleText({
                      interval: membership.plan_interval,
                      interval_count: membership.plan_interval_count,
                    })}
                  </span>
                </p>
              </>
            )}
            {membership.store_name && (
              <p className="mt-2 text-sm text-muted">Store: {membership.store_name}</p>
            )}
          </div>
          <dl className="space-y-1.5 text-sm">
            <div>
              <dt className="inline font-medium">Membership Start: </dt>
              <dd className="inline">{day(membership.plan_period_start)}</dd>
            </div>
            <div>
              <dt className="inline font-medium">{trial ? "Trial Ends" : "Next Billing Date"}: </dt>
              <dd className="inline">{day(membership.plan_period_end)}</dd>
            </div>
            {membership.payer_email && (
              <div>
                <dt className="inline font-medium">Payer Email: </dt>
                <dd className="inline">{membership.payer_email}</dd>
              </div>
            )}
            {card && (
              <div>
                <dt className="inline font-medium">Card: </dt>
                <dd className="inline capitalize">
                  {card.brand} •••• {card.last4}
                </dd>
              </div>
            )}
          </dl>
        </div>
        {isVendor && (
          <div className="flex flex-wrap gap-2">
            <Button type="button" onClick={() => onOpen("change-plan")}>
              Change Plan
            </Button>
          </div>
        )}
      </section>

      {pending && (
        <section className="space-y-3 rounded-lg border border-border p-5">
          <h3 className="text-base font-semibold">Upcoming Plan</h3>
          <div className="grid gap-2 text-sm md:grid-cols-2">
            <p>
              <strong>Plan:</strong> {pending.plan_nickname}
            </p>
            <p>
              <strong>Price:</strong> {shortMoney(pending.plan_amount)}
            </p>
            <p>
              <strong>Activates On:</strong> {day(pending.activates_at)}
            </p>
          </div>
          <Alert tone="info">
            Your current plan stays until then. You can keep it instead at any time before.
          </Alert>
          {isVendor && (
            <Button
              type="button"
              size="sm"
              variant="outline"
              onClick={() => keep.mutate(undefined)}
            >
              Keep my current plan
            </Button>
          )}
        </section>
      )}
      {(cards.data?.length ?? 0) > 0 && (
        <section className="space-y-3 rounded-lg border border-border p-5">
          <div className="flex items-center justify-between gap-3">
            <h3 className="text-base font-semibold">Payment Methods</h3>
            <Link className="text-sm text-primary underline" href="/payment-methods/savecards">
              Manage
            </Link>
          </div>
          <ul className="space-y-2">
            {cards.data?.map((c) => (
              <li
                key={c.id}
                className="flex items-center gap-3 rounded-md border border-border px-3 py-2"
              >
                <span className="capitalize">
                  {c.brand} •••• {c.last4}
                </span>
                <span className="text-sm text-muted">
                  Expires {c.exp_month}/{c.exp_year}
                </span>
                {c.default && (
                  <span className="ml-auto rounded bg-primary/15 px-2 py-0.5 text-xs text-primary">
                    Default
                  </span>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {isVendor && (
        <section className="space-y-3 rounded-lg border border-border p-5">
          <h3 className="flex items-center gap-2 text-base font-semibold text-danger">
            <CircleAlert className="size-4" aria-hidden /> Cancel Membership
          </h3>
          <p className="text-sm text-muted">
            If you cancel your membership, you will lose access to all premium features and the plan
            will not renew.
          </p>
          <Button
            type="button"
            variant="danger"
            onClick={() => askEnd(membership.stripe_subscription_id)}
          >
            <CircleX className="size-4" aria-hidden /> Cancel Membership
          </Button>
        </section>
      )}
    </div>
  );
}
