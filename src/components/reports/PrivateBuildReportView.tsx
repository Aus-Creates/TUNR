import Link from "next/link";
import { BuildReport } from "@/components/BuildReport";
import { SectionHeader } from "@/components/SectionHeader";
import type { PrivateBuildReportDto } from "@/lib/services/reports.service";
import type { BuildGoal } from "@/types/domain";

export function PrivateBuildReportView({ report }: { report: PrivateBuildReportDto }) {
  const { build, reportSummary } = report;

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <SectionHeader
          eyebrow="Private garage report"
          title={build.name}
          description={`Owner-only read-only report. Last updated ${new Date(build.updatedAt).toLocaleDateString()}. This does not guarantee fitment, safety, legality, or install outcome.`}
        />
        <div className="flex flex-wrap gap-2">
          <Link
            href="/report"
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
          >
            Choose report
          </Link>
          <Link
            href="/builds"
            className="inline-flex min-h-10 items-center justify-center rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
          >
            Back to garage
          </Link>
          <Link
            href={`/builder?buildId=${build.id}`}
            className="inline-flex min-h-10 items-center justify-center rounded-md bg-[#2F8CFF] px-3 text-sm font-semibold text-white"
          >
            Continue build
          </Link>
        </div>
      </div>
      <BuildReport
        vehicle={build.vehicle!}
        goal={build.buildGoal as BuildGoal}
        selectedParts={build.parts.map((part) => part.partSnapshot)}
        persistedClaims={build.fitmentClaims}
        savedReportSummary={reportSummary}
        buildName={build.name}
        updatedAt={build.updatedAt}
        reportEyebrow="Owner-only risk report"
        reportPanelTitle="Private beta report"
        reportPanelDescription="Saved-build report for your signed-in account. Create a share link only when you are ready to make a read-only copy public."
      />
    </div>
  );
}
