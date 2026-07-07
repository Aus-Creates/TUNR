"use client";

import { LogIn, Mail, UserPlus } from "lucide-react";
import { useRouter, useSearchParams } from "next/navigation";
import { useState } from "react";
import { BrandLogo } from "@/components/BrandLogo";

export function AuthPanel() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const next = searchParams.get("next") || "/builds";
  const [mode, setMode] = useState<"signin" | "signup">("signin");
  const [email, setEmail] = useState("demo@tunr.local");
  const [password, setPassword] = useState("tunr-demo-admin");
  const [name, setName] = useState("TUNR User");
  const [message, setMessage] = useState<string | null>(null);
  const [devLink, setDevLink] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  async function submitAuth() {
    setBusy(true);
    setMessage(null);
    setDevLink(null);
    try {
      const response = await fetch(`/api/account/${mode}`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, password, name }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Authentication failed.");
      router.push(next);
      router.refresh();
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Authentication failed.");
    } finally {
      setBusy(false);
    }
  }

  async function requestMagicLink() {
    setBusy(true);
    setMessage(null);
    setDevLink(null);
    try {
      const response = await fetch("/api/account/magic-link", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Magic link failed.");
      setMessage(data.message);
      setDevLink(data.devMagicLink);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Magic link failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="mx-auto max-w-xl rounded-lg border border-[#263241] bg-[#111821] p-5">
      <div className="mb-5 flex items-center justify-between gap-4">
        <BrandLogo variant="dark-background" size="md" />
        <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-3 py-1 text-xs font-semibold uppercase tracking-[0.14em] text-[#9BA8B5]">Beta access</span>
      </div>
      <div className="flex gap-2">
        <button type="button" onClick={() => setMode("signin")} className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold ${mode === "signin" ? "bg-[#1A427F] text-white" : "border border-[#263241] bg-[#0B0F14] text-[#9BA8B5]"}`}>
          <LogIn className="h-4 w-4" />
          Sign in
        </button>
        <button type="button" onClick={() => setMode("signup")} className={`inline-flex min-h-10 flex-1 items-center justify-center gap-2 rounded-md px-3 text-sm font-semibold ${mode === "signup" ? "bg-[#1A427F] text-white" : "border border-[#263241] bg-[#0B0F14] text-[#9BA8B5]"}`}>
          <UserPlus className="h-4 w-4" />
          Create account
        </button>
      </div>
      <div className="mt-5 space-y-3">
        {mode === "signup" ? (
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Name</span>
            <input value={name} onChange={(event) => setName(event.target.value)} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]" />
          </label>
        ) : null}
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Email</span>
          <input type="email" value={email} onChange={(event) => setEmail(event.target.value)} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]" />
        </label>
        <label className="block">
          <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Password</span>
          <input type="password" value={password} onChange={(event) => setPassword(event.target.value)} className="h-11 w-full rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]" />
        </label>
        <button type="button" onClick={submitAuth} disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center rounded-md bg-[#1A427F] px-4 text-sm font-semibold text-white disabled:opacity-60">
          {busy ? "Working..." : mode === "signin" ? "Sign in" : "Create account"}
        </button>
        <button type="button" onClick={requestMagicLink} disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-4 text-sm font-semibold text-[#F4F7FA] disabled:opacity-60">
          <Mail className="h-4 w-4" />
          Generate magic link
        </button>
        {message ? <p className="rounded-md border border-[#263241] bg-[#0B0F14] p-3 text-sm text-[#c7d0dc]">{message}</p> : null}
        {devLink ? (
          <a href={devLink} className="block break-all rounded-md border border-[#51B655]/40 bg-[#10233a] p-3 text-sm font-semibold text-[#bff3c1]">
            Open dev magic link
          </a>
        ) : null}
        <p className="text-xs leading-5 text-[#66717F]">
          Demo admin: demo@tunr.local / tunr-demo-admin. Magic links are returned on-screen in local dev; production should send them through an email provider.
        </p>
      </div>
    </section>
  );
}
