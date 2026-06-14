import { Database, ShieldAlert } from "lucide-react";
import { SectionHeader } from "@/components/SectionHeader";
import { SourceBadge } from "@/components/SourceBadge";
import { datasetRegistry } from "@/lib/datasets/datasetRegistry";

const sourceBadgeById: Record<string, Parameters<typeof SourceBadge>[0]["source"]> = {
  "nhtsa-vpic": "NHTSA_VPIC",
  fueleconomy: "FUELECONOMY_GOV",
  "nhtsa-safety": "NHTSA_SAFETY_RATINGS",
  "nhtsa-recalls": "NHTSA_RECALLS",
  aces: "ACES_IMPORT",
  pies: "PIES_IMPORT",
  "ebay-motors": "MARKETPLACE_PROVIDED",
  "manufacturer-manuals": "MANUFACTURER_VERIFIED",
  "community-evidence": "COMMUNITY_VERIFIED",
};

export default function DataSourcesPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Trust architecture"
        title="Dataset Registry"
        description="Every data source is labeled by what it proves, what it does not prove, and how much confidence it deserves."
      />
      <div className="rounded-lg border border-[#F4B740]/35 bg-[#2a2112] p-4 text-sm leading-6 text-[#ffd77a]">
        Public vehicle data supports identity, specs, safety, recalls, and emissions context. Aftermarket compatibility requires manufacturer, shop, ACES/PIES, licensed, or verified install evidence.
      </div>
      <div className="grid gap-4 xl:grid-cols-2">
        {datasetRegistry.map((source) => (
          <article key={source.id} className="rounded-lg border border-[#263241] bg-[#111821] p-5">
            <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
              <div>
                <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">{source.sourceType}</p>
                <h2 className="mt-2 text-xl font-semibold text-[#F4F7FA]">{source.name}</h2>
                <p className="mt-1 text-sm text-[#9BA8B5]">{source.statusLabel}</p>
              </div>
              {sourceBadgeById[source.id] ? <SourceBadge source={sourceBadgeById[source.id]} /> : <span className="rounded-md border border-[#263241] px-2 py-1 text-xs text-[#9BA8B5]">Optional</span>}
            </div>
            <div className="mt-5 grid gap-3 md:grid-cols-2">
              <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                  <Database className="h-4 w-4" aria-hidden="true" />
                  Used for
                </p>
                <p className="mt-2 text-sm leading-6 text-[#c7d0dc]">{source.usedFor}</p>
              </div>
              <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
                  <ShieldAlert className="h-4 w-4" aria-hidden="true" />
                  Not used for
                </p>
                <p className="mt-2 text-sm leading-6 text-[#c7d0dc]">{source.notUsedFor}</p>
              </div>
            </div>
            <div className="mt-4 grid gap-3 text-sm md:grid-cols-3">
              <div>
                <p className="text-[#66717F]">Last sync</p>
                <p className="mt-1 text-[#F4F7FA]">{source.lastSyncDate}</p>
              </div>
              <div>
                <p className="text-[#66717F]">Records</p>
                <p className="mt-1 text-[#F4F7FA]">{source.recordsImported.toLocaleString()}</p>
              </div>
              <div>
                <p className="text-[#66717F]">Reliability</p>
                <p className="mt-1 text-[#F4F7FA]">{source.sourceType === "public" ? "Source-bound" : "License-bound"}</p>
              </div>
            </div>
            <p className="mt-4 text-xs leading-5 text-[#9BA8B5]">{source.reliabilityNotes}</p>
          </article>
        ))}
      </div>
    </div>
  );
}
