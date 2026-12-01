import type { Metadata } from "next";
import { LoginPage } from "@/features/login/login-page";

export const metadata: Metadata = { title: "RescueTap · Sign in" };

export default async function Page({ searchParams }: { searchParams: Promise<{ state?: string }> }) {
  const { state } = await searchParams;
  return <LoginPage forced={state} />;
}
