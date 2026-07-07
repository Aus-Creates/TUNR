import { Database, ShieldAlert } from "lucide-react";
import { SectionHeader } from "@/components/SectionHeader";
import { SourceBadge } from "@/components/SourceBadge";
import { datasetRegistry } from "@/lib/datasets/datasetRegistry";
import { getHondaPilotResearchOverview } from "@/lib/hondaPilot/researchRepository";

export const dynamic = "force-dynamic";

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

export default async function DataSourcesPage() {
  const hondaPilot = await getHondaPilotResearchOverview();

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
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
        <div className="flex flex-col gap-3 md:flex-row md:items-start md:justify-between">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">Seeded reference pack</p>
            <h2 className="mt-2 text-xl font-semibold text-[#F4F7FA]">Honda Pilot Research Data</h2>
            <p className="mt-2 max-w-3xl text-sm leading-6 text-[#9BA8B5]">
              Evidence-backed beta data for Honda Pilot year coverage, generation boundaries, starter fitment claims, repair support summaries, and recall-aware warnings.
            </p>
          </div>
          <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${hondaPilot.isSeeded ? "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]" : "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]"}`}>
            {hondaPilot.isSeeded ? "Seeded" : "Run db:seed"}
          </span>
        </div>

        <div className="mt-5 grid gap-3 text-sm md:grid-cols-5">
          <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
            <p className="text-[#66717F]">Years</p>
            <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{hondaPilot.counts.years}</p>
          </div>
          <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
            <p className="text-[#66717F]">No-model years</p>
            <p className="mt-1 text-lg font-semibold text-[#F4B740]">{hondaPilot.counts.nonExistentYears}</p>
          </div>
          <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
            <p className="text-[#66717F]">Generations</p>
            <p className="mt-1 text-lg font-semibold text-[#F4F7FA]">{hondaPilot.counts.generations}</p>
          </div>
          <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
            <p className="text-[#66717F]">Fitment claims</p>
            <p className="mt-1 text-lg font-semibold text-[#35D3FF]">{hondaPilot.counts.fitmentClaims}</p>
          </div>
          <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
            <p className="text-[#66717F]">Warnings</p>
            <p className="mt-1 text-lg font-semibold text-[#FF4D4F]">{hondaPilot.counts.knownIssues}</p>
          </div>
        </div>

        {hondaPilot.isSeeded ? (
          <div className="mt-5 grid gap-4 xl:grid-cols-2">
            <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
              <h3 className="text-sm font-semibold text-[#F4F7FA]">Vehicle Year Coverage</h3>
              <div className="mt-3 flex flex-wrap gap-2">
                {hondaPilot.years.map((year) => (
                  <span key={year.id} className={`rounded-full border px-2 py-1 text-xs font-semibold ${year.exists ? "border-[#32D583]/30 bg-[#10281d] text-[#a7f3c8]" : "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]"}`}>
                    {year.modelYear}: {year.exists ? `Gen ${hondaPilot.generations.find((generation) => generation.id === year.generationId)?.generation ?? "?"}` : "No model sold"}
                  </span>
                ))}
              </div>
              <p className="mt-3 text-xs leading-5 text-[#9BA8B5]">2000-2002 are intentionally represented as non-existent Honda Pilot years. First real model year: 2003.</p>
            </div>

            <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
              <h3 className="text-sm font-semibold text-[#F4F7FA]">Generation Boundaries</h3>
              <div className="mt-3 space-y-3">
                {hondaPilot.generations.map((generation) => (
                  <div key={generation.id} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                    <p className="text-sm font-semibold text-[#F4F7FA]">Gen {generation.generation}: {generation.startYear}-{generation.endYear}</p>
                    <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{generation.engineSummary}</p>
                    <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">{generation.transmissionSummary}</p>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
              <h3 className="text-sm font-semibold text-[#F4F7FA]">Starter Fitment Claims</h3>
              <div className="mt-3 space-y-3">
                {hondaPilot.fitmentClaims.slice(0, 5).map((claim) => (
                  <div key={claim.id} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                    <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                      <div>
                        <p className="text-sm font-semibold text-[#F4F7FA]">{claim.partName}</p>
                        <p className="mt-1 text-xs text-[#9BA8B5]">{claim.compatibleVehicleOrYearRange} / {claim.evidenceType}</p>
                      </div>
                      <span className={`rounded-full border px-2 py-1 text-xs font-semibold ${claim.confidenceLevel === "HIGH" || claim.confidenceLevel === "VERIFIED" ? "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]" : "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]"}`}>
                        {claim.confidenceLevel}
                      </span>
                    </div>
                    <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">{claim.fitmentNotes}</p>
                    <p className="mt-1 text-xs leading-5 text-[#F4B740]">Exclusions: {claim.exclusions}</p>
                    <a href={claim.evidenceSourceUrl} className="mt-2 inline-flex text-xs font-semibold text-[#35D3FF]" target="_blank" rel="noreferrer">Open evidence source</a>
                  </div>
                ))}
              </div>
            </div>

            <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
              <h3 className="text-sm font-semibold text-[#F4F7FA]">Repair Support and Warnings</h3>
              <div className="mt-3 space-y-3">
                {hondaPilot.repairGuides.slice(0, 3).map((guide) => (
                  <div key={guide.id} className="rounded-md border border-[#263241] bg-[#111821] p-3">
                    <p className="text-sm font-semibold text-[#F4F7FA]">{guide.jobName}</p>
                    <p className="mt-1 text-xs text-[#9BA8B5]">{guide.affectedYears} / {guide.estimatedDifficulty}</p>
                    <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">{guide.summary}</p>
                  </div>
                ))}
                {hondaPilot.knownIssues.slice(0, 3).map((issue) => (
                  <div key={issue.id} className="rounded-md border border-[#FF4D4F]/30 bg-[#35171b] p-3">
                    <p className="text-sm font-semibold text-[#ffb3b4]">{issue.modelYearRange}: {issue.affectedSystem}</p>
                    <p className="mt-2 text-xs leading-5 text-[#ffd7d8]">{issue.warningText}</p>
                  </div>
                ))}
              </div>
            </div>
          </div>
        ) : (
          <p className="mt-4 rounded-md border border-[#F4B740]/35 bg-[#2a2112] p-3 text-sm leading-6 text-[#ffd77a]">
            Honda Pilot reference tables are not present yet. Run `pnpm db:push` and `pnpm db:seed` to load the source-backed data.
          </p>
        )}

        <p className="mt-4 rounded-md border border-[#788394]/25 bg-[#0B0F14] p-3 text-xs leading-5 text-[#9BA8B5]">
          These records support planning and research only. They do not guarantee fitment, repair safety, emissions legality, or VIN-level recall status.
        </p>
      </section>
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
