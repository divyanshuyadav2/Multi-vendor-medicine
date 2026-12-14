"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useForm } from "react-hook-form";
import { z } from "zod";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Modal } from "@/shared/ui/Modal";
import { saveValue, valuesKey } from "./valueApi";
import type { AttributeValueRow } from "./types";

const schema = z.object({
  attribute_value_name: z.string().trim().min(1, "Please enter attribute value."),
});
type Values = z.infer<typeof schema>;

const FORM_ID = "attribute-value-form";

/** Add (no `value`) or edit an attribute value: its name. */
export function AttributeValueDialog({
  attributeId,
  value,
  open,
  onOpenChange,
}: {
  attributeId: number;
  value: AttributeValueRow | null;
  open: boolean;
  onOpenChange: (open: boolean) => void;
}) {
  const save = useApiMutation({
    run: saveValue,
    refresh: [[valuesKey(attributeId)]],
    onDone: () => onOpenChange(false),
  });

  return (
    <Modal
      open={open}
      onOpenChange={onOpenChange}
      title={value ? "Edit Attribute Value" : "Add Attribute Value"}
      footer={
        <>
          <Button variant="secondary" onClick={() => onOpenChange(false)} disabled={save.isPending}>
            Cancel
          </Button>
          <Button type="submit" form={FORM_ID} variant="navy" disabled={save.isPending}>
            {value ? "Save" : "Add"}
          </Button>
        </>
      }
    >
      {/* Mounted only while open, so every opening starts from a clean form. */}
      <ValueForm
        value={value}
        onSubmit={(v) =>
          save.mutate({
            id: value?.id,
            attributeId,
            name: v.attribute_value_name,
          })
        }
      />
    </Modal>
  );
}

function ValueForm({
  value,
  onSubmit,
}: {
  value: AttributeValueRow | null;
  onSubmit: (values: Values) => void;
}) {
  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<Values>({
    resolver: zodResolver(schema),
    defaultValues: {
      attribute_value_name: value?.attribute_value_name ?? "",
    },
  });
  const submit = handleSubmit(onSubmit);

  return (
    <form id={FORM_ID} noValidate onSubmit={submit} className="space-y-4">
      <Field label="Attribute Value" required error={errors.attribute_value_name?.message}>
        <Input placeholder="Attribute Value" {...register("attribute_value_name")} />
      </Field>
    </form>
  );
}
