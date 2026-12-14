import type { LucideIcon } from "lucide-react";
import { Card, CardBody } from "./Card";

/** Port of `app-stat` (mini stat tile: caption, value, round icon). */
export function StatCard({
  title,
  value,
  icon: Icon,
}: {
  title: string;
  value: React.ReactNode;
  icon: LucideIcon;
}) {
  return (
    <Card>
      <CardBody className="flex items-center justify-between gap-4">
        <div>
          <p className="font-medium text-muted">{title}</p>
          <p className="text-xl font-semibold text-heading">{value}</p>
        </div>
        <span className="flex size-12 items-center justify-center rounded-full bg-primary text-primary-foreground">
          <Icon className="size-6" aria-hidden />
        </span>
      </CardBody>
    </Card>
  );
}
