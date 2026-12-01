import type { Metadata } from "next";
import { GatePage } from "@/features/verify/gate-page";

export const metadata: Metadata = { title: "RescueTap · Gate mode" };

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  return <GatePage forced={state} />;
}
