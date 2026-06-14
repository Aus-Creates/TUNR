"use client";
import { Eye, EyeOff } from "lucide-react";
import type { Dispatch, SetStateAction } from "react";
export type ViewerLayer =
  | "Body"
  | "Chassis"
  | "Frame/chassis"
  | "Selected parts"
  | "Mock 3D models"
  | "Drivetrain"
  | "Wiring/ECU"
  | "Fuel"
  | "Cooling"
  | "Suspension"
  | "Brakes"
  | "Wheels/Tires"
  | "Clearance zones"
  | "Warning zones"
  | "Measurement overlays"
  | "Confidence labels"
  | "Mounting points"
  | "Collision zones";
export const viewerLayers: ViewerLayer[] = [
  "Body",
  "Chassis",
  "Frame/chassis",
  "Selected parts",
  "Mock 3D models",
  "Drivetrain",
  "Wiring/ECU",
  "Fuel",
  "Cooling",
  "Suspension",
  "Brakes",
  "Wheels/Tires",
  "Clearance zones",
  "Warning zones",
  "Measurement overlays",
  "Confidence labels",
  "Mounting points",
  "Collision zones",
];
export function LayerTogglePanel({ enabled, setEnabled }: { enabled: Set<ViewerLayer>; setEnabled: Dispatch<SetStateAction<Set<ViewerLayer>>> }) {
  return <div className="grid max-h-72 gap-2 overflow-auto pr-1">{viewerLayers.map((layer) => { const active = enabled.has(layer); return <button key={layer} type="button" onClick={() => setEnabled((cur) => { const next = new Set(cur); if (next.has(layer)) next.delete(layer); else next.add(layer); return next; })} className="flex items-center justify-between gap-3 rounded-md border border-[#263241] bg-[#0B0F14] px-3 py-2 text-left text-xs text-[#c7d0dc] hover:border-[#2F8CFF]/60" aria-pressed={active}><span>{layer}</span>{active ? <Eye className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" /> : <EyeOff className="h-4 w-4 text-[#66717F]" aria-hidden="true" />}</button>; })}</div>;
}
