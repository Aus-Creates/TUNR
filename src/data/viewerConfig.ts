import type { Part, PartCategory } from "@/types/domain";

export type ViewerFocusPresetId = "full" | "engine" | "transmission" | "cooling" | "brakes";

export interface ViewerFocusPreset {
  id: ViewerFocusPresetId;
  label: string;
  shortLabel: string;
  target: [number, number, number];
  cameraPosition: [number, number, number];
  partCategories: PartCategory[];
  description: string;
}

export type ViewerConfidenceLevel = "Low" | "Medium" | "High" | "Verified";
export type ViewerZoneTone = "mount" | "warning" | "conflict" | "unknown" | "verified";

export interface ViewerZoneMetadata {
  id: string;
  label: string;
  system: string;
  tone: ViewerZoneTone;
  position: [number, number, number];
  focusPresetId: ViewerFocusPresetId;
  confidenceLevel: ViewerConfidenceLevel;
  sourceType: string;
  evidenceCount: number;
  lastVerified: string;
  conflictStatus: string;
  fitmentStatus: string;
  whatItProves: string;
  whatItDoesNotProve: string;
  warnings: string[];
}

export const viewerFocusPresets: ViewerFocusPreset[] = [
  {
    id: "full",
    label: "Full build",
    shortLabel: "Full",
    target: [0, 0.25, 0],
    cameraPosition: [4.8, 3, 4.2],
    partCategories: [],
    description: "Shows the complete placeholder vehicle envelope.",
  },
  {
    id: "engine",
    label: "Engine bay",
    shortLabel: "Engine",
    target: [-0.55, 0.35, 0],
    cameraPosition: [2.4, 1.6, 2.1],
    partCategories: ["Engine", "Engine Mounts", "ECU", "Wiring Harness", "Fuel System"],
    description: "Centers the camera on the engine, mount, ECU, and front accessory planning area.",
  },
  {
    id: "transmission",
    label: "Transmission tunnel",
    shortLabel: "Trans",
    target: [0.75, 0.2, 0],
    cameraPosition: [3, 1.5, 1.8],
    partCategories: ["Transmission", "Transmission Mounts", "Crossmember", "Exhaust"],
    description: "Centers the camera on tunnel, crossmember, driveshaft, and exhaust risk areas.",
  },
  {
    id: "cooling",
    label: "Cooling stack",
    shortLabel: "Cooling",
    target: [-2.72, 0.2, 0],
    cameraPosition: [-1.6, 1.4, 2.2],
    partCategories: ["Cooling System"],
    description: "Centers the camera on radiator, fan, hose, and intercooler packaging areas.",
  },
  {
    id: "brakes",
    label: "Brake/wheel clearance",
    shortLabel: "Brakes",
    target: [2.05, -0.25, 1.12],
    cameraPosition: [3.3, 1.2, 2.8],
    partCategories: ["Brakes", "Wheels", "Tires", "Suspension"],
    description: "Centers the camera on brake, wheel, tire, and suspension clearance risk areas.",
  },
];

export const categoryModelPreference: Partial<Record<PartCategory, string>> = {
  Engine: "mock-engine-block-stl",
  Transmission: "mock-transmission-stl",
  Brakes: "mock-brake-disc-stl",
  "Cooling System": "mock-intercooler-stl",
  Exhaust: "mock-exhaust-stl",
  ECU: "mock-battery-stl",
};

export const viewerZones: ViewerZoneMetadata[] = [
  {
    id: "engine-mount-zone",
    label: "Mounting points need source data",
    system: "Drivetrain",
    tone: "mount",
    position: [-0.98, 0.66, 0.7],
    focusPresetId: "engine",
    confidenceLevel: "Low",
    sourceType: "Mock viewer geometry",
    evidenceCount: 0,
    lastVerified: "Not verified",
    conflictStatus: "No verified evidence attached",
    fitmentStatus: "Planning placeholder",
    whatItProves: "Shows where an engine mount discussion belongs in the viewer.",
    whatItDoesNotProve: "It does not prove mount bolt pattern, engine angle, frame clearance, or drivetrain alignment.",
    warnings: ["Require manufacturer/shop measurements before treating this as a direct-fit mount solution."],
  },
  {
    id: "transmission-crossmember-zone",
    label: "Measure crossmember/tunnel",
    system: "Transmission",
    tone: "warning",
    position: [1.35, 0.86, -0.92],
    focusPresetId: "transmission",
    confidenceLevel: "Low",
    sourceType: "Mock viewer geometry",
    evidenceCount: 0,
    lastVerified: "Not verified",
    conflictStatus: "Unknown until build-specific measurements are supplied",
    fitmentStatus: "Measure before buy",
    whatItProves: "Highlights a common risk zone for transmission swaps.",
    whatItDoesNotProve: "It does not prove 4L80E tunnel clearance, crossmember location, yoke position, or driveshaft length.",
    warnings: ["Crossmember and driveshaft geometry should be verified before purchase or install."],
  },
  {
    id: "header-clearance-zone",
    label: "Possible header/steering conflict",
    system: "Exhaust",
    tone: "conflict",
    position: [1.56, 0.62, -0.76],
    focusPresetId: "transmission",
    confidenceLevel: "Low",
    sourceType: "Mock viewer geometry",
    evidenceCount: 0,
    lastVerified: "Not verified",
    conflictStatus: "Potential conflict",
    fitmentStatus: "Unknown",
    whatItProves: "Marks an area where header, steering, and frame clearances often need inspection.",
    whatItDoesNotProve: "It does not prove a specific header fits or conflicts on this vehicle.",
    warnings: ["Treat this as a visual reminder, not a verified collision result."],
  },
  {
    id: "cooling-clearance-zone",
    label: "Cooling clearance unknown",
    system: "Cooling",
    tone: "unknown",
    position: [-2.72, 1.02, 0.86],
    focusPresetId: "cooling",
    confidenceLevel: "Low",
    sourceType: "Mock viewer geometry",
    evidenceCount: 0,
    lastVerified: "Not verified",
    conflictStatus: "No dimensional evidence attached",
    fitmentStatus: "Unknown",
    whatItProves: "Shows the radiator/fan/intercooler packaging area.",
    whatItDoesNotProve: "It does not prove cooling capacity, fan clearance, hose routing, or hood/latch support clearance.",
    warnings: ["Cooling stack dimensions and airflow needs remain open until measured."],
  },
  {
    id: "brake-wheel-zone",
    label: "Wheel/brake clearance unknown",
    system: "Brakes",
    tone: "unknown",
    position: [2.05, 0.34, 1.44],
    focusPresetId: "brakes",
    confidenceLevel: "Low",
    sourceType: "Mock viewer geometry",
    evidenceCount: 0,
    lastVerified: "Not verified",
    conflictStatus: "No wheel template evidence attached",
    fitmentStatus: "Unknown",
    whatItProves: "Shows where brake and wheel clearance checks should be surfaced.",
    whatItDoesNotProve: "It does not prove rotor diameter, caliper profile, spoke clearance, offset, or hub compatibility.",
    warnings: ["Brake and wheel fitment needs a template or measured evidence before purchase."],
  },
];

export function getFocusPreset(id: ViewerFocusPresetId) {
  return viewerFocusPresets.find((preset) => preset.id === id) ?? viewerFocusPresets[0];
}

export function suggestModelIdForParts(parts: Part[]) {
  for (const part of parts) {
    const suggestedModelId = categoryModelPreference[part.category];
    if (suggestedModelId) return suggestedModelId;
  }
  return "mock-air-filter-stl";
}

export function getSelectedPartForModel(parts: Part[], category: PartCategory | "General automotive visual") {
  if (category === "General automotive visual") return null;
  return parts.find((part) => part.category === category) ?? null;
}
