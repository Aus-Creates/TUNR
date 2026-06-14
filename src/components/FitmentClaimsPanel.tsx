import { AlertTriangle, CheckCircle2, FileSearch, ShieldQuestion } from "lucide-react";

export interface FitmentClaimView {
  id: string;
  claimText: string;
  claimType: string;
  confidenceLevel: string;
  reviewStatus: string;
  conflictStatus: string;
  sourceEvidenceCount: number;
  supportingEvidenceCount: number;
  conflictingEvidenceCount: number;
  whatItProves: string;
  whatItDoesNotProve: string;
  lastVerifiedAt: string | null;
  evidence?: Array<{
    id: string;
    title: string;
    sourceType: string;
    status: string;
    whatItProves: string;
    whatItDoesNotProve: string;
  }>;
}

function tone(claim: FitmentClaimView) {
  if (claim.reviewStatus === "APPROVED") return "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]";
  if (claim.conflictStatus === "CONFLICTING_REPORTS" || claim.reviewStatus === "CONFLICTING") return "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]";
  if (claim.confidenceLevel === "LOW" || claim.claimType === "UNKNOWN") return "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]";
  return "border-[#263241] bg-[#0B0F14] text-[#c7d0dc]";
}

function Icon({ claim }: { claim: FitmentClaimView }) {
  if (claim.reviewStatus === "APPROVED") return <CheckCircle2 className="h-4 w-4" />;
  if (claim.conflictStatus === "CONFLICTING_REPORTS" || claim.reviewStatus === "CONFLICTING") return <AlertTriangle className="h-4 w-4" />;
  if (claim.confidenceLevel === "LOW" || claim.claimType === "UNKNOWN") return <ShieldQuestion className="h-4 w-4" />;
  return <FileSearch className="h-4 w-4" />;
}

export function FitmentClaimsPanel({ claims }: { claims: FitmentClaimView[] }) {
  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
      <div className="flex flex-col gap-2 md:flex-row md:items-start md:justify-between">
        <div>
          <h2 className="text-sm font-semibold text-[#F4F7FA]">Fitment Claims and Evidence</h2>
          <p className="mt-1 text-sm leading-6 text-[#9BA8B5]">
            Saved warnings and required-part conclusions are persisted as reviewable claims. Claims explain evidence boundaries; approval still is not engineering certification.
          </p>
        </div>
        <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-3 py-2 text-xs font-semibold text-[#9BA8B5]">{claims.length} claims</span>
      </div>
      <div className="mt-4 space-y-3">
        {claims.length === 0 ? (
          <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4 text-sm text-[#9BA8B5]">
            No persisted claims yet. Save the build to create claim records for admin review and share reports.
          </div>
        ) : (
          claims.map((claim) => (
            <article key={claim.id} className={`rounded-md border p-4 ${tone(claim)}`}>
              <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
                <div>
                  <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em]">
                    <Icon claim={claim} />
                    {claim.claimType.replaceAll("_", " ")} / {claim.confidenceLevel} / {claim.reviewStatus.replaceAll("_", " ")}
                  </p>
                  <h3 className="mt-2 text-sm font-semibold text-[#F4F7FA]">{claim.claimText}</h3>
                </div>
                <div className="grid min-w-36 grid-cols-3 gap-2 text-center text-xs">
                  <div className="rounded-md border border-[#263241] bg-[#0B0F14]/70 p-2">
                    <p className="text-[#66717F]">Sources</p>
                    <p className="font-semibold text-[#F4F7FA]">{claim.sourceEvidenceCount}</p>
                  </div>
                  <div className="rounded-md border border-[#263241] bg-[#0B0F14]/70 p-2">
                    <p className="text-[#66717F]">Supports</p>
                    <p className="font-semibold text-[#F4F7FA]">{claim.supportingEvidenceCount}</p>
                  </div>
                  <div className="rounded-md border border-[#263241] bg-[#0B0F14]/70 p-2">
                    <p className="text-[#66717F]">Conflicts</p>
                    <p className="font-semibold text-[#F4F7FA]">{claim.conflictingEvidenceCount}</p>
                  </div>
                </div>
              </div>
              <div className="mt-3 grid gap-3 md:grid-cols-2">
                <div className="rounded-md border border-[#263241] bg-[#0B0F14]/70 p-3">
                  <p className="text-xs font-semibold text-[#9BA8B5]">What this proves</p>
                  <p className="mt-1 text-xs leading-5 text-[#c7d0dc]">{claim.whatItProves}</p>
                </div>
                <div className="rounded-md border border-[#F4B740]/30 bg-[#241d12] p-3">
                  <p className="text-xs font-semibold text-[#ffd77a]">What this does not prove</p>
                  <p className="mt-1 text-xs leading-5 text-[#ffd77a]">{claim.whatItDoesNotProve}</p>
                </div>
              </div>
              {claim.evidence?.length ? (
                <div className="mt-3 flex flex-wrap gap-2">
                  {claim.evidence.map((evidence) => (
                    <span key={evidence.id} className="rounded-md border border-[#263241] bg-[#0B0F14]/70 px-2 py-1 text-xs text-[#9BA8B5]">
                      {evidence.sourceType.replaceAll("_", " ")} / {evidence.status.replaceAll("_", " ")}
                    </span>
                  ))}
                </div>
              ) : null}
              {claim.lastVerifiedAt ? <p className="mt-3 text-xs text-[#66717F]">Last verified {new Date(claim.lastVerifiedAt).toLocaleDateString()}</p> : null}
            </article>
          ))
        )}
      </div>
    </section>
  );
}
