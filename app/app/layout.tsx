import { AppShell } from "@/components/shell/AppShell";
import { requireUser } from "@/lib/auth";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const user = await requireUser();
  return <AppShell userName={user.isGuest ? "Guest" : user.displayName}>{children}</AppShell>;
}
