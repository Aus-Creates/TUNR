import { getGarageBuild, type GarageBuildDto } from "@/lib/services/garage.service";
import { buildSavedReportSummary, type SavedBuildReportSummary } from "@/lib/reports/buildReportSummary";

export interface PrivateBuildReportDto extends GarageBuildDto {
  reportSummary: SavedBuildReportSummary;
}

export async function getPrivateBuildReport(buildId: string, ownerId: string): Promise<PrivateBuildReportDto | null> {
  const garageBuild = await getGarageBuild(buildId, ownerId);
  if (!garageBuild) return null;

  return {
    ...garageBuild,
    reportSummary: buildSavedReportSummary({
      build: garageBuild.build,
      garageSummary: garageBuild.garageSummary,
      ownedTools: garageBuild.toolInventory.tools,
    }),
  };
}
