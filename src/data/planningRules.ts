export type DependencyType = "REQUIRED" | "RECOMMENDED" | "OPTIONAL" | "CONDITIONAL" | "SERVICE" | "TOOL";
export type DependencyRequirementLevel = "REQUIRED" | "RECOMMENDED" | "OPTIONAL" | "CONDITIONAL";
export type PlanningWarningSeverity = "INFO" | "CAUTION" | "WARNING" | "CRITICAL";
export type PlanningWarningType =
  | "MISSING_DEPENDENCY"
  | "INSTALL_DIFFICULTY"
  | "BUDGET_RISK"
  | "RELIABILITY_RISK"
  | "SAFETY_RISK"
  | "FITMENT_UNKNOWN"
  | "GOAL_MISMATCH"
  | "LEGAL_EMISSIONS_NOTE"
  | "DUPLICATE_OVERLAP";

export interface DependencyRuleSeed {
  id: string;
  triggerCategory: string;
  dependencyTitle: string;
  dependencyCategory: string;
  dependencyType: DependencyType;
  requirementLevel: DependencyRequirementLevel;
  conditionText?: string | null;
  reason: string;
  confidence: number;
}

export interface WarningRuleSeed {
  id: string;
  triggerCategory: string;
  warningType: PlanningWarningType;
  severity: PlanningWarningSeverity;
  title: string;
  message: string;
  whatToCheck: string;
  confidence: number;
}

export const genericFitmentWarningRuleId = "warning-generic-fitment-unknown";
export const maintenanceDiagnoseWarningRuleId = "warning-maintenance-diagnose-performance";
export const duplicateCategoryWarningRuleId = "warning-duplicate-category-overlap";

const dependency = (
  id: string,
  triggerCategory: string,
  dependencyTitle: string,
  dependencyCategory: string,
  dependencyType: DependencyType,
  requirementLevel: DependencyRequirementLevel,
  reason: string,
  conditionText?: string,
): DependencyRuleSeed => ({
  id,
  triggerCategory,
  dependencyTitle,
  dependencyCategory,
  dependencyType,
  requirementLevel,
  reason,
  conditionText,
  confidence: requirementLevel === "REQUIRED" ? 78 : 62,
});

const warning = (
  id: string,
  triggerCategory: string,
  warningType: PlanningWarningType,
  severity: PlanningWarningSeverity,
  title: string,
  message: string,
  whatToCheck: string,
): WarningRuleSeed => ({
  id,
  triggerCategory,
  warningType,
  severity,
  title,
  message,
  whatToCheck,
  confidence: severity === "CRITICAL" ? 82 : severity === "WARNING" ? 72 : 58,
});

export const dependencyRules: DependencyRuleSeed[] = [
  dependency("dep-intake-clamps", "Intake", "Intake couplers, clamps, and vacuum fittings", "Intake hardware", "REQUIRED", "REQUIRED", "An intake cannot be sealed or routed safely without the correct connecting hardware."),
  dependency("dep-intake-sensor", "Intake", "Sensor or MAF mounting solution", "Engine management", "CONDITIONAL", "CONDITIONAL", "Some intake layouts relocate or change the sensor housing.", "Needed when the factory sensor does not mount in the new intake."),

  dependency("dep-catback-gaskets", "Cat-back exhaust", "Exhaust gaskets, clamps, and replacement hardware", "Exhaust hardware", "REQUIRED", "REQUIRED", "Old hardware often cannot be reused and leaks undermine the installation."),
  dependency("dep-catback-hangers", "Cat-back exhaust", "Exhaust hangers or isolators", "Exhaust hardware", "CONDITIONAL", "CONDITIONAL", "Worn or differently positioned hangers can cause rattles and poor alignment.", "Needed when factory hangers are damaged or do not align."),
  dependency("dep-catback-leak-check", "Cat-back exhaust", "Post-install exhaust leak and clearance check", "Inspection", "SERVICE", "RECOMMENDED", "A heat-cycle inspection catches leaks and contact points before they become damage."),

  dependency("dep-headers-gaskets", "Headers", "Header gaskets, studs, and locking hardware", "Exhaust hardware", "REQUIRED", "REQUIRED", "Headers need fresh sealing and reliable fasteners."),
  dependency("dep-headers-o2", "Headers", "Oxygen-sensor extension or relocation plan", "Engine management", "CONDITIONAL", "CONDITIONAL", "Header routing can move sensor locations.", "Needed when sensor bungs move or harness reach changes."),
  dependency("dep-headers-heat", "Headers", "Heat shielding and nearby component protection", "Heat management", "RECOMMENDED", "RECOMMENDED", "Headers add heat near wiring, hoses, steering, and body panels."),
  dependency("dep-headers-tune", "Headers", "Calibration or tune review", "Tuning", "SERVICE", "CONDITIONAL", "Airflow changes may require calibration review.", "Needed when sensor behavior, fueling, or emissions monitoring changes."),

  dependency("dep-coilovers-alignment", "Coilovers", "Professional alignment", "Alignment", "SERVICE", "REQUIRED", "Ride-height changes alter alignment and tire wear."),
  dependency("dep-coilovers-clearance", "Coilovers", "Wheel, tire, brake-line, and full-lock clearance check", "Inspection", "CONDITIONAL", "REQUIRED", "Suspension travel and component position change with height and setup."),
  dependency("dep-coilovers-corner-balance", "Coilovers", "Corner balance", "Chassis setup", "SERVICE", "OPTIONAL", "Corner balance can improve consistency on adjustable performance setups."),

  dependency("dep-springs-alignment", "Lowering springs", "Professional alignment", "Alignment", "SERVICE", "REQUIRED", "Lowering changes suspension geometry and tire wear."),
  dependency("dep-springs-dampers", "Lowering springs", "Damper, bump-stop, and mount condition review", "Suspension", "RECOMMENDED", "RECOMMENDED", "Worn dampers or mounts can make lowering unsafe or unpleasant."),
  dependency("dep-springs-tool", "Lowering springs", "Correct spring compression equipment", "Tools", "TOOL", "CONDITIONAL", "Compressed springs store dangerous energy.", "Needed when the suspension design requires spring compression."),

  dependency("dep-wheels-lugs", "Wheels/tires", "Correct lug hardware or wheel bolts", "Wheel hardware", "REQUIRED", "REQUIRED", "Seat type, thread engagement, and hardware dimensions must match."),
  dependency("dep-wheels-balance", "Wheels/tires", "Mounting and balancing service", "Tire service", "SERVICE", "REQUIRED", "New wheel and tire assemblies must be mounted and balanced correctly."),
  dependency("dep-wheels-hub", "Wheels/tires", "Hub-centric rings or hub fitment solution", "Wheel hardware", "CONDITIONAL", "CONDITIONAL", "Center-bore differences may require an approved centering solution.", "Needed when wheel center bore differs from the hub."),
  dependency("dep-wheels-clearance", "Wheels/tires", "Brake, suspension, fender, and full-lock clearance check", "Inspection", "CONDITIONAL", "REQUIRED", "Diameter alone does not establish offset, spoke, or body clearance."),

  dependency("dep-brakes-hardware", "Brake pads/rotors", "Brake hardware and wear-sensor review", "Brake hardware", "CONDITIONAL", "RECOMMENDED", "Clips, pins, sensors, and damaged fasteners may need replacement."),
  dependency("dep-brakes-fluid", "Brake pads/rotors", "Brake fluid condition and bleed plan", "Brake fluid", "SERVICE", "RECOMMENDED", "Opening the hydraulic system or finding old fluid changes the service scope."),
  dependency("dep-brakes-tool", "Brake pads/rotors", "Torque wrench and safe lifting equipment", "Tools", "TOOL", "REQUIRED", "Brake and wheel fasteners are safety-critical."),

  dependency("dep-bigbrake-wheels", "Big brake kit", "Verified wheel diameter and spoke-clearance check", "Wheels/tires", "CONDITIONAL", "REQUIRED", "Large calipers can conflict with wheel barrels or spokes."),
  dependency("dep-bigbrake-lines", "Big brake kit", "Compatible brake lines and routing review", "Brake lines", "CONDITIONAL", "RECOMMENDED", "Caliper location and travel can change line length or routing."),
  dependency("dep-bigbrake-fluid", "Big brake kit", "Brake fluid, bleed, and leak check", "Brake service", "SERVICE", "REQUIRED", "Hydraulic work requires a complete bleed and careful leak inspection."),
  dependency("dep-bigbrake-balance", "Big brake kit", "Master cylinder, booster, and brake-balance review", "Brake system", "CONDITIONAL", "CONDITIONAL", "Large brake changes can alter pedal feel and front/rear balance.", "Needed when piston area or system balance changes substantially."),

  dependency("dep-cooling-coolant", "Radiator/cooling upgrade", "Correct coolant, distilled water, and fill plan", "Cooling consumables", "REQUIRED", "REQUIRED", "Cooling work requires correct fluid and a controlled refill."),
  dependency("dep-cooling-hoses", "Radiator/cooling upgrade", "Hoses, clamps, cap, and overflow routing review", "Cooling hardware", "CONDITIONAL", "RECOMMENDED", "Port sizes and routing commonly differ between cooling components."),
  dependency("dep-cooling-fans", "Radiator/cooling upgrade", "Fan, relay, fuse, and temperature-control plan", "Cooling electrical", "CONDITIONAL", "CONDITIONAL", "An electric-fan change needs protected wiring and a control strategy.", "Needed when factory fan control is not retained."),
  dependency("dep-cooling-bleed", "Radiator/cooling upgrade", "Cooling-system bleed and temperature test", "Cooling service", "SERVICE", "REQUIRED", "Air pockets can cause overheating even when parts appear installed correctly."),

  dependency("dep-turbo-tune", "Turbo kit", "Professional engine calibration", "Tuning", "SERVICE", "REQUIRED", "Boost changes fueling and ignition requirements."),
  dependency("dep-turbo-fuel", "Turbo kit", "Fuel-system capacity and injector review", "Fuel System", "CONDITIONAL", "REQUIRED", "Insufficient fuel delivery can cause immediate engine damage."),
  dependency("dep-turbo-oil", "Turbo kit", "Turbo oil supply and drain solution", "Oil system", "REQUIRED", "REQUIRED", "The turbocharger requires reliable lubrication and unrestricted drain routing."),
  dependency("dep-turbo-heat", "Turbo kit", "Heat shielding, charge piping, and hose protection", "Heat management", "RECOMMENDED", "RECOMMENDED", "Forced induction adds heat and dense routing near vulnerable components."),
  dependency("dep-turbo-monitoring", "Turbo kit", "Wideband and boost monitoring plan", "Instrumentation", "RECOMMENDED", "RECOMMENDED", "Monitoring helps identify unsafe fueling or boost behavior during setup."),

  dependency("dep-supercharger-tune", "Supercharger kit", "Professional engine calibration", "Tuning", "SERVICE", "REQUIRED", "Forced induction changes fueling and ignition requirements."),
  dependency("dep-supercharger-fuel", "Supercharger kit", "Fuel-system capacity and injector review", "Fuel System", "CONDITIONAL", "REQUIRED", "The fuel system must support the intended airflow and power level."),
  dependency("dep-supercharger-belt", "Supercharger kit", "Belt drive, tensioner, and pulley alignment review", "Accessory drive", "REQUIRED", "REQUIRED", "Poor belt alignment can damage components and make boost inconsistent."),
  dependency("dep-supercharger-cooling", "Supercharger kit", "Charge-air and engine-cooling review", "Cooling System", "RECOMMENDED", "RECOMMENDED", "Added heat can exceed the stock cooling margin."),

  dependency("dep-clutch-bearings", "Clutch", "Release bearing, pilot bearing, and related hardware", "Clutch hardware", "RECOMMENDED", "RECOMMENDED", "High-labor access makes worn related parts expensive to revisit."),
  dependency("dep-clutch-flywheel", "Clutch", "Flywheel inspection, machining, or replacement plan", "Flywheel", "CONDITIONAL", "REQUIRED", "The friction surface condition directly affects clutch life and behavior."),
  dependency("dep-clutch-fluid", "Clutch", "Hydraulic fluid and bleed plan", "Clutch service", "SERVICE", "CONDITIONAL", "Hydraulic systems may be opened or require adjustment.", "Needed for hydraulic clutch systems."),
  dependency("dep-clutch-jack", "Clutch", "Transmission jack or safe transmission support", "Tools", "TOOL", "REQUIRED", "A transmission is too heavy and unstable for improvised support."),

  dependency("dep-engine-mounts", "Engine swap", "Engine mount solution", "Engine mounts", "REQUIRED", "REQUIRED", "The engine needs a documented mounting strategy."),
  dependency("dep-engine-trans", "Engine swap", "Transmission or bellhousing compatibility plan", "Transmission", "CONDITIONAL", "REQUIRED", "Engine and transmission interfaces cannot be assumed compatible."),
  dependency("dep-engine-ecu", "Engine swap", "ECU, wiring harness, sensors, and calibration plan", "Wiring/ECU", "REQUIRED", "REQUIRED", "The engine needs a complete control and wiring strategy."),
  dependency("dep-engine-fuel", "Engine swap", "Fuel delivery and pressure plan", "Fuel System", "REQUIRED", "REQUIRED", "Fuel type, pressure, return strategy, and capacity must be planned."),
  dependency("dep-engine-cooling", "Engine swap", "Radiator, fans, hoses, and bleed plan", "Cooling System", "REQUIRED", "REQUIRED", "Cooling capacity and routing must match the new drivetrain."),
  dependency("dep-engine-exhaust", "Engine swap", "Exhaust/header routing solution", "Exhaust", "CONDITIONAL", "REQUIRED", "Chassis, steering, and floor clearance often drive custom exhaust work."),
  dependency("dep-engine-driveline", "Engine swap", "Crossmember, driveshaft, and driveline geometry check", "Driveline", "CONDITIONAL", "REQUIRED", "Drivetrain position changes can require fabrication or revised driveline parts."),

  dependency("dep-trans-crossmember", "Transmission swap", "Transmission mount and crossmember solution", "Transmission mounts", "REQUIRED", "REQUIRED", "The transmission needs safe support at the correct angle."),
  dependency("dep-trans-driveshaft", "Transmission swap", "Driveshaft length, yoke, and angle check", "Driveline", "CONDITIONAL", "REQUIRED", "Transmission length and output style can change the driveshaft."),
  dependency("dep-trans-shifter", "Transmission swap", "Shifter, linkage, and tunnel-clearance plan", "Shifter", "CONDITIONAL", "RECOMMENDED", "Shifter position and linkage frequently change."),
  dependency("dep-trans-clutch-converter", "Transmission swap", "Clutch/flywheel or torque-converter plan", "Transmission hardware", "REQUIRED", "REQUIRED", "Power transfer components must match the transmission and engine strategy."),
  dependency("dep-trans-controls", "Transmission swap", "ECU/TCU, wiring, and calibration review", "Wiring/ECU", "CONDITIONAL", "CONDITIONAL", "Electronic transmissions may require dedicated controls and calibration.", "Needed when transmission operation is electronically controlled."),
];

export const warningRules: WarningRuleSeed[] = [
  warning(genericFitmentWarningRuleId, "__GENERIC__", "FITMENT_UNKNOWN", "CAUTION", "Exact fitment is unknown", "This recommendation is based on a generic category rule, not confirmed vehicle-specific fitment.", "Verify dimensions, interfaces, trim, drivetrain, existing modifications, and manufacturer documentation before buying."),
  warning(maintenanceDiagnoseWarningRuleId, "__MAINTENANCE_DIAGNOSE_PERFORMANCE__", "RELIABILITY_RISK", "CRITICAL", "Diagnose the vehicle before major powertrain changes", "The latest Maintenance Scanner result is Diagnose First. Forced induction or a drivetrain swap can hide, amplify, or complicate the existing problem.", "Diagnose the reported warning light, drivability, overheating, transmission, or electrical issue before purchasing major upgrade parts."),
  warning(duplicateCategoryWarningRuleId, "__DUPLICATE_CATEGORY__", "DUPLICATE_OVERLAP", "CAUTION", "Possible overlapping build items", "More than one active planning item maps to this same generic category. They may be intentional, but could also duplicate scope or cost.", "Compare the items and remove, skip, or rename anything that covers the same work."),

  warning("warn-intake-airleak", "Intake", "RELIABILITY_RISK", "CAUTION", "Air leaks or sensor changes can cause drivability issues", "Loose clamps, vacuum leaks, or changed sensor housings can trigger rough running or a warning light.", "Confirm every connection is sealed and the sensor arrangement remains appropriate."),
  warning("warn-intake-goal", "Intake", "GOAL_MISMATCH", "INFO", "Power gains may be modest", "A generic intake may change sound more than performance and can work against a quiet OEM-style goal.", "Confirm the build goal values sound, appearance, or documented performance benefit."),

  warning("warn-catback-legal", "Cat-back exhaust", "LEGAL_EMISSIONS_NOTE", "CAUTION", "Noise and emissions rules vary", "Even downstream exhaust changes can violate local noise rules or affect inspected components.", "Check local rules and confirm emissions equipment remains intact."),
  warning("warn-catback-clearance", "Cat-back exhaust", "FITMENT_UNKNOWN", "WARNING", "Exhaust routing and clearance are not confirmed", "Floor, axle, suspension, bumper, and spare-tire clearance vary by chassis and trim.", "Verify routing at full suspension travel and through heat cycles."),

  warning("warn-headers-legal", "Headers", "LEGAL_EMISSIONS_NOTE", "WARNING", "Headers can affect emissions legality", "Catalyst position, oxygen-sensor behavior, and certification requirements vary by region.", "Verify emissions legality and sensor/catalyst requirements before purchase."),
  warning("warn-headers-install", "Headers", "INSTALL_DIFFICULTY", "WARNING", "Broken fasteners and clearance conflicts are common", "Header installation can involve seized studs, tight access, steering clearance, and custom exhaust work.", "Inspect fasteners and clearance, and budget for extraction or fabrication."),

  warning("warn-coilovers-safety", "Coilovers", "SAFETY_RISK", "WARNING", "Suspension setup affects vehicle control", "Incorrect preload, ride height, torque, or alignment can reduce grip and damage tires.", "Use safe lifting, follow setup guidance, and align the vehicle after installation."),
  warning("warn-coilovers-budget", "Coilovers", "BUDGET_RISK", "CAUTION", "Alignment and setup are part of the real cost", "The listed hardware price does not include alignment, worn mounts, seized hardware, or optional corner balance.", "Include setup and replacement-hardware costs in the budget."),

  warning("warn-springs-safety", "Lowering springs", "SAFETY_RISK", "CRITICAL", "Compressed springs can cause severe injury", "Some suspension designs store significant energy during disassembly.", "Use the correct spring equipment and professional help when the procedure is unclear."),
  warning("warn-springs-overlap", "Lowering springs", "DUPLICATE_OVERLAP", "CAUTION", "Check for overlap with planned dampers or coilovers", "Buying lowering springs can duplicate or conflict with a later complete suspension package.", "Review the full suspension plan before buying overlapping components."),

  warning("warn-wheels-fitment", "Wheels/tires", "FITMENT_UNKNOWN", "WARNING", "Wheel diameter alone does not prove fitment", "Bolt pattern, center bore, offset, backspacing, tire size, load rating, and brake clearance all matter.", "Measure and verify every interface before purchase."),
  warning("warn-wheels-safety", "Wheels/tires", "SAFETY_RISK", "WARNING", "Incorrect hardware or load rating is unsafe", "Wrong lug-seat type, insufficient thread engagement, or inadequate load rating can cause wheel failure.", "Confirm hardware, torque, load rating, and re-torque requirements."),

  warning("warn-brakes-safety", "Brake pads/rotors", "SAFETY_RISK", "CRITICAL", "Brake work is safety-critical", "Incorrect parts, contamination, loose fasteners, trapped air, or poor bedding can reduce stopping ability.", "Verify the complete brake job and test at low speed before normal driving."),
  warning("warn-brakes-duplicate", "Brake pads/rotors", "DUPLICATE_OVERLAP", "INFO", "Check overlap with a future big-brake plan", "Buying replacement pads and rotors now may duplicate parts in a planned larger brake package.", "Compare the maintenance need against the timing of the future brake plan."),

  warning("warn-bigbrake-clearance", "Big brake kit", "SAFETY_RISK", "CRITICAL", "Wheel clearance and hydraulic balance require verification", "A brake kit can physically conflict with wheels or alter pedal feel and brake balance.", "Use verified templates or measurements and review the whole hydraulic system."),
  warning("warn-bigbrake-budget", "Big brake kit", "BUDGET_RISK", "WARNING", "Supporting wheel and brake costs can be substantial", "Wheels, tires, lines, fluid, labor, and system changes may cost as much as the kit.", "Budget the full brake system and wheel-clearance solution."),

  warning("warn-cooling-air", "Radiator/cooling upgrade", "RELIABILITY_RISK", "WARNING", "Air pockets or fan-control mistakes can cause overheating", "A larger radiator does not help if airflow, fan control, hose routing, or bleeding is wrong.", "Plan airflow, controls, fill procedure, and a monitored temperature test."),
  warning("warn-cooling-safety", "Radiator/cooling upgrade", "SAFETY_RISK", "WARNING", "Hot coolant is dangerous", "Opening or testing a hot cooling system can cause severe burns.", "Work only on a cooled system and dispose of coolant safely."),

  warning("warn-turbo-reliability", "Turbo kit", "RELIABILITY_RISK", "CRITICAL", "Boost can expose or create engine problems", "Fueling, ignition, compression, oiling, cooling, and heat management must work together.", "Confirm engine health and use a qualified calibration plan before boost."),
  warning("warn-turbo-budget", "Turbo kit", "BUDGET_RISK", "WARNING", "The kit is rarely the complete project cost", "Fuel, tuning, exhaust, oiling, cooling, clutch/transmission, tools, and fabrication may exceed the kit price.", "Budget the full system and a large contingency."),

  warning("warn-supercharger-reliability", "Supercharger kit", "RELIABILITY_RISK", "CRITICAL", "Forced induction needs a healthy engine and calibration", "Fueling, ignition, belt drive, cooling, and engine condition must support the added load.", "Confirm engine health and the complete calibration/fuel plan."),
  warning("warn-supercharger-budget", "Supercharger kit", "BUDGET_RISK", "WARNING", "Supporting systems may dominate the budget", "Fuel, tuning, cooling, belt-drive, driveline, and labor costs are commonly omitted.", "Budget the entire forced-induction system, not only the head unit or kit."),

  warning("warn-clutch-install", "Clutch", "INSTALL_DIFFICULTY", "CRITICAL", "Transmission removal requires proper support", "Heavy components, tight access, and critical torque procedures make improvised work dangerous.", "Use a transmission jack or qualified shop and inspect related wear parts while accessible."),
  warning("warn-clutch-goal", "Clutch", "GOAL_MISMATCH", "CAUTION", "More clamp load is not always better", "An aggressive clutch can reduce daily drivability without helping the actual power goal.", "Match clutch behavior to intended torque, tire grip, and street use."),

  warning("warn-engine-swap-scope", "Engine swap", "MISSING_DEPENDENCY", "CRITICAL", "An engine swap is a complete system change", "Mounts, transmission, wiring, fuel, cooling, exhaust, driveline, controls, and legality all require a plan.", "Do not treat the engine purchase as a complete swap package."),
  warning("warn-engine-swap-budget", "Engine swap", "BUDGET_RISK", "CRITICAL", "Fabrication and supporting systems can exceed engine cost", "Unknown interfaces and one-off work create a wide cost range.", "Use a conservative budget and hold contingency for fabrication, wiring, and rework."),
  warning("warn-engine-swap-legal", "Engine swap", "LEGAL_EMISSIONS_NOTE", "WARNING", "Registration and emissions requirements vary", "Engine-year, emissions equipment, inspection, and documentation rules differ by location.", "Research the applicable legal path before committing to parts."),

  warning("warn-trans-swap-scope", "Transmission swap", "MISSING_DEPENDENCY", "CRITICAL", "Transmission swaps change the full driveline interface", "Mounting, driveshaft, shifter, clutch or converter, controls, cooling, and speed signals may all change.", "Plan the complete driveline and controls before buying the transmission."),
  warning("warn-trans-swap-budget", "Transmission swap", "BUDGET_RISK", "WARNING", "Small interface parts can create large costs", "Adapters, machining, driveshaft work, crossmember changes, controls, and labor expand the project.", "Get estimates for fabrication and driveline work before setting the budget."),
];
