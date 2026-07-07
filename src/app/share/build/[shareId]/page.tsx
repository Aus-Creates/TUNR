import { notFound } from "next/navigation";
import { BuildReport } from "@/components/BuildReport";
import { SectionHeader } from "@/components/SectionHeader";
import { mapSavedBuild } from "@/lib/db/repositories/builds.repository";
import { buildSavedReportSummary } from "@/lib/reports/buildReportSummary";
import { getSharedBuild } from "@/lib/services/shareLinks.service";
import type { BuildGoal } from "@/types/domain";

export default async function SharedBuildPage({ params }: { params: Promise<{ shareId: string }> }) {
  const { shareId } = await params;
  const shared = await getSharedBuild(shareId);
  if (!shared) notFound();
  const build = mapSavedBuild(shared.build);
  if (!build.vehicle) notFound();
  const reportSummary = buildSavedReportSummary({ build, isPublicShare: true });
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Read-only shared report"
        title={build.name}
        description={`Last updated ${new Date(build.updatedAt).toLocaleDateString()}. This report is view-only and does not guarantee fitment.`}
      />
      <BuildReport
        vehicle={build.vehicle}
        goal={build.buildGoal as BuildGoal}
        selectedParts={build.parts.map((part) => part.partSnapshot)}
        persistedClaims={build.fitmentClaims}
        savedReportSummary={reportSummary}
        buildName={build.name}
        updatedAt={build.updatedAt}
        reportEyebrow="Read-only shared risk report"
        reportPanelTitle="Public shared report"
        reportPanelDescription="Read-only shared copy. Owner-only tool inventory and private controls are not included."
      />
    </div>
  );
}
