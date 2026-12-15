"use client";

import { zodResolver } from "@hookform/resolvers/zod";
import { useQuery } from "@tanstack/react-query";
import { Send, Store } from "lucide-react";
import { Controller, useForm, useWatch } from "react-hook-form";
import { useSessionStore } from "@/core/auth";
import { useT } from "@/core/i18n";
import { useConfirm } from "@/shared/confirm/ConfirmProvider";
import { Field } from "@/shared/forms/Field";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { Alert } from "@/shared/ui/Alert";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Input } from "@/shared/ui/Input";
import { Spinner } from "@/shared/ui/Loader";
import { NativeSelect } from "@/shared/ui/NativeSelect";
import { Textarea } from "@/shared/ui/Textarea";
import { cn } from "@/shared/utils/cn";
import { BROADCAST_STORES_KEY, BROADCASTS_KEY, fetchBroadcastStores, sendBroadcast } from "./api";
import { CustomerPicker } from "./CustomerPicker";
import {
  buildBroadcastPayload,
  emptyNotification,
  MESSAGE_MAX,
  notificationSchema,
  sendsToCustomers,
  TITLE_MAX,
  type NotificationFormValues,
} from "./notificationForm";
import type { BroadcastStore } from "./types";

const BREADCRUMBS = [
  { label: "Dashboard" },
  { label: "Notification Management", href: "/notification-management/sent-notifications" },
  { label: "Send Notification", active: true },
];

/**
 * Send a push notification. An admin or sub admin sends to every customer or to customers they pick; a retailer or staff member
 * sends to the followers of one of their stores.
 */
export function SendNotificationPage() {
  const isAdmin = useSessionStore((s) => sendsToCustomers(s.user?.user_type));
  return (
    <>
      <PageTitle title="Send Notification" breadcrumbs={BREADCRUMBS} />
      {isAdmin ? <NotificationForm isAdmin stores={[]} /> : <StoreSender />}
    </>
  );
}

/** A retailer's form needs its stores first: loading, error and "no store" states come before the form. */
function StoreSender() {
  const t = useT();
  const stores = useQuery({
    queryKey: [BROADCAST_STORES_KEY],
    queryFn: ({ signal }) => fetchBroadcastStores(signal),
  });
  if (stores.isPending) {
    return (
      <Card>
        <CardBody>
          <p role="status" className="flex items-center gap-2 text-muted">
            <Spinner /> {t("Loading your stores…")}
          </p>
        </CardBody>
      </Card>
    );
  }
  if (stores.isError) {
    return (
      <Card>
        <CardBody className="space-y-3">
          <Alert tone="error">{t("Could not load your stores.")}</Alert>
          <Button variant="outline" onClick={() => void stores.refetch()}>
            Retry
          </Button>
        </CardBody>
      </Card>
    );
  }
  if (stores.data.length === 0) {
    return (
      <Card>
        <CardBody className="py-10 text-center">
          <Store className="mx-auto mb-3 size-10 text-muted" aria-hidden />
          <p className="font-medium">{t("You have no store to send notifications from.")}</p>
          <p className="text-sm text-muted">
            {t("Customers who follow one of your stores can be notified once you have a store.")}
          </p>
        </CardBody>
      </Card>
    );
  }
  return <NotificationForm isAdmin={false} stores={stores.data} />;
}

function Counter({ length, max }: { length: number; max: number }) {
  return (
    <span
      aria-live="polite"
      className={cn("text-xs", length > max ? "font-medium text-danger" : "text-muted")}
    >
      {length}/{max}
    </span>
  );
}

function NotificationForm({
  isAdmin,
  stores,
}: {
  isAdmin: boolean;
  stores: readonly BroadcastStore[];
}) {
  const t = useT();
  const confirm = useConfirm();
  const blank = emptyNotification(isAdmin, stores);
  const {
    register,
    control,
    handleSubmit,
    reset,
    formState: { errors },
  } = useForm<NotificationFormValues>({
    resolver: zodResolver(notificationSchema),
    mode: "onTouched",
    defaultValues: blank,
  });
  const [audience, title, message, storeId] = useWatch({
    control,
    name: ["audience", "title", "message", "store_id"],
  });
  const store = stores.find((s) => String(s.store_id) === storeId);

  const send = useApiMutation({
    run: sendBroadcast,
    refresh: [[BROADCASTS_KEY]],
    feedback: "toast",
    onDone: () => reset(blank),
  });

  const question = (v: NotificationFormValues) => {
    if (v.audience === "all") return t("Send to all customers?");
    if (v.audience === "selected")
      return v.customers.length === 1
        ? t("Send to 1 customer?")
        : t("Send to {count} customers?", { count: v.customers.length });
    const target = stores.find((s) => String(s.store_id) === v.store_id);
    return t("Send to followers of {store}?", { store: target?.store_name ?? "" });
  };

  const submit = handleSubmit(async (values) => {
    const target = stores.find((s) => String(s.store_id) === values.store_id);
    const yes = await confirm({
      title: question(values),
      text:
        values.audience === "followers" && target
          ? t("{count} followers will receive this notification.", {
              count: target.follower_count,
            })
          : t("This cannot be undone once it is sent."),
      confirmText: t("Yes, send it"),
      tone: "primary",
    });
    if (yes) send.mutate(buildBroadcastPayload(values));
  });

  return (
    <Card>
      <CardBody>
        <form noValidate onSubmit={submit} className="space-y-5">
          {isAdmin ? (
            <fieldset className="space-y-2">
              <legend className="mb-1 text-sm font-medium text-heading">{t("Send to")}</legend>
              <div className="flex flex-wrap gap-6">
                {(
                  [
                    ["all", "All customers"],
                    ["selected", "Selected customers"],
                  ] as const
                ).map(([value, label]) => (
                  <label key={value} className="inline-flex items-center gap-2">
                    <input type="radio" value={value} {...register("audience")} />
                    {t(label)}
                  </label>
                ))}
              </div>
              {audience === "selected" && (
                <div className="pt-2">
                  <Controller
                    control={control}
                    name="customers"
                    render={({ field }) => (
                      <CustomerPicker
                        value={field.value}
                        onChange={(next) => {
                          field.onChange(next);
                          field.onBlur(); // validate the list as soon as it changes
                        }}
                        invalid={!!errors.customers}
                      />
                    )}
                  />
                  {errors.customers?.message && (
                    <p role="alert" className="mt-1 text-xs text-danger">
                      {t(errors.customers.message)}
                    </p>
                  )}
                </div>
              )}
            </fieldset>
          ) : (
            <Field label="Store" required error={errors.store_id?.message}>
              <NativeSelect wrapperClassName="w-full sm:w-96" {...register("store_id")}>
                <option value="">{t("Select a store")}</option>
                {stores.map((s) => (
                  <option key={s.store_id} value={String(s.store_id)}>
                    {`${s.store_name} (${t("Followers: {count}", { count: s.follower_count })})`}
                  </option>
                ))}
              </NativeSelect>
              {store && (
                <p className="text-sm text-muted">
                  {t("Followers: {count}", { count: store.follower_count })}
                </p>
              )}
            </Field>
          )}

          <Field label="Title" required error={errors.title?.message}>
            <Input placeholder="Enter a short title" {...register("title")} />
            <div className="flex justify-end">
              <Counter length={title.length} max={TITLE_MAX} />
            </div>
          </Field>

          <Field label="Message" required error={errors.message?.message}>
            <Textarea rows={4} placeholder="Write the notification text" {...register("message")} />
            <div className="flex justify-end">
              <Counter length={message.length} max={MESSAGE_MAX} />
            </div>
          </Field>

          <div className="flex flex-wrap justify-end gap-2 border-t border-border pt-4">
            <Button
              type="button"
              variant="secondary"
              onClick={() => reset(blank)}
              disabled={send.isPending}
            >
              Reset
            </Button>
            <Button type="submit" variant="navy" disabled={send.isPending}>
              {send.isPending ? (
                <Spinner className="size-4" />
              ) : (
                <Send className="size-4" aria-hidden />
              )}
              {t("Send Notification")}
            </Button>
          </div>
        </form>
      </CardBody>
    </Card>
  );
}
