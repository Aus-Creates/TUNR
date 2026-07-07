"use client";

import { CheckCircle2, CircleDot, CircleSlash, Wrench } from "lucide-react";
import { betaGarageSteps, type BetaGarageStepState, type BuilderStepId, type BuilderStepStatus } from "@/lib/builder/betaGarageSteps";

const statusCopy: Record<BuilderStepStatus, string> = {
  "not-started": "Not started",
  "in-progress": "In progress",
  complete: "Complete",
};

const statusStyles: Record<BuilderStepStatus, string> = {
  "not-started": "border-[#263241] bg-[#0B0F14] text-[#66717F]",
  "in-progress": "border-[#F4B740]/40 bg-[#2a2112] text-[#ffd77a]",
  complete: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
};

function StatusIcon({ status }: { status: BuilderStepStatus }) {
  if (status === "complete") return <CheckCircle2 className="h-4 w-4" aria-hidden="true" />;
  if (status === "in-progress") return <CircleDot className="h-4 w-4" aria-hidden="true" />;
  return <CircleSlash className="h-4 w-4" aria-hidden="true" />;
}

export function BetaGarageStepNav({
  activeStep,
  stepStates,
  nextAction,
  onStepChange,
}: {
  activeStep: BuilderStepId;
  stepStates: BetaGarageStepState[];
  nextAction: string;
  onStepChange: (step: BuilderStepId) => void;
}) {
  return (
    <section className="rounded-lg border border-[#263241] bg-[#111821] p-4">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#51B655]">
            <Wrench className="h-4 w-4" aria-hidden="true" />
            Beta Garage Loop
          </p>
          <h2 className="mt-1 text-lg font-semibold text-[#F4F7FA]">Guided build workflow</h2>
          <p className="mt-1 max-w-3xl text-sm leading-6 text-[#9BA8B5]">{nextAction}</p>
        </div>
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] px-3 py-2 text-xs leading-5 text-[#9BA8B5]">
          Step {betaGarageSteps.findIndex((step) => step.id === activeStep) + 1} of {betaGarageSteps.length}
        </div>
      </div>

      <div className="mt-4 grid gap-2 sm:grid-cols-2 lg:grid-cols-3 2xl:grid-cols-6" role="tablist" aria-label="Beta Garage Loop steps">
        {stepStates.map((step, index) => {
          const active = step.id === activeStep;
          return (
            <button
              key={step.id}
              id={`builder-step-tab-${step.id}`}
              type="button"
              role="tab"
              aria-selected={active}
              aria-controls={`builder-step-${step.id}`}
              onClick={() => onStepChange(step.id)}
              className={`min-h-[96px] rounded-md border p-3 text-left transition focus-visible:outline focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#51B655] ${
                active ? "border-[#51B655]/60 bg-[#10233a] shadow-[0_0_0_1px_rgba(81,182,85,0.22)]" : "border-[#263241] bg-[#0B0F14] hover:border-[#51B655]/45"
              }`}
            >
              <span className="flex items-start justify-between gap-3">
                <span>
                  <span className="block text-xs font-semibold text-[#66717F]">{index + 1}</span>
                  <span className="mt-1 block text-sm font-semibold text-[#F4F7FA]">{step.label}</span>
                </span>
                <span className={`inline-flex items-center gap-1 rounded-full border px-2 py-1 text-[11px] font-semibold ${statusStyles[step.status]}`}>
                  <StatusIcon status={step.status} />
                  {statusCopy[step.status]}
                </span>
              </span>
              <span className="mt-2 block text-xs leading-5 text-[#9BA8B5]">{step.description}</span>
            </button>
          );
        })}
      </div>
    </section>
  );
}
