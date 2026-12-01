import { ToastProvider } from "@/components/ui/toast";

export default function VerifyLayout({ children }: { children: React.ReactNode }) {
  return <ToastProvider>{children}</ToastProvider>;
}
