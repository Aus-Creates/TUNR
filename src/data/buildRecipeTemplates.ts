export type BuildRecipeItemType = "TASK" | "PART_CATEGORY" | "SERVICE" | "INSPECTION" | "TESTING" | "COSMETIC";
export type BuildRecipeRequirementLevel = "REQUIRED" | "RECOMMENDED" | "OPTIONAL";

export interface BuildRecipeItemSeed {
  title: string;
  itemType: BuildRecipeItemType;
  partCategory?: string | null;
  requirementLevel: BuildRecipeRequirementLevel;
  notes?: string | null;
  estimatedCostMin?: number | null;
  estimatedCostMax?: number | null;
}

export interface BuildRecipeStageSeed {
  name: string;
  description: string;
  items: BuildRecipeItemSeed[];
}

export interface BuildRecipeTemplateSeed {
  id: string;
  name: string;
  description: string;
  difficulty: string;
  estimatedBudgetMin: number;
  estimatedBudgetMax: number;
  targetUseCase: string;
  stages: BuildRecipeStageSeed[];
}

export const buildRecipeTemplates: BuildRecipeTemplateSeed[] = [
  {
    id: "recipe-daily-driver-refresh",
    name: "Daily Driver Refresh",
    description: "A practical baseline path for making an existing car safer, cleaner, and more reliable before mild upgrades.",
    difficulty: "Beginner",
    estimatedBudgetMin: 900,
    estimatedBudgetMax: 3500,
    targetUseCase: "Reliable street use",
    stages: [
      {
        name: "Stage 0: Safety Check",
        description: "Confirm the car is safe enough to keep driving and planning.",
        items: [
          { title: "Tire condition check", itemType: "INSPECTION", partCategory: "Tires", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 40 },
          { title: "Brake pads and rotors", itemType: "PART_CATEGORY", partCategory: "Brakes", requirementLevel: "REQUIRED", estimatedCostMin: 180, estimatedCostMax: 700 },
          { title: "Lights and basic electrical check", itemType: "INSPECTION", partCategory: "Electrical", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 120 },
          { title: "Leak inspection", itemType: "INSPECTION", partCategory: "Engine", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 120 },
          { title: "Suspension noise check", itemType: "INSPECTION", partCategory: "Suspension", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 160 },
        ],
      },
      {
        name: "Stage 1: Reliability",
        description: "Catch up on service before adding performance load.",
        items: [
          { title: "Oil change", itemType: "SERVICE", partCategory: "Engine", requirementLevel: "REQUIRED", estimatedCostMin: 45, estimatedCostMax: 140 },
          { title: "Coolant service", itemType: "SERVICE", partCategory: "Cooling System", requirementLevel: "RECOMMENDED", estimatedCostMin: 80, estimatedCostMax: 240 },
          { title: "Spark plugs", itemType: "PART_CATEGORY", partCategory: "Ignition", requirementLevel: "RECOMMENDED", estimatedCostMin: 35, estimatedCostMax: 180 },
          { title: "Engine and cabin filters", itemType: "SERVICE", partCategory: "Engine", requirementLevel: "RECOMMENDED", estimatedCostMin: 35, estimatedCostMax: 120 },
          { title: "Battery and charging check", itemType: "INSPECTION", partCategory: "Electrical", requirementLevel: "RECOMMENDED", estimatedCostMin: 0, estimatedCostMax: 220 },
        ],
      },
      {
        name: "Stage 2: Driving Feel",
        description: "Tighten worn chassis parts before chasing power.",
        items: [
          { title: "Shocks or struts", itemType: "PART_CATEGORY", partCategory: "Suspension", requirementLevel: "RECOMMENDED", estimatedCostMin: 260, estimatedCostMax: 900 },
          { title: "Worn bushings review", itemType: "INSPECTION", partCategory: "Suspension", requirementLevel: "RECOMMENDED", estimatedCostMin: 0, estimatedCostMax: 350 },
          { title: "Alignment", itemType: "SERVICE", partCategory: "Suspension", requirementLevel: "REQUIRED", estimatedCostMin: 90, estimatedCostMax: 220 },
        ],
      },
      {
        name: "Stage 3: Mild Upgrades",
        description: "Small upgrades after the car has a healthy baseline.",
        items: [
          { title: "Wheels and tires", itemType: "PART_CATEGORY", partCategory: "Wheels/Tires", requirementLevel: "OPTIONAL", estimatedCostMin: 700, estimatedCostMax: 1800 },
          { title: "Intake category", itemType: "PART_CATEGORY", partCategory: "Engine", requirementLevel: "OPTIONAL", estimatedCostMin: 120, estimatedCostMax: 450 },
          { title: "Exhaust category", itemType: "PART_CATEGORY", partCategory: "Exhaust", requirementLevel: "OPTIONAL", estimatedCostMin: 250, estimatedCostMax: 1200 },
        ],
      },
    ],
  },
  {
    id: "recipe-first-project-car-rescue",
    name: "First Project Car Rescue",
    description: "A slow, practical path for a neglected car: make it safe, stop deterioration, then decide whether upgrades make sense.",
    difficulty: "Beginner to Moderate",
    estimatedBudgetMin: 1200,
    estimatedBudgetMax: 6500,
    targetUseCase: "First project baseline",
    stages: [
      {
        name: "Stage 0: Triage",
        description: "Find deal-breaking safety or structural problems before buying parts.",
        items: [
          { title: "Rust and structural inspection", itemType: "INSPECTION", partCategory: "Body/Chassis", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 250 },
          { title: "Brake system inspection", itemType: "INSPECTION", partCategory: "Brakes", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 180 },
          { title: "Tire age and condition", itemType: "INSPECTION", partCategory: "Tires", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 40 },
          { title: "Fluid leak map", itemType: "INSPECTION", partCategory: "Engine", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 140 },
        ],
      },
      {
        name: "Stage 1: Make It Start and Stop",
        description: "Basic systems before cosmetic or performance changes.",
        items: [
          { title: "Battery and grounds", itemType: "SERVICE", partCategory: "Electrical", requirementLevel: "REQUIRED", estimatedCostMin: 80, estimatedCostMax: 260 },
          { title: "Brake pads, rotors, lines, and fluid", itemType: "PART_CATEGORY", partCategory: "Brakes", requirementLevel: "REQUIRED", estimatedCostMin: 250, estimatedCostMax: 1200 },
          { title: "Fuel system safety check", itemType: "INSPECTION", partCategory: "Fuel System", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 400 },
        ],
      },
      {
        name: "Stage 2: Baseline Maintenance",
        description: "Replace neglected service items and confirm drivability.",
        items: [
          { title: "Oil, coolant, brake, and transmission fluid baseline", itemType: "SERVICE", partCategory: "Maintenance", requirementLevel: "RECOMMENDED", estimatedCostMin: 180, estimatedCostMax: 700 },
          { title: "Belts and hoses", itemType: "PART_CATEGORY", partCategory: "Cooling System", requirementLevel: "RECOMMENDED", estimatedCostMin: 80, estimatedCostMax: 350 },
          { title: "Ignition tune-up category", itemType: "PART_CATEGORY", partCategory: "Ignition", requirementLevel: "RECOMMENDED", estimatedCostMin: 70, estimatedCostMax: 350 },
        ],
      },
      {
        name: "Stage 3: Decide the Direction",
        description: "Only plan upgrades once the car proves it can be made reliable.",
        items: [
          { title: "Road test and issue log", itemType: "TESTING", partCategory: null, requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 0 },
          { title: "Budget review before upgrades", itemType: "TASK", partCategory: null, requirementLevel: "RECOMMENDED", estimatedCostMin: 0, estimatedCostMax: 0 },
        ],
      },
    ],
  },
  {
    id: "recipe-budget-street-build",
    name: "Budget Street Build",
    description: "A budget-conscious path that prioritizes safety, feel, and reliability before affordable power changes.",
    difficulty: "Moderate",
    estimatedBudgetMin: 1800,
    estimatedBudgetMax: 7000,
    targetUseCase: "Street performance on a budget",
    stages: [
      {
        name: "Stage 0: Baseline and Safety",
        description: "No cheap power upgrades until the car is safe and consistent.",
        items: [
          { title: "Maintenance scanner pass", itemType: "INSPECTION", partCategory: null, requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 0 },
          { title: "Brake service category", itemType: "PART_CATEGORY", partCategory: "Brakes", requirementLevel: "REQUIRED", estimatedCostMin: 200, estimatedCostMax: 900 },
          { title: "Good tires", itemType: "PART_CATEGORY", partCategory: "Tires", requirementLevel: "REQUIRED", estimatedCostMin: 450, estimatedCostMax: 1200 },
        ],
      },
      {
        name: "Stage 1: Handling",
        description: "Make the car predictable before making it faster.",
        items: [
          { title: "Alignment", itemType: "SERVICE", partCategory: "Suspension", requirementLevel: "REQUIRED", estimatedCostMin: 90, estimatedCostMax: 220 },
          { title: "Shocks/struts or basic suspension refresh", itemType: "PART_CATEGORY", partCategory: "Suspension", requirementLevel: "RECOMMENDED", estimatedCostMin: 300, estimatedCostMax: 1200 },
          { title: "Sway bar or bushing category", itemType: "PART_CATEGORY", partCategory: "Suspension", requirementLevel: "OPTIONAL", estimatedCostMin: 120, estimatedCostMax: 700 },
        ],
      },
      {
        name: "Stage 2: Breathing Mods",
        description: "Generic intake/exhaust planning without exact part claims.",
        items: [
          { title: "Intake category", itemType: "PART_CATEGORY", partCategory: "Engine", requirementLevel: "OPTIONAL", estimatedCostMin: 120, estimatedCostMax: 450 },
          { title: "Exhaust category", itemType: "PART_CATEGORY", partCategory: "Exhaust", requirementLevel: "OPTIONAL", estimatedCostMin: 300, estimatedCostMax: 1400 },
          { title: "Emissions legality check", itemType: "INSPECTION", partCategory: "Legal/Emissions", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 0 },
        ],
      },
      {
        name: "Stage 3: Tune and Test",
        description: "Confirm changes work together safely.",
        items: [
          { title: "Basic tune or calibration review", itemType: "TESTING", partCategory: "Tuning", requirementLevel: "RECOMMENDED", estimatedCostMin: 250, estimatedCostMax: 900 },
          { title: "Post-install inspection and road test", itemType: "TESTING", partCategory: null, requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 160 },
        ],
      },
    ],
  },
  {
    id: "recipe-oem-plus-clean-build",
    name: "OEM+ Clean Build",
    description: "A clean, restrained build path focused on reliability, factory-like feel, subtle upgrades, and appearance.",
    difficulty: "Beginner to Moderate",
    estimatedBudgetMin: 1500,
    estimatedBudgetMax: 8500,
    targetUseCase: "Clean street car",
    stages: [
      {
        name: "Stage 0: Baseline",
        description: "Restore the factory baseline before improving it.",
        items: [
          { title: "Maintenance catch-up list", itemType: "SERVICE", partCategory: "Maintenance", requirementLevel: "REQUIRED", estimatedCostMin: 200, estimatedCostMax: 900 },
          { title: "Leaks and warning light check", itemType: "INSPECTION", partCategory: "Engine", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 160 },
          { title: "Brake and tire check", itemType: "INSPECTION", partCategory: "Safety", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 120 },
        ],
      },
      {
        name: "Stage 1: Factory Feel",
        description: "Reduce wear, noise, and looseness.",
        items: [
          { title: "Bushings and mounts review", itemType: "INSPECTION", partCategory: "Suspension", requirementLevel: "RECOMMENDED", estimatedCostMin: 0, estimatedCostMax: 500 },
          { title: "Shocks/struts category", itemType: "PART_CATEGORY", partCategory: "Suspension", requirementLevel: "RECOMMENDED", estimatedCostMin: 300, estimatedCostMax: 1100 },
          { title: "Alignment", itemType: "SERVICE", partCategory: "Suspension", requirementLevel: "REQUIRED", estimatedCostMin: 90, estimatedCostMax: 220 },
        ],
      },
      {
        name: "Stage 2: Subtle Upgrades",
        description: "Keep the build usable and clean.",
        items: [
          { title: "OEM+ wheel and tire category", itemType: "PART_CATEGORY", partCategory: "Wheels/Tires", requirementLevel: "OPTIONAL", estimatedCostMin: 800, estimatedCostMax: 2200 },
          { title: "Mild brake upgrade category", itemType: "PART_CATEGORY", partCategory: "Brakes", requirementLevel: "OPTIONAL", estimatedCostMin: 250, estimatedCostMax: 1200 },
          { title: "Mild exhaust category", itemType: "PART_CATEGORY", partCategory: "Exhaust", requirementLevel: "OPTIONAL", estimatedCostMin: 350, estimatedCostMax: 1500 },
        ],
      },
      {
        name: "Stage 3: Finish",
        description: "Clean details and documentation.",
        items: [
          { title: "Interior refresh tasks", itemType: "COSMETIC", partCategory: "Interior", requirementLevel: "OPTIONAL", estimatedCostMin: 150, estimatedCostMax: 1500 },
          { title: "Paint/body detail plan", itemType: "COSMETIC", partCategory: "Body Panels", requirementLevel: "OPTIONAL", estimatedCostMin: 250, estimatedCostMax: 2500 },
          { title: "Build documentation and receipts", itemType: "TASK", partCategory: null, requirementLevel: "RECOMMENDED", estimatedCostMin: 0, estimatedCostMax: 0 },
        ],
      },
    ],
  },
  {
    id: "recipe-track-starter-build",
    name: "Track Starter Build",
    description: "A conservative first track-day path focused on safety, heat management, braking, tires, and post-event inspection.",
    difficulty: "Moderate",
    estimatedBudgetMin: 2500,
    estimatedBudgetMax: 12000,
    targetUseCase: "Beginner track days",
    stages: [
      {
        name: "Stage 0: Safety and Inspection",
        description: "Track use raises risk; inspect before modifying.",
        items: [
          { title: "Brake system inspection", itemType: "INSPECTION", partCategory: "Brakes", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 180 },
          { title: "Tire condition and age", itemType: "INSPECTION", partCategory: "Tires", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 40 },
          { title: "Fluid leak and overheating review", itemType: "INSPECTION", partCategory: "Engine", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 180 },
          { title: "Seat belt and safety equipment review", itemType: "INSPECTION", partCategory: "Safety Equipment", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 600 },
        ],
      },
      {
        name: "Stage 1: Brakes and Fluids",
        description: "Prioritize stopping and heat resistance.",
        items: [
          { title: "Track-appropriate brake pads category", itemType: "PART_CATEGORY", partCategory: "Brakes", requirementLevel: "REQUIRED", estimatedCostMin: 180, estimatedCostMax: 650 },
          { title: "High-temp brake fluid", itemType: "SERVICE", partCategory: "Brakes", requirementLevel: "REQUIRED", estimatedCostMin: 40, estimatedCostMax: 180 },
          { title: "Cooling system baseline", itemType: "SERVICE", partCategory: "Cooling System", requirementLevel: "RECOMMENDED", estimatedCostMin: 120, estimatedCostMax: 600 },
        ],
      },
      {
        name: "Stage 2: Tires and Alignment",
        description: "Grip and predictable behavior beat power for first track days.",
        items: [
          { title: "Performance tire category", itemType: "PART_CATEGORY", partCategory: "Tires", requirementLevel: "REQUIRED", estimatedCostMin: 650, estimatedCostMax: 1800 },
          { title: "Track-friendly alignment", itemType: "SERVICE", partCategory: "Suspension", requirementLevel: "RECOMMENDED", estimatedCostMin: 120, estimatedCostMax: 280 },
          { title: "Wheel torque and inspection routine", itemType: "TASK", partCategory: "Tools", requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 120 },
        ],
      },
      {
        name: "Stage 3: Testing",
        description: "Validate the car after upgrades and after every event.",
        items: [
          { title: "Pre-event checklist", itemType: "TASK", partCategory: null, requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 0 },
          { title: "Post-session inspection", itemType: "TESTING", partCategory: null, requirementLevel: "REQUIRED", estimatedCostMin: 0, estimatedCostMax: 0 },
          { title: "Power upgrades only after reliability data", itemType: "TASK", partCategory: "Power", requirementLevel: "OPTIONAL", estimatedCostMin: 0, estimatedCostMax: 0 },
        ],
      },
    ],
  },
];
