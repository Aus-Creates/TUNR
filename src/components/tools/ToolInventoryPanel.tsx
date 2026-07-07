"use client";

import { Plus, Trash2, Wrench } from "lucide-react";
import { useMemo, useState } from "react";
import { commonToolOptions, normalizeToolName } from "@/lib/toolAwareDifficulty";

function mergeTools(currentTools: string[], nextTool: string) {
  const trimmed = nextTool.trim();
  if (!trimmed) return currentTools;
  const normalizedNext = normalizeToolName(trimmed);
  if (!normalizedNext) return currentTools;
  if (currentTools.some((tool) => normalizeToolName(tool) === normalizedNext)) return currentTools;
  return [...currentTools, trimmed];
}

function removeTool(currentTools: string[], toolToRemove: string) {
  const normalizedRemove = normalizeToolName(toolToRemove);
  return currentTools.filter((tool) => normalizeToolName(tool) !== normalizedRemove);
}

export function ToolInventoryPanel({
  ownedTools,
  onOwnedToolsChange,
}: {
  ownedTools: string[];
  onOwnedToolsChange: (tools: string[]) => void;
}) {
  const [customTool, setCustomTool] = useState("");

  const ownedToolSet = useMemo(() => new Set(ownedTools.map(normalizeToolName).filter(Boolean)), [ownedTools]);

  function toggleQuickTool(toolLabel: string) {
    if (ownedToolSet.has(normalizeToolName(toolLabel))) {
      onOwnedToolsChange(removeTool(ownedTools, toolLabel));
      return;
    }
    onOwnedToolsChange(mergeTools(ownedTools, toolLabel));
  }

  function addCustomTool() {
    const updated = mergeTools(ownedTools, customTool);
    onOwnedToolsChange(updated);
    setCustomTool("");
  }

  return (
    <div className="mt-3 rounded-md border border-[#263241] bg-[#0B0F14] p-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="flex items-center gap-2 text-xs font-semibold uppercase tracking-[0.16em] text-[#66717F]">
            <Wrench className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            Tools I Have
          </p>
          <p className="mt-1 text-xs leading-5 text-[#9BA8B5]">
            Pick the tools available to you. TUNR adjusts generic install difficulty from your tool list, not from vehicle-specific repair data.
          </p>
        </div>
        <span className="rounded-full border border-[#263241] bg-[#111821] px-2 py-1 text-xs font-semibold text-[#c4ccd6]">
          {ownedTools.length} saved
        </span>
      </div>

      <div className="mt-3 flex flex-wrap gap-2">
        {commonToolOptions.map((tool) => {
          const selected = ownedToolSet.has(normalizeToolName(tool.label));
          return (
            <button
              key={tool.label}
              type="button"
              aria-pressed={selected}
              onClick={() => toggleQuickTool(tool.label)}
              className={`rounded-full border px-3 py-1.5 text-xs font-semibold transition ${
                selected
                  ? "border-[#2F8CFF]/60 bg-[#10233a] text-[#9fd0ff]"
                  : "border-[#263241] bg-[#111821] text-[#c4ccd6] hover:border-[#2F8CFF]/45 hover:text-[#F4F7FA]"
              }`}
            >
              {tool.label}
            </button>
          );
        })}
      </div>

      <div className="mt-3 grid gap-2 sm:grid-cols-[1fr_auto]">
        <input
          value={customTool}
          onChange={(event) => setCustomTool(event.target.value)}
          onKeyDown={(event) => {
            if (event.key === "Enter") {
              event.preventDefault();
              addCustomTool();
            }
          }}
          aria-label="Add custom tool"
          placeholder="Add a custom tool, e.g. ball joint press"
          className="h-10 rounded-md border border-[#263241] bg-[#111821] px-3 text-sm text-[#F4F7FA] placeholder:text-[#66717F]"
        />
        <button
          type="button"
          onClick={addCustomTool}
          className="inline-flex min-h-10 items-center justify-center gap-2 rounded-md border border-[#2F8CFF]/50 bg-[#10233a] px-3 text-sm font-semibold text-[#9fd0ff]"
        >
          <Plus className="h-4 w-4" aria-hidden="true" />
          Add tool
        </button>
      </div>

      {ownedTools.length ? (
        <div className="mt-3 flex flex-wrap gap-2">
          {ownedTools.map((tool) => (
            <span key={`${normalizeToolName(tool)}-${tool}`} className="inline-flex items-center gap-2 rounded-full border border-[#263241] bg-[#111821] px-3 py-1.5 text-xs text-[#F4F7FA]">
              {tool}
              <button
                type="button"
                aria-label={`Remove ${tool}`}
                onClick={() => onOwnedToolsChange(removeTool(ownedTools, tool))}
                className="rounded-full text-[#9BA8B5] hover:text-[#FF4D4F]"
              >
                <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
              </button>
            </span>
          ))}
        </div>
      ) : (
        <p className="mt-3 rounded-md border border-[#263241] bg-[#111821] p-2 text-xs leading-5 text-[#9BA8B5]">
          No tools selected yet. The installer cards will treat required tools as missing until you add what you have.
        </p>
      )}
    </div>
  );
}
