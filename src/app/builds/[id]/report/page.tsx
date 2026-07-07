import { notFound } from "next/navigation";
import { PrivateBuildReportView } from "@/components/reports/PrivateBuildReportView";
import { requireCurrentUser } from "@/lib/auth/session";
import { getPrivateBuildReport } from "@/lib/services/reports.service";

export default async function PrivateBuildReportPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireCurrentUser();
  const report = await getPrivateBuildReport(id, user.id);
  if (!report?.build.vehicle) notFound();

  return <PrivateBuildReportView report={report} />;
}
