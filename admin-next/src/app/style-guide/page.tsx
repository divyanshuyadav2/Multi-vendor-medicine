import { notFound } from "next/navigation";
import { ThemeToggle } from "@/core/theme/ThemeToggle";
import { Button } from "@/shared/ui/Button";
import { Card, CardBody, CardHeader } from "@/shared/ui/Card";
import { Suspense } from "react";
import { DialogsDemo } from "./DialogsDemo";
import { FormDemo } from "./FormDemo";
import { ListDemo } from "./ListDemo";
import { ToastDemo } from "./ToastDemo";
import { UploadDemo } from "./UploadDemo";

const COLORS = ["primary", "secondary", "success", "info", "warning", "danger"] as const;
const VARIANTS = [
  "primary",
  "secondary",
  "success",
  "danger",
  "warning",
  "outline",
  "ghost",
] as const;

/** A page for reviewing the look while developing: it does not exist in a production build. */
export default function StyleGuidePage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main className="mx-auto max-w-5xl space-y-6 p-6">
      <div className="flex items-center justify-between">
        <h1 className="text-2xl">Style guide</h1>
        <ThemeToggle />
      </div>

      <Card>
        <CardHeader>
          <h2 className="text-base">Colors</h2>
        </CardHeader>
        <CardBody className="grid grid-cols-2 gap-3 sm:grid-cols-3 md:grid-cols-6">
          {COLORS.map((c) => (
            <div key={c} className="space-y-1">
              <div className="h-14 rounded-md" style={{ background: `var(--${c})` }} />
              <p className="text-xs capitalize text-muted">{c}</p>
            </div>
          ))}
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base">Buttons</h2>
        </CardHeader>
        <CardBody className="flex flex-wrap gap-3">
          {VARIANTS.map((v) => (
            <Button key={v} variant={v} className="capitalize">
              {v}
            </Button>
          ))}
          <Button size="sm">Small</Button>
          <Button size="lg">Large</Button>
          <Button disabled>Disabled</Button>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base">Notifications</h2>
        </CardHeader>
        <CardBody className="flex flex-wrap gap-3">
          <ToastDemo />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base">Form kit (react-hook-form + zod)</h2>
        </CardHeader>
        <CardBody>
          <FormDemo />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base">Uploads, cropper, stepper</h2>
        </CardHeader>
        <CardBody>
          <UploadDemo />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base">Dialogs, feedback, stats, page title</h2>
        </CardHeader>
        <CardBody>
          <DialogsDemo />
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base">List kit (live demo, state in the URL)</h2>
        </CardHeader>
        <CardBody>
          <Suspense fallback={<p className="text-muted">Loading...</p>}>
            <ListDemo />
          </Suspense>
        </CardBody>
      </Card>

      <Card>
        <CardHeader>
          <h2 className="text-base">Typography</h2>
        </CardHeader>
        <CardBody className="space-y-2">
          <h1 className="text-3xl">Heading one</h1>
          <h2 className="text-2xl">Heading two</h2>
          <h3 className="text-xl">Heading three</h3>
          <p>
            Body text uses Poppins at 14px.{" "}
            <span className="text-muted">Muted text for hints and captions.</span>
          </p>
        </CardBody>
      </Card>
    </main>
  );
}
