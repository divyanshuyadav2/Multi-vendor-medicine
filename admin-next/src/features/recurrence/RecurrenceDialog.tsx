"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useEffect } from "react";
import { useForm } from "react-hook-form";
import { RECURRENCES_KEY } from "@/features/promocode/api";
import type { Recurrence } from "@/features/promocode/types";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Modal } from "@/shared/ui/Modal";
import { RECURRENCE_LIST_KEY, saveRecurrence } from "./api";
import {
  buildRecurrencePayload,
  recurrenceSchema,
  type RecurrenceFormValues,
} from "./recurrenceForm";

/** Add a recurrence (`recurrence` is null) or change one. */
export function RecurrenceDialog({
  open,
  recurrence,
  onClose,
}: {
  open: boolean;
  recurrence: Recurrence | null;
  onClose: () => void;
}) {
  const editing = recurrence !== null;
  const {
    register,
    reset,
    handleSubmit,
    formState: { errors },
  } = useForm<RecurrenceFormValues>({
    resolver: zodResolver(recurrenceSchema),
    mode: "onChange",
    defaultValues: { title: "", days: "" },
  });
  useEffect(() => {
    if (open)
      reset({ title: recurrence?.title ?? "", days: recurrence ? String(recurrence.days) : "" });
  }, [open, recurrence, reset]);

  const save = useApiMutation({
    run: saveRecurrence,
    refresh: [[RECURRENCE_LIST_KEY], [RECURRENCES_KEY]],
    onDone: onClose,
  });
  const submit = handleSubmit(
    (values) => save.mutate({ id: recurrence?.id, payload: buildRecurrencePayload(values) }),
    () => notify.error("Please fill in the required fields"),
  );

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={editing ? "Edit Recurrence" : "Add Recurrence"}
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button variant="primary" onClick={submit} disabled={save.isPending}>
            {editing ? "Update" : "Add"}
          </Button>
        </>
      }
    >
      <form noValidate onSubmit={(e) => (e.preventDefault(), void submit())} className="space-y-4">
        <Field label="Title" required error={errors.title?.message}>
          <Input {...register("title")} placeholder="Enter recurrence title" />
        </Field>
        <Field label="Days" required error={errors.days?.message}>
          <Input
            {...register("days")}
            type="number"
            min="1"
            step="1"
            placeholder="Enter number of days"
          />
        </Field>
      </form>
    </Modal>
  );
}
