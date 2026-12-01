import type { Metadata } from "next";
import { VehiclesPage } from "@/features/vehicles/vehicles-page";

export const metadata: Metadata = { title: "RescueTap · Vehicles" };

export default async function Page({ searchParams }: { searchParams: Promise<{ q?: string }> }) {
  const { q } = await searchParams;
  return <VehiclesPage key={q ?? ""} initialQuery={q ?? ""} />;
}
