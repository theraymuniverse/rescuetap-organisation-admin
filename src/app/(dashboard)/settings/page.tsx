import type { Metadata } from "next";
import { SettingsPage, type SettingsTab } from "@/features/settings/settings-page";

export const metadata: Metadata = { title: "RescueTap · Settings" };

const TABS: SettingsTab[] = ["general", "seats", "notify", "security"];

export default async function Page({ searchParams }: { searchParams: Promise<{ tab?: string }> }) {
  const { tab } = await searchParams;
  const t = TABS.find((x) => x === tab) ?? "general";
  return <SettingsPage key={t} initialTab={t} />;
}
