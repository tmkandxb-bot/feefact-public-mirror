"use client";

import { useEffect, useId, useState, type FormEvent, type ReactNode } from "react";
import { trackFunnelEvent } from "../../lib/funnel";
import { hasWaitlistUnlock, submitWaitlist } from "./waitlist";

export default function WaitlistGate({ source, children }: { source: string; children: ReactNode }) {
  const emailId = useId();
  const [email, setEmail] = useState("");
  const [unlocked, setUnlocked] = useState(false);
  const [pending, setPending] = useState(false);
  const [error, setError] = useState("");

  useEffect(() => { setUnlocked(hasWaitlistUnlock()); }, []);

  async function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setPending(true);
    setError("");
    try {
      await submitWaitlist(email, source);
      setUnlocked(true);
    } catch (error) {
      setError(error instanceof Error ? error.message : "Could not join the waitlist. Please try again.");
    } finally {
      setPending(false);
    }
  }

  return <details className="mt-6 rounded-lg border border-slate-200 p-4">
    <summary className="cursor-pointer font-semibold text-indigo-700">View full breakdown</summary>
    {unlocked ? <>
      {children}
      <p className="mt-4 text-sm"><a className="font-semibold text-indigo-700 underline" href="/pricing/" onClick={() => trackFunnelEvent("checkout_click", { plan: "pro_monthly" })}>Pro — $9.90/month</a></p>
    </> : <form className="mt-4 space-y-3" onSubmit={submit} noValidate>
      <p className="text-sm text-slate-600">Join the FeeFact Pro waitlist to unlock the full breakdown. No payment required.</p>
      <div>
        <label htmlFor={emailId} className="mb-1 block text-sm font-semibold">Email address</label>
        <input id={emailId} type="email" autoComplete="email" required value={email} onChange={event => setEmail(event.target.value)}
          className="w-full rounded-lg border border-slate-300 px-3 py-2" />
      </div>
      <button type="submit" disabled={pending} className="rounded-lg bg-indigo-700 px-4 py-2 text-sm font-semibold text-white disabled:opacity-60">{pending ? "Joining…" : "Join waitlist and unlock"}</button>
      {error && <p role="alert" className="text-sm text-red-700">{error}</p>}
    </form>}
  </details>;
}
