"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { X } from "lucide-react";
import { useMemo, useState } from "react";
import { Controller, useForm } from "react-hook-form";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { Field } from "@/shared/forms/Field";
import { RichTextEditor } from "@/shared/forms/RichTextEditor";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Combobox } from "@/shared/ui/Combobox";
import { Input } from "@/shared/ui/Input";
import { Loader } from "@/shared/ui/Loader";
import { fetchAllTemplates, fetchPlaceholders, fetchRecipients, sendCustomMail } from "./api";
import { customMailSchema, type CustomMailFormValues } from "./mailForm";
import type { Recipient } from "./types";

const EVERYONE = "all";
const EMPTY: CustomMailFormValues = { subject: "", body: "", footer: "" };
const nameOf = (r: Recipient) => `${r.first_name ?? ""} ${r.last_name ?? ""}`.trim() || r.email;

/** Write a mail (or start from a template) and send it to chosen people or to everyone (Angular `mail-template`). */
export function CustomMailPage() {
  const confirm = useConfirm();
  const templates = useQuery({
    queryKey: ["mail-templates-all"],
    queryFn: ({ signal }) => fetchAllTemplates(signal),
  });
  const placeholders = useQuery({
    queryKey: ["mail-placeholders"],
    queryFn: ({ signal }) => fetchPlaceholders(signal),
  });
  const recipients = useQuery({
    queryKey: ["mail-recipients"],
    queryFn: ({ signal }) => fetchRecipients(signal),
  });
  // who gets it: the ids chosen, or everyone
  const [chosen, setChosen] = useState<number[]>([]);
  const [everyone, setEveryone] = useState(false);
  const [pickedTemplate, setPickedTemplate] = useState("");
  const [peopleError, setPeopleError] = useState("");

  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<CustomMailFormValues>({
    resolver: zodResolver(customMailSchema),
    mode: "onChange",
    defaultValues: EMPTY,
  });

  const send = useApiMutation({
    run: sendCustomMail,
    onDone: () => {
      reset(EMPTY);
      setChosen([]);
      setEveryone(false);
      setPickedTemplate("");
    },
  });

  const people = useMemo(() => recipients.data ?? [], [recipients.data]);
  const options = useMemo(
    () => [
      { value: EVERYONE, label: "All Users" },
      ...people
        .filter((p) => !chosen.includes(p.id))
        .map((p) => ({ value: String(p.id), label: nameOf(p), hint: p.email })),
    ],
    [people, chosen],
  );

  function addPerson(value: string) {
    setPeopleError("");
    if (value === EVERYONE) {
      setEveryone(true);
      setChosen([]);
    } else if (value) {
      setEveryone(false);
      setChosen((ids) => [...ids, Number(value)]);
    }
  }

  function cancel() {
    reset(EMPTY);
    setChosen([]);
    setEveryone(false);
    setPickedTemplate("");
    setPeopleError("");
  }

  function pickTemplate(id: string) {
    setPickedTemplate(id);
    const t = templates.data?.find((x) => String(x.id) === id);
    if (t) reset({ subject: t.subject, body: t.body, footer: t.footer });
  }

  const submit = handleSubmit(
    async (values) => {
      if (!everyone && chosen.length === 0)
        return setPeopleError("Choose who to send this mail to.");
      const yes = await confirm({
        title: everyone ? "Broadcast to All" : "Confirm Recipients",
        text: everyone
          ? `This email will be sent to all ${people.length} users. Proceed?`
          : `Send to ${chosen.length} ${chosen.length === 1 ? "user" : "users"}?`,
        confirmText: "Yes, send it!",
      });
      if (yes) send.mutate({ ...values, broadcast: everyone, userIds: chosen });
    },
    () => notify.error("Please fill all required fields correctly.", "Validation Error"),
  );

  const tokens = (placeholders.data ?? []).map((p) => ({ label: p.title, value: p.placeholder }));
  return (
    <>
      {(send.isPending || recipients.isPending) && <Loader />}
      <PageTitle
        title="Custom Mails"
        breadcrumbs={[
          { label: "Dashboard" },
          { label: "Mail Management" },
          { label: "Custom Mails", active: true },
        ]}
      />
      <Card>
        <CardBody>
          <form noValidate onSubmit={(e) => e.preventDefault()} className="space-y-5">
            <Field label="To" error={peopleError}>
              <Combobox
                aria-label="Add a recipient"
                placeholder="Search and select users"
                searchPlaceholder="Search users..."
                options={options}
                value=""
                onChange={addPerson}
              />
            </Field>

            <div>
              <p className="mb-1 font-medium">Selected Users:</p>
              {!everyone && chosen.length === 0 && <p className="text-muted">No users selected</p>}
              <ul className="mt-2 flex flex-wrap gap-2" aria-label="Recipients">
                {everyone && (
                  <li className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 font-medium text-primary-foreground">
                    All Users
                    <button
                      type="button"
                      title="Remove User"
                      aria-label="Remove All Users"
                      onClick={() => setEveryone(false)}
                    >
                      <X className="size-3.5" aria-hidden />
                    </button>
                  </li>
                )}
                {chosen.map((id) => {
                  const person = people.find((p) => p.id === id);
                  const name = person ? nameOf(person) : String(id);
                  return (
                    <li
                      key={id}
                      className="inline-flex items-center gap-2 rounded-full bg-primary px-3 py-1.5 font-medium text-primary-foreground"
                    >
                      {name}
                      <button
                        type="button"
                        title="Remove User"
                        aria-label={`Remove ${name}`}
                        onClick={() => setChosen((ids) => ids.filter((x) => x !== id))}
                      >
                        <X className="size-3.5" aria-hidden />
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>

            <Field label="Custom Template">
              <Combobox
                aria-label="Custom Template"
                placeholder="Select Title"
                searchPlaceholder="Search templates..."
                emptyText="No templates found"
                clearable
                options={(templates.data ?? []).map((t) => ({
                  value: String(t.id),
                  label: t.title,
                }))}
                value={pickedTemplate}
                onChange={pickTemplate}
              />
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
            <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
              <Button variant="navy" onClick={submit} disabled={send.isPending}>
                {everyone
                  ? "Broadcast to All"
                  : chosen.length > 0
                    ? `Send to ${chosen.length} ${chosen.length === 1 ? "User" : "Users"}`
                    : "Send"}
              </Button>
              <Button variant="secondary" onClick={cancel} disabled={send.isPending}>
                Cancel
              </Button>
            </div>
          </form>
        </CardBody>
      </Card>
    </>
  );
}
