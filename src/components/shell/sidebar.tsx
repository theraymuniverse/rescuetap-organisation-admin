"use client";

import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { Icon, LogoMark, type IconName } from "../icons";
import { selectActiveAlerts, selectDriverCount, selectSeatsUsed, useDb } from "@/lib/api/db";
import { auth } from "@/lib/api";
import { MEMBER_SEATS } from "@/lib/mock/members";
import { DRIVER_SLOTS } from "@/lib/mock/drivers";

const MAIN: { href: string; label: string; icon: IconName; badge?: boolean }[] = [
  { href: "/overview", label: "Overview", icon: "dashboard" },
  { href: "/emergencies", label: "Emergencies", icon: "alert", badge: true },
  { href: "/visitors", label: "Visitors", icon: "userCheck" },
  { href: "/vehicles", label: "Vehicles", icon: "car" },
  { href: "/members", label: "Members", icon: "users" },
];

function NavItem({
  href,
  label,
  icon,
  active,
  badge,
  onNavigate,
}: {
  href: string;
  label: string;
  icon: IconName;
  active: boolean;
  badge?: number;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      className={`relative flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm no-underline ${
        active ? "bg-brand-soft font-semibold text-brand" : "font-medium text-ink-2 hover:bg-canvas"
      }`}
    >
      <span
        className={`absolute top-2 bottom-2 -left-4 w-[3px] rounded-r-[3px] ${active ? "bg-brand" : "bg-transparent"}`}
      />
      <Icon name={icon} size={20} />
      <span className="flex-1">{label}</span>
      {!!badge && (
        <span
          aria-label={`${badge} active emergencies`}
          className="flex h-5 min-w-[22px] items-center justify-center rounded-[10px] bg-brand px-[7px] text-[11px] font-bold text-white"
        >
          {badge}
        </span>
      )}
    </Link>
  );
}

function Meter({ label, used, total }: { label: string; used: number; total: number }) {
  return (
    <div className="flex flex-col gap-1.5">
      <div className="flex justify-between text-xs">
        <span>{label}</span>
        <span className="font-bold">
          {used} / {total}
        </span>
      </div>
      <div className="h-1.5 overflow-hidden rounded-[3px] bg-white/30">
        <div className="h-full rounded-[3px] bg-white" style={{ width: `${Math.min(100, Math.round((used / total) * 100))}%` }} />
      </div>
    </div>
  );
}

export function Sidebar({ onNavigate }: { onNavigate?: () => void }) {
  const path = usePathname();
  const router = useRouter();
  const alerts = useDb(selectActiveAlerts);
  const users = useDb(selectSeatsUsed);
  const drivers = useDb(selectDriverCount);

  const logout = () => {
    auth.signOut();
    router.push("/login");
  };

  return (
    <aside className="flex min-h-full w-full flex-col gap-[22px] bg-white px-4 py-[22px]">
      <Link href="/overview" onClick={onNavigate} className="flex items-center gap-2.5 px-1.5 no-underline">
        <LogoMark />
        <span className="flex flex-col">
          <span className="font-display text-lg leading-[1.1] font-bold text-navy">RescueTap</span>
          <span className="text-[11px] text-subtle">One Tap, Save Lives.</span>
        </span>
      </Link>

      <div className="flex flex-col gap-1.5">
        <span className="px-3 text-[11px] font-semibold tracking-[0.06em] text-subtle">MAIN MENU</span>
        <nav aria-label="Main" className="flex flex-col gap-0.5">
          {MAIN.map((n) => (
            <NavItem
              key={n.href}
              {...n}
              active={path.startsWith(n.href)}
              badge={n.badge ? alerts : undefined}
              onNavigate={onNavigate}
            />
          ))}
        </nav>
      </div>

      <div className="flex flex-col gap-1.5">
        <span className="px-3 text-[11px] font-semibold tracking-[0.06em] text-subtle">GENERAL</span>
        <nav aria-label="General" className="flex flex-col gap-0.5">
          <NavItem href="/settings" label="Settings" icon="settings" active={path.startsWith("/settings")} onNavigate={onNavigate} />
          <a
            href="mailto:support@rescuetap.com"
            className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-sm font-medium text-ink-2 no-underline hover:bg-canvas"
          >
            <Icon name="help" size={20} />
            Help &amp; support
          </a>
          <button
            type="button"
            onClick={logout}
            className="flex items-center gap-3 rounded-[10px] px-3 py-2.5 text-left text-sm font-medium text-ink-2 hover:bg-canvas"
          >
            <Icon name="logout" size={20} />
            Log out
          </button>
        </nav>
      </div>

      <div className="mt-2 flex flex-col gap-3 rounded-2xl bg-brand p-[18px] text-white">
        <span className="text-sm font-bold">Seats in use</span>
        <Meter label="Members" used={users} total={MEMBER_SEATS} />
        <Meter label="Drivers" used={drivers} total={DRIVER_SLOTS} />
        <Link
          href="/settings?tab=seats"
          onClick={onNavigate}
          className="flex h-[38px] items-center justify-center rounded-[10px] bg-white text-[13px] font-bold text-brand no-underline"
        >
          Request more seats
        </Link>
      </div>
    </aside>
  );
}
