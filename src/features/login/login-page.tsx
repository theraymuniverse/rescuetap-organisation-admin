"use client";

import Link from "next/link";
import { useRouter } from "next/navigation";
import { useState, type FormEvent } from "react";
import { Icon, LogoMark, type IconName } from "@/components/icons";
import { Spinner } from "@/components/ui/page-state";
import { auth } from "@/lib/api";
import { EMAIL_RE } from "@/lib/format";

type View = "signin" | "forgot" | "sent";

const FEATURES: [IconName, string][] = [
  ["alert", "See every SOS the moment it is raised"],
  ["scan", "Verify visitors and drivers at the gate"],
  ["trend", "Spot hotspots with monthly analytics"],
];

/** `forced` = "wrong" | "locked" lets reviewers see the error states (?state=wrong). */
export function LoginPage({ forced }: { forced?: string }) {
  const router = useRouter();
  const [view, setView] = useState<View>("signin");
  const [email, setEmail] = useState("");
  const [pw, setPw] = useState("");
  const [show, setShow] = useState(false);
  const [remember, setRemember] = useState(true);
  const [tried, setTried] = useState(false);
  const [fTried, setFTried] = useState(false);
  const [signing, setSigning] = useState(false);
  const [sending, setSending] = useState(false);

  const locked = forced === "locked";
  const wrongPw = forced === "wrong";
  const emailOk = EMAIL_RE.test(email.trim());
  const pwOk = pw.length >= 8;
  const emailErr = email.trim() ? "Enter a valid email address, like name@organization.com" : "Enter your email address";
  const pwErr = pw ? "Your password is at least 8 characters" : "Enter your password";
  const showEmailErr = tried && !emailOk;
  const showPwErr = tried && !pwOk;

  const submit = async (e: FormEvent) => {
    e.preventDefault();
    setTried(true);
    if (!emailOk || !pwOk || locked) return;
    setSigning(true);
    try {
      await auth.signIn(email.trim(), pw);
      router.push("/overview");
      router.refresh();
    } catch {
      setSigning(false);
    }
  };

  const sendReset = async (e: FormEvent) => {
    e.preventDefault();
    if (!emailOk) {
      setFTried(true);
      return;
    }
    setSending(true);
    await auth.sendReset();
    setSending(false);
    setView("sent");
  };

  const borderFor = (err: boolean) => (err ? "#F04438" : wrongPw ? "#FDA29B" : undefined);

  return (
    <div className="flex min-h-screen flex-wrap bg-white text-ink">
      <section
        aria-label="About RescueTap"
        className="relative flex min-h-[320px] flex-[1_1_480px] flex-col justify-between gap-10 overflow-hidden bg-brand p-[clamp(28px,5vw,64px)] text-white"
      >
        <svg viewBox="0 0 400 400" aria-hidden="true" className="absolute -right-[120px] -bottom-[120px] size-[460px] opacity-[0.12]">
          <circle cx="200" cy="210" r="140" fill="none" stroke="#FFFFFF" strokeWidth="60" strokeDasharray="680 200" transform="rotate(115 200 210)" />
        </svg>
        <div className="flex items-center gap-3">
          <span className="flex size-12 items-center justify-center rounded-[14px] bg-white">
            <LogoMark />
          </span>
          <span className="font-display text-2xl font-bold">RescueTap</span>
        </div>
        <div className="relative flex max-w-[460px] flex-col gap-[18px]">
          <h1 className="m-0 font-display text-[clamp(30px,3.4vw,42px)] leading-[1.15] font-semibold">
            Keep your people safe, one tap at a time.
          </h1>
          <p className="m-0 text-base leading-relaxed">
            The organization dashboard for live SOS alerts, visitor passes, vehicle checks and incident analytics.
          </p>
          <ul className="m-0 mt-2 flex list-none flex-col gap-3 p-0">
            {FEATURES.map(([icon, text]) => (
              <li key={text} className="flex items-center gap-3 text-sm font-semibold">
                <span className="flex size-8 items-center justify-center rounded-[10px] bg-white/[0.18]">
                  <Icon name={icon} size={16} />
                </span>
                {text}
              </li>
            ))}
          </ul>
        </div>
        <span className="relative text-xs">© 2026 RescueTap · One Tap, Save Lives.</span>
      </section>

      <section aria-label="Sign in" className="flex flex-[1_1_480px] items-center justify-center bg-white px-4 py-[clamp(28px,5vw,64px)]">
        <div className="flex w-full max-w-[420px] flex-col gap-6">
          {view === "signin" && (
            <form onSubmit={submit} noValidate className="flex flex-col gap-6">
              <div className="flex flex-col gap-2">
                <h2 className="m-0 font-display text-[28px] font-semibold">Welcome back</h2>
                <p className="m-0 text-[15px] text-muted">Sign in to your organization&apos;s dashboard.</p>
              </div>

              {wrongPw && (
                <div role="alert" className="flex gap-2.5 rounded-xl border border-[#FECDCA] bg-danger-soft px-3.5 py-3 text-[13px] leading-normal text-[#912018]">
                  <Icon name="alertCircle" className="mt-px flex-none" />
                  <span>
                    <b>That email and password don&apos;t match.</b> You have 2 tries left before sign-in is paused for 15 minutes.
                  </span>
                </div>
              )}
              {locked && (
                <div role="alert" className="flex gap-2.5 rounded-xl border border-[#FEDF89] bg-warn-soft px-3.5 py-3 text-[13px] leading-normal text-[#93370D]">
                  <Icon name="lock" className="mt-px flex-none" />
                  <span>
                    <b>Sign-in paused for 14:52.</b> Too many wrong passwords. Reset your password to get in sooner.
                  </span>
                </div>
              )}

              <div className="flex flex-col gap-4">
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
                  Email
                  <input
                    className="inp !h-[46px]"
                    type="email"
                    autoComplete="email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="you@organization.com"
                    aria-invalid={showEmailErr}
                    style={{ borderColor: borderFor(showEmailErr) }}
                  />
                  {showEmailErr && <span className="text-xs font-medium text-danger-ink">{emailErr}</span>}
                </label>
                <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
                  Password
                  <span className="relative block">
                    <input
                      className="inp !h-[46px] !pr-12"
                      type={show ? "text" : "password"}
                      autoComplete="current-password"
                      value={pw}
                      onChange={(e) => setPw(e.target.value)}
                      placeholder="At least 8 characters"
                      aria-invalid={showPwErr}
                      style={{ borderColor: borderFor(showPwErr) }}
                    />
                    <button
                      type="button"
                      onClick={() => setShow(!show)}
                      aria-label={show ? "Hide password" : "Show password"}
                      className="absolute top-1.5 right-1.5 flex size-[34px] items-center justify-center rounded-lg text-muted"
                    >
                      <Icon name="eye" />
                    </button>
                  </span>
                  {showPwErr && <span className="text-xs font-medium text-danger-ink">{pwErr}</span>}
                </label>
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <label className="flex cursor-pointer items-center gap-2 text-[13px] text-ink-2">
                    <input type="checkbox" checked={remember} onChange={() => setRemember(!remember)} className="size-4 accent-brand" />
                    Keep me signed in for 30 days
                  </label>
                  <button
                    type="button"
                    onClick={() => {
                      setView("forgot");
                      setFTried(false);
                    }}
                    className="py-1 text-[13px] font-semibold text-brand"
                  >
                    Forgot password?
                  </button>
                </div>
              </div>

              <button type="submit" className="btn btn-p !h-[46px] w-full !text-sm !font-bold" disabled={signing || locked}>
                {signing && <Spinner />}
                {signing ? "Signing in…" : "Sign in"}
              </button>

              <p className="m-0 text-center text-[13px] text-muted">
                New organization?{" "}
                <Link href="mailto:sales@rescuetap.com" className="font-semibold text-brand no-underline hover:text-brand-dark">
                  Talk to the RescueTap team
                </Link>
              </p>
            </form>
          )}

          {view === "forgot" && (
            <form onSubmit={sendReset} noValidate className="flex flex-col gap-6">
              <button
                type="button"
                onClick={() => {
                  setView("signin");
                  setTried(false);
                }}
                className="flex items-center gap-1.5 self-start text-[13px] font-semibold text-muted"
              >
                <Icon name="chevronLeft" size={16} />
                Back to sign in
              </button>
              <div className="flex flex-col gap-2">
                <h2 className="m-0 font-display text-[28px] font-semibold">Reset your password</h2>
                <p className="m-0 text-[15px] leading-normal text-muted">
                  Enter the email you sign in with. We&apos;ll send you a link to choose a new password.
                </p>
              </div>
              <label className="flex flex-col gap-1.5 text-[13px] font-semibold text-ink-2">
                Email
                <input
                  className="inp !h-[46px]"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@organization.com"
                  aria-invalid={fTried && !emailOk}
                />
                {fTried && !emailOk && <span className="text-xs font-medium text-danger-ink">{emailErr}</span>}
              </label>
              <button type="submit" className="btn btn-p !h-[46px] w-full !text-sm !font-bold" disabled={sending}>
                {sending && <Spinner />}
                {sending ? "Sending link…" : "Send reset link"}
              </button>
            </form>
          )}

          {view === "sent" && (
            <div className="flex flex-col items-start gap-5">
              <span className="flex size-14 items-center justify-center rounded-2xl bg-ok-soft text-ok-ink">
                <Icon name="mail" size={26} />
              </span>
              <div className="flex flex-col gap-2">
                <h2 className="m-0 font-display text-[28px] font-semibold">Check your inbox</h2>
                <p className="m-0 text-[15px] leading-relaxed text-muted">
                  We sent a reset link to <b className="text-ink">{email}</b>. It expires in 30 minutes. Check your spam folder if it
                  isn&apos;t there in a minute.
                </p>
              </div>
              <button type="button" className="btn btn-p !h-[46px] w-full !text-sm !font-bold" onClick={() => setView("signin")}>
                Back to sign in
              </button>
              <span className="text-[13px] text-muted">Didn&apos;t get it? You can resend in 0:30.</span>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
