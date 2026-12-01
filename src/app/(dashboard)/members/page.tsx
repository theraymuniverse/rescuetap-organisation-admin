import type { Metadata } from "next";
import { MembersPage } from "@/features/members/members-page";

export const metadata: Metadata = { title: "RescueTap · Members" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <MembersPage key={q ?? ""} initialQuery={q ?? ""} />;
}
