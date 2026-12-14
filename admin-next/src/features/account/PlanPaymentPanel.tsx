"use client";

import { useQuery } from "@tanstack/react-query";
import { CircleCheck, CreditCard, Wallet } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { AddCardPanel } from "@/features/payment-methods/AddPaymentMethodPage";
import { CARDS_KEY, fetchCards, removeCard } from "@/features/payment-methods/api";
import { CardBrand } from "@/features/payment-methods/CardBrand";
import { EditCardDialog } from "@/features/payment-methods/EditCardDialog";
import type { SavedCard } from "@/features/payment-methods/types";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { cn } from "@/shared/utils/cn";
import { money } from "@/shared/utils/money";
import { planPrice, type Membership, type Plan, type PlanPreview } from "./accountForm";

/** Stripe keeps amounts in paise. */
const rupees = (paise: number) => money(paise / 100);
const BLUE = "#0672cb";

/** The lines above the cards: what the plan costs, the credit for the unused days and what is due now. */
function Figures({ plan, preview }: { plan: Plan; preview: PlanPreview | undefined }) {
  const action = preview?.action;
  return (
    <div className="space-y-1 text-sm">
      <p>
        {action === "downgrade" ? (
          <>
            Your new plan will begin when your current plan ends
            {preview?.starts_at ? ` (${preview.starts_at.slice(0, 10)})` : ""}. Nothing is charged
            today.
          </>
        ) : (
          <>
            <strong>
              Your subscription will begin right after the SUBSCRIBE button is pressed
            </strong>
            .
          </>
        )}
      </p>
      <p className="text-muted">
        You are subscribing to the <strong className="text-foreground">{plan.nickname}</strong>.
      </p>
      <p className="pt-2">New plan: {planPrice(plan.unit_amount)}</p>
      {action === "upgrade" && preview && (
        <p className="text-success">
          Credit for {preview.days_left} days remaining: -{rupees(preview.credit)}
        </p>
      )}
      {preview && <p className="font-semibold">Total due now: {rupees(preview.due_now)}</p>}
    </div>
  );
}

/** One saved card: the radio, its details as the old list showed them, and Edit and Remove. */
function CardRow({
  card,
  selected,
  onSelect,
  onEdit,
  onRemove,
  current,
}: {
  card: SavedCard;
  selected: boolean;
  onSelect: () => void;
  onEdit: () => void;
  onRemove: () => void;
  current: boolean;
}) {
  const city = card.billing_details?.address?.city;
  return (
    <div
      className={cn(
        "flex flex-wrap items-center gap-x-8 gap-y-3 rounded-md border p-4",
        current ? "border-success bg-success/10" : "border-border",
      )}
    >
      <input
        type="radio"
        name="plan-card"
        aria-label={`${card.brand} ending ${card.last4}`}
        checked={selected}
        onChange={onSelect}
      />
      <div>
        <div className="text-xs text-muted">Ending in {card.last4}</div>
        <div className="font-semibold capitalize">{card.brand}</div>
      </div>
      <div>
        <div className="text-xs text-muted">Card holder</div>
        <div className="font-semibold">{card.name || "—"}</div>
      </div>
      <div>
        <div className="text-xs text-muted">Valid through</div>
        <div className="font-semibold">
          {card.exp_month}/{card.exp_year}
        </div>
      </div>
      {city && (
        <div>
          <div className="text-xs text-muted">Address</div>
          <div className="font-semibold">City: {city}</div>
        </div>
      )}
      <div className="ml-auto flex flex-col gap-2">
        <CardBrand brand={card.brand} />
        <button
          type="button"
          onClick={onEdit}
          className="rounded border border-primary px-3 py-0.5 text-xs text-primary"
        >
          Edit
        </button>
        <button
          type="button"
          onClick={onRemove}
          className="rounded border border-danger px-3 py-0.5 text-xs text-danger"
        >
          Remove
        </button>
      </div>
    </div>
  );
}

/**
 * The payment part of Change Plan (the old page's block that the screen scrolls to when a plan is selected): the
 * figures, then two tabs — a new credit/debit card, or the saved cards — and the SUBSCRIBE button.
 */
export function PlanPaymentPanel({
  plan,
  preview,
  previewFailed,
  current,
  busy,
  onCancel,
  onSubscribe,
}: {
  plan: Plan;
  preview: PlanPreview | undefined;
  previewFailed: boolean;
  current: Membership | null;
  busy: boolean;
  onCancel: () => void;
  onSubscribe: (paymentMethod: string) => void;
}) {
  const confirm = useConfirm();
  const ref = useRef<HTMLElement>(null);
  const cards = useQuery({ queryKey: [CARDS_KEY], queryFn: ({ signal }) => fetchCards(signal) });
  const remove = useApiMutation({ run: removeCard, refresh: [[CARDS_KEY]], feedback: "toast" });
  const [tab, setTab] = useState<"new" | "saved" | null>(null);
  const [picked, setPicked] = useState("");
  const [editing, setEditing] = useState<SavedCard | null>(null);

  // the old page scrolled to this block when a plan was selected
  useEffect(() => {
    ref.current?.scrollIntoView?.({ behavior: "smooth", block: "center" });
  }, [plan.id]);

  const saved = cards.data ?? [];
  const has = (id: string | null | undefined) => (id && saved.some((c) => c.id === id) ? id : "");
  const inUse = has(current?.payment_method);
  const selected = has(picked) || inUse || saved.find((c) => c.default)?.id || saved[0]?.id || "";
  const shown = tab ?? (saved.length > 0 ? "saved" : "new");
  const others = saved.filter((c) => c.id !== inUse);
  const action = preview?.action;

  async function askRemove(card: SavedCard) {
    const yes = await confirm({
      title: "Remove Card",
      text: "Are you sure you want to remove this card?",
      confirmText: "Remove",
      tone: "danger",
    });
    if (yes) remove.mutate(card.id);
  }

  return (
    <section ref={ref} aria-label="Payment" className="rounded-lg border border-border">
      {(cards.isPending || remove.isPending) && <Loader />}
      <div className="grid grid-cols-2 border-b border-border">
        <button
          type="button"
          role="tab"
          aria-selected={shown === "new"}
          onClick={() => setTab("new")}
          className={cn(
            "flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold uppercase",
            shown === "new" ? "border-b-2 bg-surface" : "bg-surface-muted",
          )}
          style={shown === "new" ? { borderColor: BLUE, color: BLUE } : undefined}
        >
          <Wallet className="size-4" aria-hidden /> Credit/Debit Card
        </button>
        <button
          type="button"
          role="tab"
          aria-selected={shown === "saved"}
          onClick={() => setTab("saved")}
          className={cn(
            "flex items-center justify-center gap-2 px-4 py-3 text-sm font-semibold uppercase",
            shown === "saved" ? "border-b-2 bg-surface" : "bg-surface-muted",
          )}
          style={shown === "saved" ? { borderColor: BLUE, color: BLUE } : undefined}
        >
          <CreditCard className="size-4" aria-hidden /> Saved Cards
        </button>
      </div>

      <div className="space-y-5 p-5">
        {previewFailed && (
          <p role="alert" className="text-danger">
            This plan cannot be chosen right now.
          </p>
        )}
        <Figures plan={plan} preview={preview} />

        {shown === "new" ? (
          <AddCardPanel
            bare
            onSaved={(id) => {
              if (id) setPicked(id);
              setTab("saved");
            }}
          />
        ) : (
          <div className="space-y-4">
            {saved.length === 0 && !cards.isPending && (
              <p className="text-muted">You have no saved card. Add one with Credit/Debit Card.</p>
            )}
            {inUse && (
              <>
                <div className="flex items-center justify-between">
                  <h3 className="flex items-center gap-2 text-base font-medium">
                    <CircleCheck className="size-4 text-success" aria-hidden /> Current Payment
                    Method
                  </h3>
                  <button
                    type="button"
                    onClick={() => setTab("new")}
                    className="rounded border border-primary px-3 py-1 text-xs text-primary"
                  >
                    Add New Card
                  </button>
                </div>
                {saved
                  .filter((c) => c.id === inUse)
                  .map((c) => (
                    <CardRow
                      key={c.id}
                      card={c}
                      current
                      selected={selected === c.id}
                      onSelect={() => setPicked(c.id)}
                      onEdit={() => setEditing(c)}
                      onRemove={() => askRemove(c)}
                    />
                  ))}
              </>
            )}
            {!inUse && saved.length > 0 && (
              <div className="flex justify-end">
                <button
                  type="button"
                  onClick={() => setTab("new")}
                  className="rounded border border-primary px-3 py-1 text-xs text-primary"
                >
                  Add New Card
                </button>
              </div>
            )}
            {others.length > 0 && (
              <>
                <h3 className="text-base font-medium">
                  {inUse ? "Other Saved Cards" : "Saved Cards"}
                </h3>
                <div className="space-y-3">
                  {others.map((c) => (
                    <CardRow
                      key={c.id}
                      card={c}
                      current={false}
                      selected={selected === c.id}
                      onSelect={() => setPicked(c.id)}
                      onEdit={() => setEditing(c)}
                      onRemove={() => askRemove(c)}
                    />
                  ))}
                </div>
              </>
            )}
          </div>
        )}

        <div className="flex flex-wrap gap-2">
          <Button type="button" size="sm" variant="secondary" onClick={onCancel}>
            Cancel
          </Button>
          <Button
            type="button"
            className="rounded-sm font-bold uppercase text-white hover:opacity-90"
            style={{ backgroundColor: BLUE }}
            disabled={!selected || !preview || action === "same" || busy}
            onClick={() => onSubscribe(selected)}
          >
            {action === "downgrade" ? "Schedule Plan Change" : "Subscribe"}
          </Button>
        </div>
      </div>
      {editing && <EditCardDialog card={editing} onClose={() => setEditing(null)} />}
    </section>
  );
}
