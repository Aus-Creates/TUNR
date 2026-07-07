"use client";

import { AlertTriangle, CheckCircle2, Gauge, Lightbulb } from "lucide-react";
import { estimateToolAwareDifficulty, type ToolAwareInstallProfile, type ToolAwareDifficultyLevel } from "@/lib/toolAwareDifficulty";

const adjustedDifficultyStyles: Record<ToolAwareDifficultyLevel, string> = {
  EASY: "border-[#32D583]/35 bg-[#10281d] text-[#a7f3c8]",
  MODERATE: "border-[#F4B740]/35 bg-[#2a2112] text-[#ffd77a]",
  DIFFICULT: "border-[#F4B740]/45 bg-[#2a2112] text-[#ffd77a]",
  ADVANCED: "border-[#FF4D4F]/35 bg-[#35171b] text-[#ffb3b4]",
  PROFESSIONAL_RECOMMENDED: "border-[#FF4D4F]/45 bg-[#35171b] text-[#ffb3b4]",
};

export function ToolAwareDifficultyCard({
  installProfile,
  ownedTools,
}: {
  installProfile: ToolAwareInstallProfile;
  ownedTools: string[];
}) {
  const result = estimateToolAwareDifficulty({ profile: installProfile, ownedTools });
  const missingPreview = result.missingTools.slice(0, 4);
  const matchedPreview = result.matchedTools.slice(0, 4);

  return (
    <div className="mt-3 rounded-md border border-[#263241] bg-[#111821] p-3">
      <div className="flex flex-col gap-3 lg:flex-row lg:items-start lg:justify-between">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.14em] text-[#66717F]">
            <Gauge className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            Tool-adjusted difficulty
          </p>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
            Base estimate: {result.baseLabel}. Adjusted from your listed tools and the generic tool requirements for this category.
          </p>
        </div>
        <span className={`inline-flex w-fit items-center rounded-full border px-3 py-1.5 text-xs font-semibold ${adjustedDifficultyStyles[result.adjustedLevel]}`}>
          {result.adjustedLabel} / {result.score}
        </span>
      </div>

      {!ownedTools.length ? (
        <p className="mt-3 rounded-md border border-[#F4B740]/25 bg-[#2a2112]/70 p-2 text-xs leading-5 text-[#ffd77a]">
          No tools are selected yet, so this estimate assumes the generic required tools are missing.
        </p>
      ) : null}

      <div className="mt-3 grid gap-3 lg:grid-cols-2">
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F7FA]">
            <AlertTriangle className="h-4 w-4 text-[#F4B740]" aria-hidden="true" />
            Why it changed
          </p>
          <ul className="mt-2 space-y-1.5 text-xs leading-5 text-[#9BA8B5]">
            {result.reasons.map((reason) => (
              <li key={reason}>{reason}</li>
            ))}
          </ul>
        </div>

        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-3">
          <p className="flex items-center gap-2 text-xs font-semibold text-[#F4F7FA]">
            <Lightbulb className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            Missing tools and alternatives
          </p>
          {result.suggestions.length ? (
            <div className="mt-2 space-y-2">
              {result.suggestions.map((suggestion) => (
                <div key={suggestion.tool} className="text-xs leading-5 text-[#9BA8B5]">
                  <p className="font-semibold text-[#F4F7FA]">{suggestion.tool}</p>
                  <p>{suggestion.reason}</p>
                  <p className="text-[#c4ccd6]">Options: {suggestion.alternatives.join(", ")}.</p>
                </div>
              ))}
            </div>
          ) : (
            <p className="mt-2 text-xs leading-5 text-[#9BA8B5]">
              Your listed tools cover the generic required tool list for this install category. Vehicle-specific tools may still be needed.
            </p>
          )}
        </div>
      </div>

      <div className="mt-3 grid gap-2 text-xs md:grid-cols-2">
        <div>
          <p className="font-semibold text-[#F4F7FA]">Covered from your list</p>
          {matchedPreview.length ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {matchedPreview.map((tool) => (
                <span key={tool.requirement} className="inline-flex items-center gap-1 rounded-full border border-[#32D583]/30 bg-[#10281d] px-2 py-1 text-[#a7f3c8]">
                  <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                  {tool.matchedTool}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 leading-5 text-[#9BA8B5]">No matching tools selected yet.</p>
          )}
        </div>
        <div>
          <p className="font-semibold text-[#F4F7FA]">Still missing</p>
          {missingPreview.length ? (
            <div className="mt-2 flex flex-wrap gap-2">
              {missingPreview.map((tool) => (
                <span key={tool.requirement} className="rounded-full border border-[#F4B740]/30 bg-[#2a2112] px-2 py-1 text-[#ffd77a]">
                  {tool.missingTool}
                </span>
              ))}
            </div>
          ) : (
            <p className="mt-1 leading-5 text-[#9BA8B5]">No generic required tools missing.</p>
          )}
        </div>
      </div>

      <p className="mt-3 rounded-md border border-[#788394]/25 bg-[#0B0F14] p-2 text-xs leading-5 text-[#9BA8B5]">
        This is a planning estimate, not repair instruction or proof of fitment. Exact difficulty can change by trim, rust, prior modifications, and the specific parts used.
      </p>
    </div>
  );
}
