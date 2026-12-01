import type { Metadata } from "next";
import { EmergenciesPage } from "@/features/emergencies/emergencies-page";

export const metadata: Metadata = { title: "RescueTap · Emergencies" };

export default function Page() {
  return <EmergenciesPage />;
}
