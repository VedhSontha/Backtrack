import type { Metadata } from "next";
import { PageHeader } from "@/components/shell/AppShell";
import { AccountPanel, DemoPanel, LanguagePanel } from "@/components/settings/SettingsPanels";
import { requireUser } from "@/lib/auth";
import { AccessibilityPanel } from "@/components/settings/AccessibilityPanel";

export const metadata: Metadata = { title: "Settings" };

export default async function SettingsPage() {
  const user = await requireUser("/app/settings");
  return (
    <>
      <PageHeader title="Settings" />
      <div className="px-5 md:px-10 pb-12 grid gap-5 max-w-3xl">
        <AccountPanel isGuest={user.isGuest} email={user.email} />
        <AccessibilityPanel />
        <LanguagePanel />
        <DemoPanel />
      </div>
    </>
  );
}
