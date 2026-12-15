"use client";

import { keepPreviousData, useQuery } from "@tanstack/react-query";
import dayjs from "dayjs";
import { Plus, Trash2 } from "lucide-react";
import Link from "next/link";
import { useState } from "react";
import { Can } from "@/core/auth";
import { useT } from "@/core/i18n";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { useApiMutation } from "@/shared/hooks/useApiMutation";
import { PageTitle } from "@/shared/layout/PageTitle";
import { DataTable, type Column } from "@/shared/list/DataTable";
import { Pagination } from "@/shared/list/Pagination";
import { ResultsPerPage } from "@/shared/list/ResultsPerPage";
import { Alert } from "@/shared/ui/Alert";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody } from "@/shared/ui/Card";
import { Spinner } from "@/shared/ui/Loader";
import { BROADCASTS_KEY, deleteBroadcast, fetchBroadcasts, NOTIFICATION_MODULE } from "./api";
import type { Audience, Broadcast } from "./types";

const AUDIENCE: Record<Audience, string> = {
  all: "All customers",
  selected: "Selected customers",
  followers: "Store followers",
};

/** Sent times come in UTC and are shown in the viewer's own time. */
const when = (iso: string | null) => (iso ? dayjs(iso).format("DD MMM YYYY, hh:mm A") : "—");

/** The broadcasts sent so far (an admin sees all, a retailer those of its stores), newest first, with delete. */
export function SentNotificationsPage() {
  const t = useT();
  const confirm = useConfirm();
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);
  const list = useQuery({
    queryKey: [BROADCASTS_KEY, page, perPage],
    queryFn: ({ signal }) => fetchBroadcasts(page, perPage, signal),
    placeholderData: keepPreviousData,
  });
  const rows = list.data?.records ?? [];
  const remove = useApiMutation({
    run: deleteBroadcast,
    refresh: [[BROADCASTS_KEY]],
    feedback: "toast",
    // the last row of a later page is gone: show the page before it
    onDone: () => {
      if (rows.length === 1 && page > 1) setPage(page - 1);
    },
  });

  async function onDelete(b: Broadcast) {
    const yes = await confirm({
      ...DELETE_CONFIRM,
      title: t("Delete"),
      text: t('Delete the notification "{title}" from the history?', { title: b.title }),
      confirmText: t("Delete"),
    });
    if (yes) remove.mutate(b.id);
  }

  const columns: Column<Broadcast>[] = [
    {
      key: "no",
      header: "#",
      cell: (_b, i) => (page - 1) * perPage + i + 1,
      className: "w-12",
    },
    { key: "title", header: "Title", cell: (b) => <span className="font-medium">{b.title}</span> },
    {
      key: "message",
      header: "Message",
      cell: (b) => <p className="max-w-md whitespace-pre-wrap break-words">{b.message}</p>,
    },
    { key: "audience", header: "Audience", cell: (b) => t(AUDIENCE[b.audience] ?? b.audience) },
    { key: "store", header: "Store", cell: (b) => b.store_name || "—" },
    { key: "recipients", header: "Recipients", cell: (b) => b.recipient_count },
    {
      key: "date",
      header: "Date",
      cell: (b) => <span className="whitespace-nowrap">{when(b.created_at)}</span>,
    },
    { key: "sender", header: "Sender", cell: (b) => b.sender_name || "—" },
    {
      key: "actions",
      header: "Action",
      cell: (b) => (
        <Can module={NOTIFICATION_MODULE} action="DELETE" fallback="—">
          <Button
            size="sm"
            variant="danger"
            onClick={() => void onDelete(b)}
            disabled={remove.isPending}
            aria-label={t("Delete {title}", { title: b.title })}
            title={t("Delete")}
          >
            <Trash2 className="size-4" aria-hidden />
          </Button>
        </Can>
      ),
    },
  ];

  return (
    <>
      <PageTitle
        title="Sent Notifications"
        breadcrumbs={[
          { label: "Dashboard" },
          { label: "Notification Management" },
          { label: "Sent Notifications", active: true },
        ]}
      />
      <Card>
        <CardBody className="space-y-4">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <ResultsPerPage
              value={perPage}
              onChange={(n) => {
                setPerPage(n);
                setPage(1);
              }}
            />
            <Can module={NOTIFICATION_MODULE} action="ADD">
              <Button asChild variant="success">
                <Link href="/notification-management/send-notification">
                  <Plus className="size-4" aria-hidden /> {t("Send Notification")}
                </Link>
              </Button>
            </Can>
          </div>
          {list.isPending ? (
            <p role="status" className="flex items-center gap-2 py-10 text-muted">
              <Spinner /> {t("Loading sent notifications…")}
            </p>
          ) : list.isError ? (
            <div className="space-y-3">
              <Alert tone="error">{t("Could not load the sent notifications.")}</Alert>
              <Button variant="outline" onClick={() => void list.refetch()}>
                Retry
              </Button>
            </div>
          ) : (
            <>
              <DataTable
                columns={columns}
                rows={rows}
                getRowId={(b) => b.id}
                loading={list.isFetching}
                emptyText="No notifications have been sent yet."
                keepValues
              />
              <Pagination
                page={page}
                perPage={perPage}
                total={list.data.total}
                onPageChange={setPage}
              />
            </>
          )}
        </CardBody>
      </Card>
    </>
  );
}
