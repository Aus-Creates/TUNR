import { AlertTriangle, CheckCircle2, Gauge, ShieldCheck } from "lucide-react";
import type { VerificationSummaryItem } from "@/types/domain";

function confidenceLevel(confidence: number) {
  if (confidence >= 90) return { label: "Verified", color: "text-[#32D583]", icon: ShieldCheck };
  if (confidence >= 78) return { label: "High", color: "text-[#35D3FF]", icon: CheckCircle2 };
  if (confidence >= 62) return { label: "Medium", color: "text-[#F4B740]", icon: Gauge };
  return { label: "Low", color: "text-[#FF4D4F]", icon: AlertTriangle };
}

export function DataConfidencePanel({ sources }: { sources: VerificationSummaryItem[] }) {
  const items = sources.length
    ? sources
    : [{ source: "UNKNOWN" as const, label: "Unknown", count: 0, confidence: 35 }];
  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
      <h2 className="text-sm font-semibold text-[#F4F7FA]">Data Confidence</h2>
      <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">
        Confidence describes the evidence behind a planning claim. It never guarantees fitment unless an admin/shop/manufacturer explicitly verifies the exact vehicle, trim, and part context.
      </p>
      <div className="mt-4 grid gap-3 md:grid-cols-2">
        {items.map((source) => {
          const level = confidenceLevel(source.confidence);
          const Icon = level.icon;
          return (
            <div key={source.source} className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
              <div className="flex items-center justify-between gap-3">
                <p className="text-sm font-semibold text-[#F4F7FA]">{source.label}</p>
                <span className={`inline-flex items-center gap-1 text-xs font-semibold ${level.color}`}>
                  <Icon className="h-4 w-4" />
                  {level.label}
                </span>
              </div>
              <dl className="mt-3 space-y-2 text-xs leading-5 text-[#9BA8B5]">
                <div>
                  <dt className="text-[#66717F]">What it proves</dt>
                  <dd>Evidence exists from this source type for part, vehicle, or build context.</dd>
                </div>
                <div>
                  <dt className="text-[#66717F]">What it does not prove</dt>
                  <dd>It does not certify final engineering fitment, legal compliance, or safety without exact verified measurements.</dd>
                </div>
                <div>
                  <dt className="text-[#66717F]">Evidence count</dt>
                  <dd>{source.count}</dd>
                </div>
              </dl>
            </div>
          );
        })}
      </div>
    </section>
  );
}
