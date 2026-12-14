"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { Switch } from "@/shared/ui/Switch";
import {
  cycleText,
  planEditSchema,
  planPrice,
  renewsText,
  type Plan,
  type PlanEditValues,
} from "./accountForm";
import { fetchPlans, PLANS_KEY, updatePlan } from "./api";

/** Subscription Plans (admin): each plan as a card (name, price, cycle), with the name and on/off to change. */
export function PlansTab() {
  const plans = useQuery({ queryKey: [PLANS_KEY], queryFn: ({ signal }) => fetchPlans(signal) });
  const [editing, setEditing] = useState<Plan | null>(null);
  if (plans.isPending) return <Loader />;
  if (plans.isError) {
    return (
      <p role="alert" className="text-danger">
        The plans could not be loaded.
      </p>
    );
  }
  if (plans.data.length === 0) return <p className="text-muted">No subscription plans yet.</p>;
  return (
    <>
      <ul className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {plans.data.map((plan) => (
          <li
            key={plan.id}
            className="rounded-lg border border-border p-5 text-center shadow-sm"
            aria-label={plan.nickname}
          >
            <h3 className="text-lg font-medium text-heading">{plan.nickname}</h3>
            <p className="mt-3 text-3xl font-bold text-heading">{planPrice(plan.unit_amount)}</p>
            <p className="mt-1 text-sm font-medium">{cycleText(plan.recurring)}</p>
            <p className="mt-1 text-xs text-muted">{renewsText(plan.recurring)}</p>
            <p
              className={`mt-3 text-xs font-medium ${plan.active ? "text-success" : "text-danger"}`}
            >
              {plan.active ? "Active" : "Inactive"}
            </p>
            <Button
              type="button"
              size="sm"
              className="mt-3 bg-sidebar text-white hover:bg-sidebar/90"
              onClick={() => setEditing(plan)}
            >
              Edit
            </Button>
          </li>
        ))}
      </ul>
      {editing && <EditPlan plan={editing} onClose={() => setEditing(null)} />}
    </>
  );
}

function EditPlan({ plan, onClose }: { plan: Plan; onClose: () => void }) {
  const {
    register,
    control,
    handleSubmit,
    formState: { errors },
  } = useForm<PlanEditValues>({
    resolver: zodResolver(planEditSchema),
    defaultValues: { nickname: plan.nickname, active: plan.active },
  });
  const save = useApiMutation({ run: updatePlan, refresh: [[PLANS_KEY]], onDone: onClose });
  return (
    <Modal
      open
      onOpenChange={(open) => !open && onClose()}
      title="Edit Plan"
      description="The amount and cycle of a plan cannot change; add a new plan for that."
      footer={
        <>
          <Button type="button" size="sm" variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            type="submit"
            form="edit-plan"
            size="sm"
            className="bg-sidebar text-white hover:bg-sidebar/90"
            disabled={save.isPending}
          >
            Update
          </Button>
        </>
      }
    >
      <form
        id="edit-plan"
        noValidate
        onSubmit={handleSubmit((values) => save.mutate({ plan, values }))}
        className="space-y-4"
      >
        <Field label="Plan Name" required error={errors.nickname?.message}>
          <Input maxLength={50} placeholder="Plan Name" {...register("nickname")} />
        </Field>
        <div className="flex items-center justify-between">
          <span>Active (vendors can choose it)</span>
          <Controller
            control={control}
            name="active"
            render={({ field }) => (
              <Switch label="Active" checked={field.value} onCheckedChange={field.onChange} />
            )}
          />
        </div>
      </form>
    </Modal>
  );
}
