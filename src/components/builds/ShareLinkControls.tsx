"use client";

import { Copy, Link2, RefreshCw, ToggleLeft } from "lucide-react";
import { useCallback, useEffect, useMemo, useState } from "react";

interface ShareLink {
  id: string;
  shareId: string;
  isEnabled: boolean;
  createdAt: string;
}

export function ShareLinkControls({ buildId, initialLinks }: { buildId: string; initialLinks?: ShareLink[] }) {
  const [localLinks, setLocalLinks] = useState<ShareLink[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const links = useMemo(() => localLinks ?? initialLinks ?? [], [initialLinks, localLinks]);

  const active = useMemo(() => links.find((link) => link.isEnabled), [links]);
  const url = active && typeof window !== "undefined" ? `${window.location.origin}/share/build/${active.shareId}` : "";

  const loadLinks = useCallback(async () => {
    const response = await fetch(`/api/builds/${buildId}/share`);
    if (response.ok) {
      const data = await response.json();
      setLocalLinks(data.links);
    }
  }, [buildId]);

  async function action(actionName: "create" | "disable" | "regenerate") {
    setBusy(true);
    setCopied(false);
    try {
      const response = await fetch(`/api/builds/${buildId}/share`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: actionName, shareId: active?.shareId }),
      });
      if (response.ok) await loadLinks();
    } finally {
      setBusy(false);
    }
  }

  async function copyLink() {
    if (!url) return;
    await navigator.clipboard.writeText(url);
    setCopied(true);
  }

  useEffect(() => {
    if (initialLinks) return;
    const timeout = window.setTimeout(() => {
      void loadLinks();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [initialLinks, loadLinks]);

  return (
    <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-3">
      <div className="flex items-center justify-between gap-3">
        <p className="text-sm font-semibold text-[#F4F7FA]">Share report</p>
        <span className={`text-xs font-semibold ${active ? "text-[#32D583]" : "text-[#9BA8B5]"}`}>{active ? "Enabled" : "Private"}</span>
      </div>
      {active ? <p className="mt-2 truncate text-xs text-[#9BA8B5]">{url}</p> : <p className="mt-2 text-xs text-[#9BA8B5]">Create a secure read-only link for this build report.</p>}
      <div className="mt-3 grid grid-cols-2 gap-2">
        <button type="button" disabled={busy} onClick={() => action(active ? "regenerate" : "create")} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#111821] px-3 text-xs font-semibold text-[#F4F7FA] disabled:opacity-60">
          {active ? <RefreshCw className="h-4 w-4" /> : <Link2 className="h-4 w-4" />}
          {active ? "Regenerate" : "Create"}
        </button>
        <button type="button" disabled={!active || busy} onClick={copyLink} className="inline-flex min-h-9 items-center justify-center gap-2 rounded-md bg-[#2F8CFF] px-3 text-xs font-semibold text-white disabled:opacity-50">
          <Copy className="h-4 w-4" />
          {copied ? "Copied" : "Copy"}
        </button>
        <button type="button" disabled={!active || busy} onClick={() => action("disable")} className="col-span-2 inline-flex min-h-9 items-center justify-center gap-2 rounded-md border border-[#FF4D4F]/35 bg-[#35171b] px-3 text-xs font-semibold text-[#ffb3b4] disabled:opacity-50">
          <ToggleLeft className="h-4 w-4" />
          Disable link
        </button>
      </div>
    </div>
  );
}
