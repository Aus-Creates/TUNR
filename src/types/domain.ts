export type CompatibilityStatus = "DIRECT_FIT" | "NEEDS_SUPPORTING_PARTS" | "FABRICATION_LIKELY" | "KNOWN_CONFLICT" | "UNKNOWN";
export type VerificationSource =
  | "MANUFACTURER_VERIFIED"
  | "SHOP_VERIFIED"
  | "COMMUNITY_VERIFIED"
  | "LICENSED_DATA"
  | "USER_SUBMITTED"
  | "AI_ASSISTED_UNVERIFIED"
  | "MARKETPLACE_PROVIDED"
  | "ACES_IMPORT"
  | "PIES_IMPORT"
  | "NHTSA_VPIC"
  | "FUELECONOMY_GOV"
  | "NHTSA_RECALLS"
  | "NHTSA_SAFETY_RATINGS"
  | "MOCK_DEMO_DATA"
  | "UNKNOWN";
export type PartCategory =
  | "Engine"
  | "Transmission"
  | "Engine Mounts"
  | "Transmission Mounts"
  | "Crossmember"
  | "ECU"
  | "Wiring Harness"
  | "Fuel System"
  | "Cooling System"
  | "Exhaust"
  | "Suspension"
  | "Brakes"
  | "Wheels"
  | "Tires"
  | "Body Panels"
  | "Interior"
  | "Tools"
  | "Safety Equipment";
export type WarningSeverity = "Info" | "Caution" | "Warning" | "Critical";
export type BuildGoal = "Daily repair" | "OEM replacement" | "Engine swap" | "Transmission swap" | "Performance build" | "Off-road build" | "Restoration" | "Track build" | "Budget build" | "Full custom build";
export type GuideType = "Manufacturer Install PDF" | "OEM Repair Data" | "Torque Specs" | "Wiring Diagram" | "User Guide" | "Shop Writeup" | "Video Guide";
export type ManualLicenseStatus = "PUBLIC_MANUFACTURER_DOC" | "LICENSED_REPAIR_DATA" | "USER_CREATED" | "SHOP_CREATED" | "LINK_ONLY" | "UNKNOWN_LICENSE" | "RESTRICTED_DO_NOT_HOST";
export type DataSourceStatus = "public" | "licensed" | "restricted" | "marketplace" | "manufacturer" | "community" | "mock";
export type BuildSystem = "Drivetrain" | "Cooling" | "Fuel" | "Wiring/ECU" | "Exhaust" | "Brakes" | "Suspension" | "Wheels/Tires" | "Manuals" | "Safety";
export type BuildHealthStatus = "Complete" | "Needs Review" | "Missing Required Parts" | "Unknown Data" | "Conflict";

export interface SourceMeta {
  source: VerificationSource;
  label: string;
  confidence: number;
  lastUpdated: string;
  evidenceCount?: number;
  url?: string;
  notes?: string;
}

export interface VehicleSpecs {
  displacementLiters?: number;
  cylinders?: number;
  driveType?: string;
  transmissionType?: string;
  fuelType?: string;
  mpgCombined?: number;
  emissions?: string;
  source?: SourceMeta;
  matchConfidence?: number;
}

export interface Vehicle {
  id: string;
  year: number;
  make: string;
  model: string;
  trim: string;
  generation: string;
  drivetrain: string;
  engine: string;
  transmission: string;
  bodyStyle: string;
  platform: string;
  notes: string;
  specs?: VehicleSpecs;
  sources: SourceMeta[];
  rawSourceRecord?: unknown;
}

export interface PartRequirement {
  partId?: string;
  category?: PartCategory;
  label: string;
  reason: string;
  required: boolean;
  safetyCritical?: boolean;
  source: VerificationSource;
}

export interface PartConflict {
  partId?: string;
  category?: PartCategory;
  message: string;
  severity: WarningSeverity;
  source: VerificationSource;
}

export interface Part {
  id: string;
  name: string;
  brand: string;
  partNumber: string;
  category: PartCategory;
  subcategory: string;
  description: string;
  priceEstimate: number;
  imageUrl?: string;
  model3dUrl?: string;
  has3dModel: boolean;
  hasManual: boolean;
  compatibleVehicleIds: string[];
  dimensions: Record<string, string | number | undefined>;
  weight?: number;
  interfaces: { type: string; value: string; confidence: number }[];
  requires: PartRequirement[];
  conflicts: PartConflict[];
  warnings: string[];
  verificationSources: SourceMeta[];
  confidenceScore: number;
  compatibilityStatus: CompatibilityStatus;
}

export interface Manual {
  id: string;
  title: string;
  sourceType: string;
  relatedPartIds: string[];
  relatedVehicleIds: string[];
  guideType: GuideType;
  difficulty: "Easy" | "Moderate" | "Advanced" | "Professional";
  estimatedTime: string;
  toolsRequired: string[];
  safetyWarnings: string[];
  verificationStatus: CompatibilityStatus;
  licenseStatus: ManualLicenseStatus;
  allowedUsage: string;
  originalUrl?: string;
  uploadedBy?: string;
  version?: string;
  lastVerifiedAt?: string;
  summary: string;
  mockUrl: string;
  sources: SourceMeta[];
}

export interface BuildRecipe {
  id: string;
  title: string;
  vehicleId: string;
  goal: BuildGoal;
  description: string;
  selectedPartIds: string[];
  requiredPartIds: string[];
  warnings: string[];
  confidenceScore: number;
  estimatedCost: number;
  difficulty: "Easy" | "Moderate" | "Advanced" | "Professional";
  verifiedBy: VerificationSource[];
  evidence: string[];
}

export interface CompatibilityRule {
  id: string;
  ruleType: "requires" | "conflicts" | "warns" | "verifies";
  sourcePartId?: string;
  targetPartId?: string;
  vehicleId?: string;
  condition: string;
  resultStatus: CompatibilityStatus;
  message: string;
  severity: WarningSeverity;
  requiredPartIds: string[];
  confidence: number;
  source: VerificationSource;
}

export interface BuildWarning {
  id: string;
  severity: WarningSeverity;
  system: BuildSystem;
  message: string;
  source: VerificationSource;
}

export interface RequiredPartCheck {
  id: string;
  label: string;
  category?: PartCategory;
  sourcePartId?: string;
  matchedPartId?: string;
  status: "Already in build" | "Missing" | "Optional" | "Unknown" | "Safety-critical";
  reason: string;
  safetyCritical?: boolean;
}

export interface BuildHealthItem {
  system: BuildSystem;
  status: BuildHealthStatus;
  score: number;
  notes: string;
}

export interface VerificationSummaryItem {
  source: VerificationSource;
  label: string;
  count: number;
  confidence: number;
}

export interface CompatibilityResult {
  overallConfidenceScore: number;
  compatibilityStatus: CompatibilityStatus;
  warnings: BuildWarning[];
  conflicts: BuildWarning[];
  requiredMissingParts: RequiredPartCheck[];
  requiredPartChecks: RequiredPartCheck[];
  buildHealthBySystem: BuildHealthItem[];
  verificationSummary: VerificationSummaryItem[];
  riskLevel: "Low" | "Medium" | "High" | "Critical";
  scoreExplanation: string[];
}

export interface Recall {
  id: string;
  campaignNumber: string;
  make: string;
  model: string;
  modelYear: number;
  component: string;
  summary: string;
  consequence?: string;
  remedy?: string;
  source: SourceMeta;
}

export interface SafetyRating {
  id: string;
  vehicleId: string;
  overallRating?: string;
  frontalCrashRating?: string;
  sideCrashRating?: string;
  rolloverRating?: string;
  source: SourceMeta;
}

export interface DatasetRegistryEntry {
  id: string;
  name: string;
  sourceType: DataSourceStatus;
  statusLabel: string;
  lastSyncDate: string;
  recordsImported: number;
  usedFor: string;
  notUsedFor: string;
  reliabilityNotes: string;
  sourceUrl?: string;
}
