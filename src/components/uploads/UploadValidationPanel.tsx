"use client";

import { CheckCircle2, FileWarning, UploadCloud, XCircle } from "lucide-react";
import { useMemo, useState } from "react";

type UploadKind = "aces" | "pies" | "manual" | "model";

const uploadKinds: Array<{ id: UploadKind; label: string; detail: string; accept: string; usage: string }> = [
  { id: "aces", label: "Upload ACES Fitment XML", detail: "Validate application records, part numbers, qualifiers, and vehicle mapping.", accept: ".xml", usage: "IMPORT_FITMENT" },
  { id: "pies", label: "Upload PIES Product XML", detail: "Validate product records, brands, part numbers, kits, and asset references.", accept: ".xml", usage: "IMPORT_PRODUCT_DATA" },
  { id: "manual", label: "Upload Manual / Install Guide", detail: "Validate PDF, markdown, or text files with license-aware metadata.", accept: ".pdf,.md,.txt", usage: "DISPLAY_METADATA_ONLY" },
  { id: "model", label: "Upload 3D Model Asset", detail: "Inspect GLB/GLTF/OBJ/STL/CAD assets and block unsafe references.", accept: ".glb,.gltf,.obj,.stl,.step,.stp,.iges,.igs", usage: "USE_3D_VIEWER" },
];

const licenseStatuses = ["MANUFACTURER_PROVIDED", "VENDOR_PROVIDED", "LICENSED_DATA", "USER_CREATED", "SHOP_CREATED", "PUBLIC_LINK_REFERENCE", "UNKNOWN_LICENSE", "RESTRICTED_DO_NOT_HOST"];
const usageOptions = ["INTERNAL_ONLY", "DISPLAY_METADATA_ONLY", "DISPLAY_FULL_CONTENT", "IMPORT_FITMENT", "IMPORT_PRODUCT_DATA", "USE_3D_VIEWER", "LINK_ONLY", "DO_NOT_USE"];

interface UploadResponse {
  id: string;
  status: string;
  originalFilename: string;
  detectedMimeType: string;
  sha256: string;
  validationSummary: Record<string, unknown>;
  issues: Array<{ id: string; severity: string; code: string; message: string; path?: string | null; rowNumber?: number | null }>;
  previewRecords: Array<{ id: string; recordType: string; externalId?: string | null; mappingStatus: string; normalized: unknown }>;
}

export function UploadValidationPanel() {
  const [kind, setKind] = useState<UploadKind>("aces");
  const [file, setFile] = useState<File | null>(null);
  const [sourceName, setSourceName] = useState("Demo Vendor Upload");
  const [sourceUrl, setSourceUrl] = useState("");
  const [licenseStatus, setLicenseStatus] = useState("MANUFACTURER_PROVIDED");
  const [allowedUsage, setAllowedUsage] = useState("IMPORT_FITMENT");
  const [title, setTitle] = useState("");
  const [guideType, setGuideType] = useState("Manufacturer Install PDF");
  const [relatedPartId, setRelatedPartId] = useState("");
  const [unitSystem, setUnitSystem] = useState("inches");
  const [upload, setUpload] = useState<UploadResponse | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [overrideWarnings, setOverrideWarnings] = useState(false);

  const active = useMemo(() => uploadKinds.find((item) => item.id === kind) ?? uploadKinds[0], [kind]);
  const hasBlockingIssues = upload?.issues.some((issue) => issue.severity === "ERROR" || issue.severity === "CRITICAL") ?? false;
  const hasWarnings = upload?.issues.some((issue) => issue.severity === "WARNING") ?? false;

  function changeKind(next: UploadKind) {
    setKind(next);
    const nextKind = uploadKinds.find((item) => item.id === next);
    setAllowedUsage(nextKind?.usage ?? "INTERNAL_ONLY");
    setUpload(null);
    setFile(null);
    setError(null);
    setOverrideWarnings(false);
  }

  async function validateUpload() {
    if (!file) {
      setError("Choose a file before validating.");
      return;
    }
    setBusy(true);
    setError(null);
    const formData = new FormData();
    formData.append("file", file);
    formData.append("sourceName", sourceName);
    if (sourceUrl) formData.append("sourceUrl", sourceUrl);
    formData.append("licenseStatus", licenseStatus);
    formData.append("allowedUsage", allowedUsage);
    formData.append("uploaderRole", "ADMIN");
    formData.append("attributionRequired", "false");
    if (kind === "manual") {
      formData.append("title", title || file.name);
      formData.append("guideType", guideType);
      formData.append("sourceType", "Manufacturer/vendor upload");
    }
    if (relatedPartId) formData.append("relatedPartId", relatedPartId);
    if (kind === "model") formData.append("unitSystem", unitSystem);

    try {
      const response = await fetch(`/api/uploads/${kind}`, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Validation failed.");
      setUpload(data.upload);
    } catch (validationError) {
      setError(validationError instanceof Error ? validationError.message : "Validation failed.");
    } finally {
      setBusy(false);
    }
  }

  async function commitUpload() {
    if (!upload) return;
    setBusy(true);
    setError(null);
    try {
      const response = await fetch(`/api/imports/${upload.id}/commit`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ adminOverrideWarnings: overrideWarnings }),
      });
      const data = await response.json();
      if (!response.ok) throw new Error(data.error || "Commit failed.");
      setUpload(data.upload);
    } catch (commitError) {
      setError(commitError instanceof Error ? commitError.message : "Commit failed.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
      <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-lg font-semibold text-[#F4F7FA]">Upload Validation Workflow</h2>
          <p className="mt-2 max-w-3xl text-sm leading-6 text-[#9BA8B5]">
            Files are stored in a local quarantine path, hashed, structurally validated server-side, previewed, and blocked from commit until validation and usage gates pass.
          </p>
        </div>
        <span className="rounded-md border border-[#F4B740]/35 bg-[#2a2112] px-3 py-2 text-xs font-semibold text-[#ffd77a]">Role-gated validation</span>
      </div>

      <div className="mt-5 grid gap-3 md:grid-cols-2 xl:grid-cols-4">
        {uploadKinds.map((item) => (
          <button key={item.id} type="button" onClick={() => changeKind(item.id)} className={`rounded-lg border p-4 text-left transition ${kind === item.id ? "border-[#2F8CFF] bg-[#10233a]" : "border-[#263241] bg-[#0B0F14] hover:border-[#2F8CFF]/60"}`}>
            <p className="text-sm font-semibold text-[#F4F7FA]">{item.label}</p>
            <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">{item.detail}</p>
          </button>
        ))}
      </div>

      <div className="mt-5 grid gap-5 lg:grid-cols-[360px_1fr]">
        <div className="space-y-3 rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">File</span>
            <input type="file" accept={active.accept} onChange={(event) => setFile(event.target.files?.[0] ?? null)} className="block w-full text-sm text-[#c7d0dc] file:mr-3 file:rounded-md file:border-0 file:bg-[#2F8CFF] file:px-3 file:py-2 file:text-sm file:font-semibold file:text-white" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Source name</span>
            <input value={sourceName} onChange={(event) => setSourceName(event.target.value)} className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Source URL</span>
            <input value={sourceUrl} onChange={(event) => setSourceUrl(event.target.value)} placeholder="Optional" className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]" />
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">License status</span>
            <select value={licenseStatus} onChange={(event) => setLicenseStatus(event.target.value)} className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]">
              {licenseStatuses.map((status) => (
                <option key={status}>{status}</option>
              ))}
            </select>
          </label>
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Allowed usage</span>
            <select value={allowedUsage} onChange={(event) => setAllowedUsage(event.target.value)} className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]">
              {usageOptions.map((usage) => (
                <option key={usage}>{usage}</option>
              ))}
            </select>
          </label>
          {kind === "manual" ? (
            <>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Manual title</span>
                <input value={title} onChange={(event) => setTitle(event.target.value)} className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]" />
              </label>
              <label className="block">
                <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Guide type</span>
                <input value={guideType} onChange={(event) => setGuideType(event.target.value)} className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]" />
              </label>
            </>
          ) : null}
          {kind === "model" ? (
            <label className="block">
              <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Unit system</span>
              <input value={unitSystem} onChange={(event) => setUnitSystem(event.target.value)} className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]" />
            </label>
          ) : null}
          <label className="block">
            <span className="mb-1.5 block text-xs font-semibold text-[#9BA8B5]">Related part ID</span>
            <input value={relatedPartId} onChange={(event) => setRelatedPartId(event.target.value)} placeholder="Optional" className="h-10 w-full rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA]" />
          </label>
          <button type="button" onClick={validateUpload} disabled={busy} className="inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#2F8CFF] px-4 text-sm font-semibold text-white disabled:opacity-60">
            <UploadCloud className="h-4 w-4" />
            {busy ? "Working..." : "Validate Upload"}
          </button>
          {error ? <p className="rounded-md border border-[#FF4D4F]/40 bg-[#35171b] p-3 text-sm text-[#ffb3b4]">{error}</p> : null}
        </div>

        <div className="space-y-4">
          <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div>
                <p className="text-sm font-semibold text-[#F4F7FA]">Validation status</p>
                <p className="mt-1 text-xs text-[#9BA8B5]">{upload ? `${upload.originalFilename} / ${upload.detectedMimeType}` : "Not uploaded"}</p>
              </div>
              {upload ? (
                <span className={`inline-flex items-center gap-2 rounded-md border px-3 py-2 text-xs font-semibold ${hasBlockingIssues ? "border-[#FF4D4F]/40 bg-[#35171b] text-[#ffb3b4]" : "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]"}`}>
                  {hasBlockingIssues ? <XCircle className="h-4 w-4" /> : <CheckCircle2 className="h-4 w-4" />}
                  {upload.status}
                </span>
              ) : null}
            </div>
            {upload ? (
              <div className="mt-4 grid gap-3 md:grid-cols-3">
                <div className="rounded-md border border-[#263241] bg-[#111821] p-3">
                  <p className="text-xs text-[#66717F]">Issues</p>
                  <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{upload.issues.length}</p>
                </div>
                <div className="rounded-md border border-[#263241] bg-[#111821] p-3">
                  <p className="text-xs text-[#66717F]">Preview rows</p>
                  <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{upload.previewRecords.length}</p>
                </div>
                <div className="rounded-md border border-[#263241] bg-[#111821] p-3">
                  <p className="text-xs text-[#66717F]">SHA-256</p>
                  <p className="mt-1 truncate text-xs text-[#9BA8B5]">{upload.sha256}</p>
                </div>
              </div>
            ) : null}
          </div>

          {upload ? (
            <>
              <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
                <h3 className="text-sm font-semibold text-[#F4F7FA]">Issues</h3>
                <div className="mt-3 overflow-x-auto">
                  <table className="w-full min-w-[560px] text-left text-sm">
                    <thead className="text-xs uppercase tracking-[0.14em] text-[#66717F]">
                      <tr>
                        <th className="py-2">Severity</th>
                        <th className="py-2">Code</th>
                        <th className="py-2">Message</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#263241]">
                      {upload.issues.map((issue) => (
                        <tr key={issue.id}>
                          <td className="py-3">
                            <span className="inline-flex items-center gap-2">
                              <FileWarning className={`h-4 w-4 ${issue.severity === "ERROR" || issue.severity === "CRITICAL" ? "text-[#FF4D4F]" : issue.severity === "WARNING" ? "text-[#F4B740]" : "text-[#35D3FF]"}`} />
                              {issue.severity}
                            </span>
                          </td>
                          <td className="py-3 text-[#9BA8B5]">{issue.code}</td>
                          <td className="py-3 text-[#c7d0dc]">{issue.message}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>

              <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
                <h3 className="text-sm font-semibold text-[#F4F7FA]">Preview Records</h3>
                <div className="mt-3 grid gap-2">
                  {upload.previewRecords.slice(0, 8).map((record) => (
                    <div key={record.id} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <p className="text-sm font-semibold text-[#F4F7FA]">{record.recordType}</p>
                        <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">{record.mappingStatus}</span>
                      </div>
                      <pre className="mt-2 max-h-28 overflow-auto text-xs leading-5 text-[#9BA8B5]">{JSON.stringify(record.normalized, null, 2)}</pre>
                    </div>
                  ))}
                </div>
              </div>

              <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4">
                {hasWarnings ? (
                  <label className="flex items-start gap-3 text-sm text-[#c7d0dc]">
                    <input type="checkbox" checked={overrideWarnings} onChange={(event) => setOverrideWarnings(event.target.checked)} className="mt-1" />
                    <span>I understand these warnings and want to import anyway.</span>
                  </label>
                ) : null}
                <button type="button" onClick={commitUpload} disabled={busy || hasBlockingIssues || (hasWarnings && !overrideWarnings) || upload.status === "COMMITTED"} className="mt-4 inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-md bg-[#32D583] px-4 text-sm font-semibold text-[#082215] disabled:cursor-not-allowed disabled:opacity-50">
                  Commit / Import
                </button>
              </div>
            </>
          ) : null}
        </div>
      </div>
    </section>
  );
}
