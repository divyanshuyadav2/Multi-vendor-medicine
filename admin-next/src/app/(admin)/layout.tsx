import { ChatButton } from "@/features/chat/ChatButton";
import { ChatMenuItem } from "@/features/chat/ChatMenuItem";
import { AdminShell } from "@/shared/layout/AdminShell";

export default function AdminLayout({ children }: { children: React.ReactNode }) {
  return (
    <AdminShell topbarActions={<ChatButton />} chatMenuItem={<ChatMenuItem />}>
      {children}
    </AdminShell>
  );
}
