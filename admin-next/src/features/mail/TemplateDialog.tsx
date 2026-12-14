"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { useEffect } from "react";
import { Controller, useForm } from "react-hook-form";
import { Field } from "@/shared/forms/Field";
import { RichTextEditor } from "@/shared/forms/RichTextEditor";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { Button } from "@/shared/ui/Button";
import { Input } from "@/shared/ui/Input";
import { Modal } from "@/shared/ui/Modal";
import { fetchPlaceholders, saveTemplate, TEMPLATES_KEY } from "./api";
import { templateSchema, type TemplateFormValues } from "./mailForm";
import type { MailTemplate } from "./types";

const EMPTY: TemplateFormValues = { title: "", subject: "", body: "", footer: "" };

/** Add a mail template, or change one (Angular `custom-mail-modal`). `template` null with `open` true is a new one. */
export function TemplateDialog({
  open,
  template,
  onClose,
}: {
  open: boolean;
  template: MailTemplate | null;
  onClose: () => void;
}) {
  const placeholders = useQuery({
    queryKey: ["mail-placeholders"],
    queryFn: ({ signal }) => fetchPlaceholders(signal),
    enabled: open,
  });
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<TemplateFormValues>({
    resolver: zodResolver(templateSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });
  useEffect(() => {
    if (open)
      reset(
        template
          ? {
              title: template.title,
              subject: template.subject,
              body: template.body,
              footer: template.footer,
            }
          : EMPTY,
      );
  }, [open, template, reset]);

  const save = useApiMutation({
    run: (values: TemplateFormValues) => saveTemplate({ ...values, id: template?.id }),
    refresh: [[TEMPLATES_KEY], ["mail-templates-all"]],
    onDone: onClose,
  });
  const tokens = (placeholders.data ?? []).map((p) => ({ label: p.title, value: p.placeholder }));

  return (
    <Modal
      open={open}
      onOpenChange={(next) => !next && onClose()}
      title={template ? "Edit Custom Mail Template" : "Create Custom Mail Template"}
      size="lg"
      footer={
        <>
          <Button variant="secondary" onClick={onClose}>
            Cancel
          </Button>
          <Button
            variant="navy"
            disabled={save.isPending}
            onClick={handleSubmit((v) => save.mutate(v))}
          >
            Save
          </Button>
        </>
      }
    >
      <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-4">
        <Field label="Title" required error={errors.title?.message}>
          <Input placeholder="Enter Title" {...register("title")} />
        </Field>
        <Field label="Subject" required error={errors.subject?.message}>
          <Input placeholder="Enter Subject" {...register("subject")} />
        </Field>
        <Field label="Body" required error={errors.body?.message}>
          <Controller
            control={control}
            name="body"
            render={({ field }) => (
              <RichTextEditor
                label="Body"
                tokens={tokens}
                value={field.value}
                onChange={field.onChange}
                invalid={!!errors.body}
              />
            )}
          />
        </Field>
        <Field label="Footer" required error={errors.footer?.message}>
          <Controller
            control={control}
            name="footer"
            render={({ field }) => (
              <RichTextEditor
                label="Footer"
                value={field.value}
                onChange={field.onChange}
                invalid={!!errors.footer}
              />
            )}
          />
        </Field>
      </form>
    </Modal>
  );
}
