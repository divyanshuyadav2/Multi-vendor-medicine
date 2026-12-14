"use client";

import { useQuery } from "@tanstack/react-query";
import { ArrowLeft, CheckCircle2, Info, XCircle } from "lucide-react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState } from "react";
import { usePermission } from "@/core/auth";
import { Card, CardBody } from "@/shared/ui/Card";
import { Loader } from "@/shared/ui/Loader";
import { Tabs } from "@/shared/ui/Tabs";
import { APPLICATION_KEY, fetchVendorApplication, VENDORS_KEY } from "../api";
import { CommentsDialog } from "../CommentsDialog";
import { useVendorActions } from "../useVendorActions";
import { vendorLabel } from "../vendorLabel";
import { CommentsPanel } from "./CommentsPanel";
import { DocumentsList } from "./DocumentsList";
import { SectionFields } from "./SectionFields";
import { sectionsFor } from "./sections";

/** A vendor's application read part by part, with the comments on each part and the decision (Angular `VendordetailsPanama`). */
export function VendorReviewPage({ vendorId }: { vendorId: number }) {
  const router = useRouter();
  const canEdit = usePermission("User Management", "EDIT");
  const [tab, setTab] = useState(0);
  const [asking, setAsking] = useState(false);
  const actions = useVendorActions({
    onDecided: () => router.push("/user-management/supplier-list"),
  });
  const application = useQuery({
    queryKey: [VENDORS_KEY, APPLICATION_KEY, vendorId],
    queryFn: ({ signal }) => fetchVendorApplication(vendorId, signal),
  });

  if (application.isPending) return <Loader />;
  if (application.isError)
    return (
      <div className="space-y-3">
        <p role="alert" className="text-danger">
          {application.error.message}
        </p>
        <Link href="/user-management/supplier-list" className="text-primary">
          Back to the vendors list
        </Link>
      </div>
    );

  const app = application.data;
  const sections = sectionsFor(app.user.country_id);
  const section = sections[tab];
  // The comments not yet mailed to the vendor, with the part of the application each is about.
  const waiting = sections.flatMap((s) =>
    app.comments[s.comments]
      .filter((c) => c.status === "0")
      .map((c) => ({ type: s.type, comment: c.comment })),
  );

  return (
    <>
      {actions.busy && <Loader />}
      <div className="mb-4 flex items-center gap-3">
        <Link
          href="/user-management/supplier-list"
          aria-label="Back to the vendors list"
          className="rounded-md p-1 hover:bg-surface-muted"
        >
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <h1 className="text-lg">{vendorLabel(app.user)}</h1>
        <span className="text-muted">{app.user.email}</span>
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardBody>
            <Tabs
              tabs={sections.map((section, i) => ({ id: i, label: section.title }))}
              value={tab}
              onChange={setTab}
              justified
              label="Application sections"
            />
            <SectionFields key={section.key} def={section} data={app[section.key]} />
            {section.key === "verification" && <DocumentsList documents={app.documents} />}
          </CardBody>
        </Card>
        <Card>
          <CardBody className="space-y-6">
            <h2 className="text-lg">Application Review</h2>
            <CommentsPanel
              key={section.key}
              vendorId={vendorId}
              type={section.type}
              comments={app.comments[section.comments]}
              canEdit={canEdit}
            />
            {canEdit && (
              <div className="flex items-start justify-between gap-3 pt-2">
                {app.user.status !== 2 && (
                  <button
                    type="button"
                    className="flex min-w-[5.5rem] flex-col items-center gap-1 rounded-md bg-success px-4 py-3 text-xs font-medium text-white hover:bg-success/90"
                    onClick={() => actions.approve(app.user)}
                  >
                    <CheckCircle2 className="size-4" aria-hidden />
                    Approve
                  </button>
                )}
                {app.user.status !== 3 && (
                  <button
                    type="button"
                    className="flex min-w-[5.5rem] items-center justify-center gap-1.5 rounded-md bg-danger px-4 py-2.5 text-xs font-medium text-white hover:bg-danger/90"
                    onClick={() => actions.disapprove(app.user)}
                  >
                    <XCircle className="size-4" aria-hidden />
                    Deny
                  </button>
                )}
                <button
                  type="button"
                  className="flex min-w-[5.5rem] flex-col items-center gap-1 rounded-md bg-info px-4 py-3 text-xs font-medium text-white hover:bg-info/90 disabled:pointer-events-none disabled:opacity-50"
                  disabled={waiting.length === 0}
                  onClick={() => setAsking(true)}
                >
                  <Info className="size-4" aria-hidden />
                  More Info{waiting.length > 0 ? ` (${waiting.length})` : ""}
                </button>
              </div>
            )}
          </CardBody>
        </Card>
      </div>
      {actions.dialog}
      <CommentsDialog
        open={asking}
        title="All Pending Comments"
        question={`Request more information from ${vendorLabel(app.user)}?`}
        intro="The vendor will be mailed these comments with a link to correct the application:"
        emptyText="There are no comments waiting to be sent."
        comments={waiting}
        confirmText="Request More Info"
        confirmVariant="primary"
        busy={actions.busy}
        onConfirm={() => {
          actions.requestMore(vendorId);
          setAsking(false);
        }}
        onClose={() => setAsking(false)}
      />
    </>
  );
}
