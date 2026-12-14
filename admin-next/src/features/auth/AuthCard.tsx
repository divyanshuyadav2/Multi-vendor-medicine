import Image from "next/image";
import { Card, CardBody } from "@/shared/ui/Card";

/** The page frame of every sign-in screen: centred card, logo on the sidebar color, a title and a line of help. */
export function AuthCard({
  title,
  subtitle,
  children,
}: {
  title: string;
  subtitle: string;
  children: React.ReactNode;
}) {
  return (
    <main className="flex min-h-screen items-center justify-center p-4">
      <Card className="w-full max-w-md overflow-hidden">
        <div className="flex justify-center bg-sidebar py-5">
          <Image src="/images/curemedz-logo.png" alt="Curemedz" width={190} height={49} priority className="rounded bg-white px-3 py-1.5" />
        </div>
        <CardBody className="space-y-5 p-6">
          <div>
            <h1 className="text-xl">{title}</h1>
            <p className="text-muted">{subtitle}</p>
          </div>
          {children}
        </CardBody>
      </Card>
    </main>
  );
}
