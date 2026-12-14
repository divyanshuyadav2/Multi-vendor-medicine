"use client";

import { useQuery } from "@tanstack/react-query";
import { Plus } from "lucide-react";
import Link from "next/link";
import { Can } from "@/core/auth";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { CARDS_KEY, fetchCards, removeCard } from "./api";
import { CardBrand, FUNDING } from "./CardBrand";

/** The signed-in user's saved cards (Angular `payment-methods-list`). */
export function PaymentMethodsListPage() {
  const confirm = useConfirm();
  const cards = useQuery({ queryKey: [CARDS_KEY], queryFn: ({ signal }) => fetchCards(signal) });
  const remove = useApiMutation({ run: removeCard, refresh: [[CARDS_KEY]], feedback: "toast" });

  async function askRemove(id: string) {
    const yes = await confirm({
      title: "Remove this card?",
      text: "The card will be removed from your account.",
      confirmText: "Remove",
      tone: "danger",
    });
    if (yes) remove.mutate(id);
  }

  return (
    <>
      {(cards.isPending || remove.isPending) && <Loader />}
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-lg">Payment Methods List</h1>
        <Can module="Payment Methods" action="ADD">
          <Button asChild variant="success">
            <Link href="/payment-methods/add-payment-method">
              <Plus className="size-4" aria-hidden /> Add Payment Method
            </Link>
          </Button>
        </Can>
      </div>
      {cards.isError && (
        <p role="alert" className="text-danger">
          {cards.error.message}
        </p>
      )}
      {cards.isSuccess && cards.data.length === 0 && (
        <div className="space-y-3">
          <p className="text-muted">You have no saved cards yet.</p>
        </div>
      )}
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {cards.data?.map((card) => (
          <li
            key={card.id}
            className="space-y-5 rounded-xl bg-gradient-to-br from-slate-800 to-slate-950 p-5 text-white shadow-card"
          >
            <div className="flex items-center justify-between">
              <CardBrand brand={card.brand} />
              <span className="text-sm opacity-80">
                {FUNDING(card.funding)}
                {card.default && (
                  <span className="ml-2 rounded bg-white/20 px-1.5 py-0.5 text-xs">Default</span>
                )}
              </span>
            </div>
            <div>
              <div className="text-xs uppercase opacity-60">Card Number</div>
              <div className="font-mono text-lg tracking-widest">xxxx xxxx xxxx {card.last4}</div>
            </div>
            <div className="flex items-end justify-between gap-3">
              <div className="min-w-0">
                <div className="text-xs uppercase opacity-60">Name On Card</div>
                <div className="truncate uppercase">{card.name || "—"}</div>
              </div>
              <div>
                <div className="text-xs uppercase opacity-60">Validity</div>
                <div>
                  {String(card.exp_month).padStart(2, "0")}/{card.exp_year}
                </div>
              </div>
            </div>
            <button
              type="button"
              onClick={() => askRemove(card.id)}
              className="text-sm font-medium text-red-300 hover:text-red-200"
              aria-label={`Remove card ending ${card.last4}`}
            >
              Remove
            </button>
          </li>
        ))}
      </ul>
    </>
  );
}
