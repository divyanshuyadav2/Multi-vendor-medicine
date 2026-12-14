"use client";

import { Bell, ShoppingBag, Users } from "lucide-react";
import { useState } from "react";
import { DELETE_CONFIRM, useConfirm } from "@/shared/confirm/ConfirmProvider";
import { PageTitle } from "@/shared/layout/PageTitle";
import { notify } from "@/shared/notify/notifier";
import { Alert } from "@/shared/ui/Alert";
import { Button } from "@/shared/ui/Button";
import { Loader } from "@/shared/ui/Loader";
import { Modal } from "@/shared/ui/Modal";
import { StatCard } from "@/shared/ui/StatCard";

export function DialogsDemo() {
  const confirm = useConfirm();
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap gap-3">
        <Button
          variant="danger"
          onClick={async () =>
            (await confirm(DELETE_CONFIRM))
              ? notify.success("Attribute deleted successfully")
              : notify.info("Cancelled")
          }
        >
          Delete confirm
        </Button>
        <Button
          variant="outline"
          onClick={async () =>
            (await confirm({
              title: "Submit",
              text: "Send the form for review?",
              confirmText: "Yes, send it!",
              tone: "success",
            })) && notify.success("Sent")
          }
        >
          Custom confirm
        </Button>
        <Button variant="outline" onClick={() => setOpen(true)}>
          Open modal
        </Button>
        <Button
          variant="outline"
          onClick={() => {
            setLoading(true);
            setTimeout(() => setLoading(false), 2000);
          }}
        >
          Show loader (2s)
        </Button>
      </div>

      <div className="space-y-2">
        <Alert tone="success">
          You have successfully logged-in. Please wait while redirecting...
        </Alert>
        <Alert tone="error">The username or password is incorrect. Please try again.</Alert>
        <Alert tone="info">Your changes are saved automatically.</Alert>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard title="Orders" value="1,235" icon={ShoppingBag} />
        <StatCard title="Customers" value="48" icon={Users} />
        <StatCard title="Alerts" value="3" icon={Bell} />
      </div>

      <div className="rounded-lg border border-border p-4">
        <PageTitle
          title="Add Attribute"
          breadcrumbs={[
            { label: "Attribute", href: "/attribute/attribute-list" },
            { label: "Add Attribute", active: true },
          ]}
          hideBack
        />
      </div>

      <Modal
        open={open}
        onOpenChange={setOpen}
        title="Change Password"
        description="Enter your current and new password."
        footer={
          <>
            <Button variant="outline" onClick={() => setOpen(false)}>
              Cancel
            </Button>
            <Button onClick={() => setOpen(false)}>Save</Button>
          </>
        }
      >
        <p className="text-muted">Form fields go here (built in the next step).</p>
      </Modal>
      {loading && <Loader />}
    </div>
  );
}
