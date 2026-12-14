"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { PLAN_INTERVALS, planSchema, type PlanValues } from "./accountForm";
import { addPlan, PLANS_KEY } from "./api";

const EMPTY = { nickname: "", amount: "", interval: "" } as unknown as PlanValues;

/** Add Subscription Plan (admin): the plan's name, amount and billing cycle, as in the old form. */
export function AddPlanTab({ onAdded }: { onAdded: () => void }) {
  const {
    register,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<PlanValues>({
    resolver: zodResolver(planSchema),
    defaultValues: EMPTY,
    mode: "onTouched",
  });
  const save = useApiMutation({
    run: addPlan,
    refresh: [[PLANS_KEY]],
    onDone: () => {
      reset(EMPTY);
      onAdded();
    },
  });
  return (
    <form noValidate onSubmit={handleSubmit((v) => save.mutate(v))} className="space-y-5">
      <div className="grid gap-5 sm:grid-cols-2">
        <Field label="Plan Name" required error={errors.nickname?.message}>
          <Input maxLength={50} placeholder="Plan Name" {...register("nickname")} />
        </Field>
        <Field label="Amount" required error={errors.amount?.message}>
          <Input inputMode="decimal" maxLength={9} placeholder="Amount" {...register("amount")} />
        </Field>
        <Field label="Interval" required error={errors.interval?.message}>
          <NativeSelect wrapperClassName="block" {...register("interval")}>
            <option value="">Select Interval</option>
            {PLAN_INTERVALS.map((i) => (
              <option key={i.value} value={i.value}>
                {i.label}
              </option>
            ))}
          </NativeSelect>
        </Field>
      </div>
      <Button
        type="submit"
        size="sm"
        className="bg-sidebar text-white hover:bg-sidebar/90"
        disabled={save.isPending}
      >
        Submit
      </Button>
    </form>
  );
}
