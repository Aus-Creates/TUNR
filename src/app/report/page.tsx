import { AlertTriangle, CarFront, ExternalLink, FileText, Lock, Wrench } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { SectionHeader } from "@/components/SectionHeader";
import { PrivateBuildReportView } from "@/components/reports/PrivateBuildReportView";
import { getCurrentUser } from "@/lib/auth/session";
import { listGarageBuilds } from "@/lib/services/garage.service";
import { getPrivateBuildReport } from "@/lib/services/reports.service";
import { formatCurrency } from "@/lib/utils/format";

function firstSearchParam(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}

function dateLabel(value: string) {
  return new Date(value).toLocaleDateString();
}

function warningCount(summary: Awaited<ReturnType<typeof listGarageBuilds>>[number]["garageSummary"]) {
  return Math.max(
    summary.warnings.savedWarningCount + summary.warnings.missingRequiredCount,
    (summary.warnings.planningActiveWarnings ?? 0) + (summary.warnings.planningRequiredMissing ?? 0),
  );
}

function statusToneClass(tone: "good" | "warn" | "danger" | "muted" | "info") {
  const classes = {
    good: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
    warn: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
    danger: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]",
    muted: "border-[#263241] bg-[#0B0F14] text-[#9BA8B5]",
    info: "border-[#2F8CFF]/40 bg-[#10233a] text-[#9fd0ff]",
  };
  return classes[tone];
}

export default async function ReportPage({
  searchParams,
}: {
  searchParams: Promise<{ buildId?: string | string[] }>;
}) {
  const { buildId } = await searchParams;
  const selectedBuildId = firstSearchParam(buildId);
  const user = await getCurrentUser();

  if (!user) {
    return (
      <div className="space-y-6">
        <SectionHeader
          eyebrow="Private reports"
          title="Sign in to view saved build reports"
          description="Reports are generated from your saved garage builds, tool inventory, budget assumptions, warnings, and evidence records."
        />
        <section className="rounded-lg border border-[#263241] bg-[#111821] p-6">
          <div className="flex max-w-3xl flex-col gap-4 md:flex-row md:items-start">
            <div className="rounded-lg border border-[#2F8CFF]/35 bg-[#10233a] p-3 text-[#9fd0ff]">
              <Lock className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F4F7FA]">Saved reports are owner-only.</h2>
              <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">
                Sign in to choose a build report. Public read-only reports stay available through enabled share links only.
              </p>
              <Link
                href="/login?next=/report"
                className="mt-4 inline-flex min-h-10 items-center justify-center rounded-md bg-[#2F8CFF] px-4 text-sm font-semibold text-white"
              >
                Sign in
              </Link>
            </div>
          </div>
        </section>
      </div>
    );
  }

  if (selectedBuildId) {
    const report = await getPrivateBuildReport(selectedBuildId, user.id);
    if (!report?.build.vehicle) notFound();
    return <PrivateBuildReportView report={report} />;
  }

  const garageBuilds = await listGarageBuilds(user.id);

  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Private reports"
        title="Choose a Saved Build Report"
        description="Open an owner-only report generated from saved build state: vehicle snapshot, planned work, tool gaps, budget reality, warnings, and evidence boundaries."
        action={
          <Link
            href="/builder"
            className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md bg-[#2F8CFF] px-4 text-sm font-semibold text-white"
          >
            <CarFront className="h-4 w-4" aria-hidden="true" />
            Start Build
          </Link>
        }
      />

      {garageBuilds.length === 0 ? (
        <section className="rounded-lg border border-[#263241] bg-[#111821] p-6">
          <div className="flex max-w-3xl flex-col gap-4 md:flex-row md:items-start">
            <div className="rounded-lg border border-[#F4B740]/35 bg-[#2a2112] p-3 text-[#ffd77a]">
              <AlertTriangle className="h-6 w-6" aria-hidden="true" />
            </div>
            <div>
              <h2 className="text-lg font-semibold text-[#F4F7FA]">No saved builds are ready for reports yet.</h2>
              <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">
                Create or save a build first. Reports stay honest: they show unknowns, missing evidence, and generic planning risks instead of pretending fitment is guaranteed.
              </p>
              <Link
                href="/builder"
                className="mt-4 inline-flex min-h-10 items-center justify-center rounded-md bg-[#2F8CFF] px-4 text-sm font-semibold text-white"
              >
                Create your first build
              </Link>
            </div>
          </div>
        </section>
      ) : (
        <div className="grid gap-4">
          {garageBuilds.map(({ build, garageSummary }) => {
            const warnings = warningCount(garageSummary);
            const reportReady = garageSummary.report.isReady;
            const budgetLabel = garageSummary.budget.status === "ESTIMATED"
              ? `${formatCurrency(garageSummary.budget.realisticTotalMin ?? 0)}-${formatCurrency(garageSummary.budget.realisticTotalMax ?? 0)}`
              : "Budget not estimated";
            return (
              <article key={build.id} className="rounded-lg border border-[#263241] bg-[#111821] p-5">
                <div className="grid gap-5 lg:grid-cols-[1fr_220px]">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className={`rounded-md border px-2 py-1 text-xs font-semibold ${statusToneClass(reportReady ? "good" : "muted")}`}>
                        {garageSummary.report.label}
                      </span>
                      <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">
                        {garageSummary.identity.stateLabel}
                      </span>
                      <span className="rounded-md border border-[#263241] bg-[#0B0F14] px-2 py-1 text-xs text-[#9BA8B5]">
                        Updated {dateLabel(build.updatedAt)}
                      </span>
                    </div>
                    <h2 className="mt-3 text-2xl font-semibold text-[#F4F7FA]">{build.name}</h2>
                    <p className="mt-2 text-sm text-[#9BA8B5]">{garageSummary.identity.vehicleLabel}</p>
                    <p className="mt-1 text-xs text-[#66717F]">{build.buildGoal} / {garageSummary.plan.recipeName}</p>
                    <div className="mt-4 grid gap-3 md:grid-cols-4">
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Warnings</p>
                        <p className={`mt-2 text-lg font-semibold ${warnings ? "text-[#F4B740]" : "text-[#32D583]"}`}>{warnings}</p>
                      </div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Plan</p>
                        <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{garageSummary.plan.completedItems}/{garageSummary.plan.plannedItems} complete</p>
                      </div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Tools</p>
                        <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{garageSummary.tools.missingRequiredCount} required missing</p>
                      </div>
                      <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
                        <p className="text-xs font-semibold uppercase tracking-[0.12em] text-[#66717F]">Budget</p>
                        <p className="mt-2 text-sm font-semibold text-[#F4F7FA]">{budgetLabel}</p>
                      </div>
                    </div>
                  </div>
                  <aside className="space-y-2">
                    <Link
                      href={`/report?buildId=${build.id}`}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md bg-[#2F8CFF] px-3 text-sm font-semibold text-white"
                    >
                      <FileText className="h-4 w-4" aria-hidden="true" />
                      Open report
                    </Link>
                    <Link
                      href={`/builder?buildId=${build.id}`}
                      className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
                    >
                      <Wrench className="h-4 w-4" aria-hidden="true" />
                      Continue build
                    </Link>
                    {garageSummary.report.hasActiveShareLink && garageSummary.report.activeShareId ? (
                      <Link
                        href={`/share/build/${garageSummary.report.activeShareId}`}
                        className="inline-flex min-h-10 w-full items-center justify-center gap-2 rounded-md border border-[#263241] bg-[#0B0F14] px-3 text-sm font-semibold text-[#F4F7FA]"
                      >
                        <ExternalLink className="h-4 w-4" aria-hidden="true" />
                        Shared copy
                      </Link>
                    ) : null}
                  </aside>
                </div>
              </article>
            );
          })}
        </div>
      )}

      <p className="rounded-lg border border-[#263241] bg-[#0B0F14] p-4 text-xs leading-5 text-[#9BA8B5]">
        Reports are planning aids only. TUNR does not certify fitment, installation safety, emissions legality, or engineering suitability.
        Exact outcomes can vary by trim, production changes, previous modifications, measurements, and verified evidence quality.
      </p>
    </div>
  );
}
