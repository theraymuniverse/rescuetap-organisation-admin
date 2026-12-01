import type { Metadata } from "next";
import { VisitorsPage } from "@/features/visitors/visitors-page";

export const metadata: Metadata = { title: "RescueTap · Visitors" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <VisitorsPage key={q ?? ""} initialQuery={q ?? ""} />;
}
