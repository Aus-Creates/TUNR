"use client";

import { CheckCircle2, RefreshCw, XCircle, AlertTriangle } from "lucide-react";
import { useCallback, useEffect, useState } from "react";

interface ReviewItem {
  id: string;
  title: string;
  summary: string;
  status: string;
  subjectType: string;
  adminNotes?: string | null;
  createdAt: string;
  uploadBatch?: {
    originalFilename: string;
    status: string;
    issues: Array<{ id: string; severity: string; code: string; message: string }>;
    previewRecords: Array<{ id: string; recordType: string; mappingStatus: string }>;
  } | null;
  fitmentClaim?: {
    claimText: string;
    claimType: string;
    confidenceLevel: string;
    reviewStatus: string;
    whatItProves: string;
    whatItDoesNotProve: string;
    supportingEvidenceCount: number;
    conflictingEvidenceCount: number;
  } | null;
}

export function AdminReviewQueue() {
  const [items, setItems] = useState<ReviewItem[]>([]);
  const [status, setStatus] = useState("PENDING");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const load = useCallback(async () => {
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/admin/review?status=${status}`, { cache: "no-store" });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Could not load review queue.");
      setItems(data.items);
    } catch (loadError) {
      setError(loadError instanceof Error ? loadError.message : "Could not load review queue.");
    } finally {
      setBusy(false);
    }
  }, [status]);

  async function decide(id: string, decision: "APPROVED" | "REJECTED" | "CONFLICTING" | "NEEDS_MORE_INFO") {
    const adminNotes = window.prompt("Admin notes", decision === "APPROVED" ? "Approved for evidence metadata only. Not engineering certification." : "");
    const response = await fetch(`/api/admin/review/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ status: decision, adminNotes: adminNotes ?? "" }),
    });
    if (response.ok) await load();
  }

  useEffect(() => {
    const timeout = window.setTimeout(() => {
      void load();
    }, 0);
    return () => window.clearTimeout(timeout);
  }, [load]);

  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F7FA]">Admin Review Queue</h2>
          <p className="mt-1 text-sm text-[#9BA8B5]">Uploads and evidence stay pending until reviewed. Approval creates evidence metadata, not guaranteed fitment.</p>
        </div>
        <div className="flex gap-2">
          <select value={status} onChange={(event) => setStatus(event.target.value)} className="h-10 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm text-[#F4F7FA]">
            {["PENDING", "APPROVED", "REJECTED", "NEEDS_MORE_INFO", "CONFLICTING", "ALL"].map((item) => (
              <option key={item}>{item}</option>
            ))}
          </select>
          <button type="button" onClick={load} className="inline-flex min-h-10 items-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]">
            <RefreshCw className="h-4 w-4" />
            Refresh
          </button>
        </div>
      </div>
      {error ? <p className="mt-4 rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-3 text-sm text-[#ffb3b4]">{error}</p> : null}
      <div className="mt-5 space-y-3">
        {busy ? <p className="text-sm text-[#9BA8B5]">Loading review items...</p> : null}
        {!busy && items.length === 0 ? <p className="rounded-md border border-[#263241] bg-[#0B0F14] p-4 text-sm text-[#9BA8B5]">No review items in this state.</p> : null}
        {items.map((item) => (
          <article key={item.id} className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.14em] text-[#35D3FF]">{item.subjectType} / {item.status}</p>
                <h3 className="mt-2 text-lg font-semibold text-[#F4F7FA]">{item.title}</h3>
                <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">{item.summary}</p>
                {item.uploadBatch ? (
                  <div className="mt-3 grid gap-2 md:grid-cols-3">
                    <div className="rounded-md border border-[#263241] bg-[#111821] p-3 text-xs text-[#9BA8B5]">File: {item.uploadBatch.originalFilename}</div>
                    <div className="rounded-md border border-[#263241] bg-[#111821] p-3 text-xs text-[#9BA8B5]">Issues: {item.uploadBatch.issues.length}</div>
                    <div className="rounded-md border border-[#263241] bg-[#111821] p-3 text-xs text-[#9BA8B5]">Preview: {item.uploadBatch.previewRecords.length}</div>
                  </div>
                ) : null}
                {item.fitmentClaim ? (
                  <div className="mt-3 rounded-md border border-[#263241] bg-[#111821] p-3">
                    <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Linked fitment claim</p>
                    <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{item.fitmentClaim.claimText}</p>
                    <div className="mt-3 grid gap-2 md:grid-cols-3">
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-2 text-xs text-[#9BA8B5]">Type: {item.fitmentClaim.claimType}</div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-2 text-xs text-[#9BA8B5]">Confidence: {item.fitmentClaim.confidenceLevel}</div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-2 text-xs text-[#9BA8B5]">Conflict evidence: {item.fitmentClaim.conflictingEvidenceCount}</div>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">Proves: {item.fitmentClaim.whatItProves}</p>
                    <p className="mt-1 text-xs leading-5 text-[#F4B740]">Does not prove: {item.fitmentClaim.whatItDoesNotProve}</p>
                  </div>
                ) : null}
              </div>
              <div className="grid min-w-44 gap-2">
                <button type="button" onClick={() => decide(item.id, "APPROVED")} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#32D583] px-3 text-sm font-semibold text-[#082215]">
                  <CheckCircle2 className="h-4 w-4" />
                  Approve
                </button>
                <button type="button" onClick={() => decide(item.id, "CONFLICTING")} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#F4B740]/40 bg-[#2a2112] px-3 text-sm font-semibold text-[#ffd77a]">
                  <AlertTriangle className="h-4 w-4" />
                  Conflict
                </button>
                <button type="button" onClick={() => decide(item.id, "NEEDS_MORE_INFO")} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#111821] px-3 text-sm font-semibold text-[#c7d0dc]">
                  More Info
                </button>
                <button type="button" onClick={() => decide(item.id, "REJECTED")} className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#FF4D4F]/35 bg-[#35171b] px-3 text-sm font-semibold text-[#ffb3b4]">
                  <XCircle className="h-4 w-4" />
                  Reject
                </button>
              </div>
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}
