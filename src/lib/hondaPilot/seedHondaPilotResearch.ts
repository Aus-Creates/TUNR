import hondaPilotSeedJson from "../../../data/seeds/honda-pilot/tunr_honda_pilot_seed.json";
import { prisma } from "@/lib/db/client";
import { stringifyJson } from "@/lib/db/json";

type SeedConfidence = "low" | "medium" | "high" | "verified";

interface HondaPilotVehicleGenerationSeed {
  id: string;
  make: string;
  model: string;
  generation: string;
  modelYears: number[];
  bodyStyle: string;
  engineSummary: string;
  transmissionSummary: string;
  drivetrainSummary: string;
  sourceUrls: string[];
}

interface HondaPilotFitmentClaimSeed {
  id: string;
  sourceVehicle: string;
  compatibleVehicleOrYearRange: string;
  partCategory: string;
  partName: string;
  oemPartNumber: string | null;
  aftermarketPartNumbers: string[];
  fitmentNotes: string;
  exclusions: string;
  confidence: SeedConfidence;
  evidenceSourceUrl: string;
  evidenceType: string;
}

interface HondaPilotRepairGuideSeed {
  id: string;
  affectedYears: string;
  jobName: string;
  symptoms: string[];
  requiredParts: string[];
  requiredTools: string[];
  torqueSpecs: unknown | null;
  fluidTypeCapacity: string | null;
  estimatedDifficulty: string;
  estimatedLaborTime: string | null;
  sourceUrls: string[];
  notesForTUNR: string;
}

interface HondaPilotKnownIssueSeed {
  id: string;
  modelYearRange: string;
  issue: string;
  affectedSystem: string;
  symptoms: string[];
  severity: string;
  relatedParts: string[];
  sourceUrls: string[];
  tunrWarningText: string;
}

interface HondaPilotSeed {
  vehicleGenerations: HondaPilotVehicleGenerationSeed[];
  fitmentClaims: HondaPilotFitmentClaimSeed[];
  repairGuides: HondaPilotRepairGuideSeed[];
  knownIssues: HondaPilotKnownIssueSeed[];
}

const hondaPilotSeed = hondaPilotSeedJson as HondaPilotSeed;

const hondaTimelineUrl = "https://hondanews.com/en-US/honda-automobiles/releases/release-1503019bd8a757ea08267d79442a6dbd-honda-pilot-timeline-and-milestones";
const hondaOwnerManualUrl = "https://techinfo.honda.com/Rjanisis/pubs/Web/HondaOwnersManuals.htm";
const hondaMaintenanceMinderUrl = "https://techinfo.honda.com/rjanisis/pubs/om/ah/at902525iom/enu/details/131247047-576841.html";

function slug(value: string) {
  return value.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}

function confidenceLevel(value: SeedConfidence) {
  if (value === "verified") return "VERIFIED";
  if (value === "high") return "HIGH";
  if (value === "medium") return "MEDIUM";
  return "LOW";
}

function publisherForUrl(url: string) {
  if (url.includes("hondanews.com")) return "Honda News";
  if (url.includes("hondainfocenter.com")) return "Honda Info Center";
  if (url.includes("techinfo.honda.com")) return "Honda Owner Manuals";
  if (url.includes("nhtsa.gov")) return "NHTSA";
  if (url.includes("hondapartsnow.com")) return "HondaPartsNow public OEM catalog";
  if (url.includes("partsgeek.com")) return "Parts Geek retailer fitment";
  if (url.includes("repairpal.com")) return "RepairPal recall summary";
  if (url.includes("honda-corporate")) return "Honda Corporate";
  if (url.includes("apnews.com")) return "Associated Press";
  return null;
}

const generationDefinitions: HondaPilotVehicleGenerationSeed[] = [
  {
    id: "pilot-gen1-2003-2008",
    make: "Honda",
    model: "Pilot",
    generation: "1",
    modelYears: [2003, 2004, 2005, 2006, 2007, 2008],
    bodyStyle: "5-door midsize 3-row SUV",
    engineSummary: "3.5L SOHC V6; 240 hp for 2003-2004, 255 hp in 2005, 244 hp SAE net for 2006-2008",
    transmissionSummary: "5-speed automatic",
    drivetrainSummary: "4WD/VTM-4 initially; 2WD added for later first-generation years",
    sourceUrls: [hondaTimelineUrl],
  },
  {
    id: "pilot-gen2-2009-2015",
    make: "Honda",
    model: "Pilot",
    generation: "2",
    modelYears: [2009, 2010, 2011, 2012, 2013, 2014, 2015],
    bodyStyle: "5-door midsize 3-row SUV",
    engineSummary: "3.5L SOHC i-VTEC V6; 250 hp",
    transmissionSummary: "5-speed automatic",
    drivetrainSummary: "2WD or 4WD/VTM-4",
    sourceUrls: [hondaTimelineUrl],
  },
  {
    id: "pilot-gen3-2016-2022",
    make: "Honda",
    model: "Pilot",
    generation: "3",
    modelYears: [2016, 2017, 2018, 2019, 2020, 2021, 2022],
    bodyStyle: "5-door midsize 3-row SUV",
    engineSummary: "3.5L direct-injected SOHC i-VTEC V6; 280 hp",
    transmissionSummary: "6AT and 9AT for 2016-2020 depending trim; 9AT standard from 2021",
    drivetrainSummary: "FWD or i-VTM4 AWD",
    sourceUrls: [hondaTimelineUrl],
  },
  {
    id: "pilot-gen4-2023-2026",
    make: "Honda",
    model: "Pilot",
    generation: "4",
    modelYears: [2023, 2024, 2025, 2026],
    bodyStyle: "5-door midsize 3-row SUV",
    engineSummary: "3.5L DOHC direct-injection V6; 285 hp",
    transmissionSummary: "10-speed automatic",
    drivetrainSummary: "FWD or i-VTM4 AWD; TrailSport/Elite/Black Edition AWD-focused depending year",
    sourceUrls: [hondaTimelineUrl],
  },
].map((definition) => {
  const sourceGeneration = hondaPilotSeed.vehicleGenerations.find((seed) => seed.id === definition.id);
  return sourceGeneration ? { ...definition, ...sourceGeneration, sourceUrls: sourceGeneration.sourceUrls } : definition;
});

function generationForYear(year: number) {
  return generationDefinitions.find((generation) => generation.modelYears.includes(year)) ?? null;
}

function yearDetails(year: number) {
  if (year <= 2002) {
    return {
      exists: false,
      trims: null,
      drivetrainOptions: null,
      engineOptions: null,
      transmissionOptions: null,
      noModelReason: "No Honda Pilot model sold. The first real Honda Pilot model year is 2003.",
      notes: "Store this explicit negative coverage row so searches do not silently fail.",
    };
  }
  if (year === 2003) return { exists: true, trims: ["LX", "EX"], drivetrainOptions: ["4WD/VTM-4"], engineOptions: ["3.5L SOHC V6, 240 hp"], transmissionOptions: ["5AT"], noModelReason: null, notes: null };
  if (year === 2004) return { exists: true, trims: ["LX", "EX", "EX-L"], drivetrainOptions: ["4WD/VTM-4"], engineOptions: ["3.5L SOHC V6, 240 hp"], transmissionOptions: ["5AT"], noModelReason: null, notes: null };
  if (year === 2005) return { exists: true, trims: ["LX", "EX", "EX-L"], drivetrainOptions: ["4WD/VTM-4"], engineOptions: ["3.5L SOHC V6, 255 hp"], transmissionOptions: ["5AT"], noModelReason: null, notes: null };
  if (year === 2006 || year === 2007) return { exists: true, trims: ["LX", "EX", "EX-L"], drivetrainOptions: ["2WD", "4WD/VTM-4"], engineOptions: ["3.5L SOHC V6, 244 hp SAE net"], transmissionOptions: ["5AT"], noModelReason: null, notes: null };
  if (year === 2008) return { exists: true, trims: ["VP", "EX", "SE", "EX-L"], drivetrainOptions: ["2WD", "4WD/VTM-4"], engineOptions: ["3.5L SOHC V6, 244 hp"], transmissionOptions: ["5AT"], noModelReason: null, notes: null };
  if (year >= 2009 && year <= 2014) return { exists: true, trims: ["LX", "EX", "EX-L", "Touring"], drivetrainOptions: ["2WD", "4WD/VTM-4"], engineOptions: ["3.5L SOHC i-VTEC V6, 250 hp"], transmissionOptions: ["5AT"], noModelReason: null, notes: null };
  if (year === 2015) return { exists: true, trims: ["LX", "EX", "SE", "EX-L", "Touring"], drivetrainOptions: ["2WD", "4WD/VTM-4"], engineOptions: ["3.5L SOHC i-VTEC V6, 250 hp"], transmissionOptions: ["5AT"], noModelReason: null, notes: null };
  if (year >= 2016 && year <= 2019) return { exists: true, trims: ["LX", "EX", "EX-L", "Touring", "Elite"], drivetrainOptions: ["FWD", "i-VTM4 AWD"], engineOptions: ["3.5L DI SOHC i-VTEC V6, 280 hp"], transmissionOptions: ["6AT lower trims", "9AT upper trims"], noModelReason: null, notes: "6AT vs 9AT is a major fitment boundary." };
  if (year === 2020) return { exists: true, trims: ["LX", "EX", "EX-L", "Touring", "Elite", "Black Edition"], drivetrainOptions: ["FWD", "i-VTM4 AWD"], engineOptions: ["3.5L DI SOHC i-VTEC V6, 280 hp"], transmissionOptions: ["6AT lower trims", "9AT upper trims"], noModelReason: null, notes: "6AT vs 9AT is a major fitment boundary." };
  if (year === 2021) return { exists: true, trims: ["LX", "EX", "EX-L", "SE", "Touring", "Elite", "Black Edition"], drivetrainOptions: ["FWD", "i-VTM4 AWD"], engineOptions: ["3.5L DI SOHC i-VTEC V6, 280 hp"], transmissionOptions: ["9AT"], noModelReason: null, notes: null };
  if (year === 2022) return { exists: true, trims: ["Sport", "EX-L", "SE", "TrailSport", "Touring", "Elite", "Black Edition"], drivetrainOptions: ["FWD", "i-VTM4 AWD"], engineOptions: ["3.5L DI SOHC i-VTEC V6, 280 hp"], transmissionOptions: ["9AT"], noModelReason: null, notes: null };
  if (year === 2023 || year === 2024) return { exists: true, trims: ["LX", "Sport", "EX-L", "TrailSport", "Touring", "Elite"], drivetrainOptions: ["FWD", "i-VTM4 AWD"], engineOptions: ["3.5L DOHC DI V6, 285 hp"], transmissionOptions: ["10AT"], noModelReason: null, notes: "New platform/powertrain boundary from Gen 3." };
  if (year === 2025) return { exists: true, trims: ["Sport", "EX-L", "TrailSport", "Touring", "Elite", "Black Edition"], drivetrainOptions: ["FWD", "i-VTM4 AWD"], engineOptions: ["3.5L DOHC DI V6, 285 hp"], transmissionOptions: ["10AT"], noModelReason: null, notes: null };
  return { exists: true, trims: ["Sport", "EX-L", "Touring", "TrailSport", "Elite", "Black Edition"], drivetrainOptions: ["FWD", "i-VTM4 AWD"], engineOptions: ["3.5L DOHC DI V6, 285 hp"], transmissionOptions: ["10AT"], noModelReason: null, notes: null };
}

const engineReferences = [
  { id: "engine-honda-pilot-j35-gen1", make: "Honda", family: "J-series V6", code: null, displacement: "3.5L", architecture: "SOHC V6", fuelSystem: "Port fuel injection", horsepower: "240-255 hp depending model year/source rating", torque: null, modelYears: [2003, 2004, 2005, 2006, 2007, 2008], notes: "Generation summary only; exact engine code by VIN/trim remains required.", sourceUrls: [hondaTimelineUrl] },
  { id: "engine-honda-pilot-j35-gen2", make: "Honda", family: "J-series V6", code: null, displacement: "3.5L", architecture: "SOHC i-VTEC V6", fuelSystem: "Port fuel injection", horsepower: "250 hp", torque: null, modelYears: [2009, 2010, 2011, 2012, 2013, 2014, 2015], notes: "Use VIN and emissions label for exact engine calibration.", sourceUrls: [hondaTimelineUrl] },
  { id: "engine-honda-pilot-j35-gen3", make: "Honda", family: "J-series V6", code: null, displacement: "3.5L", architecture: "SOHC i-VTEC V6", fuelSystem: "Direct injection", horsepower: "280 hp", torque: null, modelYears: [2016, 2017, 2018, 2019, 2020, 2021, 2022], notes: "6AT/9AT and FWD/AWD differences must remain fitment qualifiers.", sourceUrls: [hondaTimelineUrl] },
  { id: "engine-honda-pilot-j35-gen4", make: "Honda", family: "J-series V6", code: null, displacement: "3.5L", architecture: "DOHC V6", fuelSystem: "Direct injection", horsepower: "285 hp", torque: null, modelYears: [2023, 2024, 2025, 2026], notes: "New platform and powertrain boundary; do not infer Gen 3 compatibility.", sourceUrls: [hondaTimelineUrl] },
];

const transmissionReferences = [
  { id: "trans-honda-pilot-5at", make: "Honda", type: "Automatic", speeds: 5, code: null, modelYears: [2003, 2004, 2005, 2006, 2007, 2008, 2009, 2010, 2011, 2012, 2013, 2014, 2015], notes: "Generation and drivetrain qualifiers still matter.", sourceUrls: [hondaTimelineUrl] },
  { id: "trans-honda-pilot-6at", make: "Honda", type: "Automatic", speeds: 6, code: null, modelYears: [2016, 2017, 2018, 2019, 2020], notes: "Lower-trim Gen 3 transmission; do not merge with 9AT fitment.", sourceUrls: [hondaTimelineUrl] },
  { id: "trans-honda-pilot-9at", make: "Honda", type: "Automatic", speeds: 9, code: null, modelYears: [2016, 2017, 2018, 2019, 2020, 2021, 2022], notes: "Upper-trim 2016-2020 and standard 2021-2022 per research pack.", sourceUrls: [hondaTimelineUrl] },
  { id: "trans-honda-pilot-10at", make: "Honda", type: "Automatic", speeds: 10, code: null, modelYears: [2023, 2024, 2025, 2026], notes: "Gen 4 boundary; exact calibration by VIN/trim required.", sourceUrls: [hondaTimelineUrl] },
];

const maintenanceItems = [
  { id: "mi-pilot-maintenance-minder-3", affectedYears: "2003-2026", code: "3", title: "Automatic transmission fluid / driveline fluid context", intervalLogic: "Follow Honda Maintenance Minder and severe-use guidance by year/transmission.", affectedVehicleQuery: "Honda Pilot with automatic transmission; AWD fluid applicability depends on drivetrain.", sourceUrl: hondaMaintenanceMinderUrl, notes: "Do not guess ATF type or procedure; 5AT, 6AT, 9AT, and 10AT guidance differs." },
  { id: "mi-pilot-maintenance-minder-4", affectedYears: "2003-2026", code: "4", title: "Timing belt / spark plug service context", intervalLogic: "Follow Honda Maintenance Minder item 4 and age/mileage guidance.", affectedVehicleQuery: "Honda Pilot V6", sourceUrl: hondaMaintenanceMinderUrl, notes: "Exact steps and torque specs require licensed service data." },
  { id: "mi-pilot-maintenance-minder-5", affectedYears: "2003-2026", code: "5", title: "Engine coolant service context", intervalLogic: "Follow Honda Maintenance Minder item 5.", affectedVehicleQuery: "Honda Pilot", sourceUrl: hondaMaintenanceMinderUrl, notes: "Overheating is diagnose-first, not mod-ready." },
  { id: "mi-pilot-maintenance-minder-6", affectedYears: "2003-2026 AWD", code: "6", title: "Rear differential fluid context", intervalLogic: "Follow AWD-specific Maintenance Minder and severe-use guidance.", affectedVehicleQuery: "Honda Pilot AWD only", sourceUrl: hondaMaintenanceMinderUrl, notes: "Do not show as applicable to FWD until drivetrain is known." },
  { id: "mi-pilot-brake-inspection", affectedYears: "2003-2026", code: null, title: "Brake inspection before upgrades", intervalLogic: "Inspect brakes before performance or wheel/tire changes.", affectedVehicleQuery: "Honda Pilot", sourceUrl: hondaOwnerManualUrl, notes: "Brake warnings are safety-critical planning prompts, not inspection certification." },
];

async function upsertEvidenceSourceReference(id: string, url: string, evidenceType: string, notes: string) {
  await prisma.$executeRaw`
    INSERT INTO "EvidenceSourceReference" ("id", "url", "evidenceType", "publisher", "retrievedAt", "licensePosture", "notes", "updatedAt")
    VALUES (${id}, ${url}, ${evidenceType}, ${publisherForUrl(url)}, NULL, ${"PUBLIC_LINK_REFERENCE"}, ${notes}, CURRENT_TIMESTAMP)
    ON CONFLICT("id") DO UPDATE SET
      "url" = excluded."url",
      "evidenceType" = excluded."evidenceType",
      "publisher" = excluded."publisher",
      "licensePosture" = excluded."licensePosture",
      "notes" = excluded."notes",
      "updatedAt" = CURRENT_TIMESTAMP
  `;
}

async function seedGenerations() {
  for (const generation of generationDefinitions) {
    await prisma.$executeRaw`
      INSERT INTO "VehicleGenerationReference" ("id", "make", "model", "generation", "startYear", "endYear", "bodyStyle", "engineSummary", "transmissionSummary", "drivetrainSummary", "notes", "sourceUrlsJson", "updatedAt")
      VALUES (${generation.id}, ${generation.make}, ${generation.model}, ${generation.generation}, ${Math.min(...generation.modelYears)}, ${Math.max(...generation.modelYears)}, ${generation.bodyStyle}, ${generation.engineSummary}, ${generation.transmissionSummary}, ${generation.drivetrainSummary}, ${"Generation boundaries from Honda/public research pack. Do not infer part compatibility across boundaries."}, ${stringifyJson(generation.sourceUrls)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "make" = excluded."make",
        "model" = excluded."model",
        "generation" = excluded."generation",
        "startYear" = excluded."startYear",
        "endYear" = excluded."endYear",
        "bodyStyle" = excluded."bodyStyle",
        "engineSummary" = excluded."engineSummary",
        "transmissionSummary" = excluded."transmissionSummary",
        "drivetrainSummary" = excluded."drivetrainSummary",
        "notes" = excluded."notes",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
    await upsertEvidenceSourceReference(`ev-${generation.id}-timeline`, generation.sourceUrls[0] ?? hondaTimelineUrl, "Honda model/generation source", `Supports Honda Pilot Gen ${generation.generation} year and powertrain summary only.`);
  }
}

async function seedVehicleYears() {
  for (let year = 2000; year <= 2026; year += 1) {
    const generation = generationForYear(year);
    const details = yearDetails(year);
    const sourceUrls = generation?.sourceUrls ?? [hondaTimelineUrl];
    await prisma.$executeRaw`
      INSERT INTO "VehicleYearReference" ("id", "make", "model", "modelYear", "exists", "generationId", "bodyStyle", "trimsJson", "drivetrainOptionsJson", "engineOptionsJson", "transmissionOptionsJson", "noModelReason", "notes", "sourceUrlsJson", "updatedAt")
      VALUES (${`pilot-year-${year}`}, ${"Honda"}, ${"Pilot"}, ${year}, ${details.exists}, ${generation?.id ?? null}, ${generation?.bodyStyle ?? null}, ${details.trims ? stringifyJson(details.trims) : null}, ${details.drivetrainOptions ? stringifyJson(details.drivetrainOptions) : null}, ${details.engineOptions ? stringifyJson(details.engineOptions) : null}, ${details.transmissionOptions ? stringifyJson(details.transmissionOptions) : null}, ${details.noModelReason}, ${details.notes}, ${stringifyJson(sourceUrls)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "exists" = excluded."exists",
        "generationId" = excluded."generationId",
        "bodyStyle" = excluded."bodyStyle",
        "trimsJson" = excluded."trimsJson",
        "drivetrainOptionsJson" = excluded."drivetrainOptionsJson",
        "engineOptionsJson" = excluded."engineOptionsJson",
        "transmissionOptionsJson" = excluded."transmissionOptionsJson",
        "noModelReason" = excluded."noModelReason",
        "notes" = excluded."notes",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
  }
}

async function seedPowertrains() {
  for (const engine of engineReferences) {
    await prisma.$executeRaw`
      INSERT INTO "EngineReference" ("id", "make", "family", "code", "displacement", "architecture", "fuelSystem", "horsepower", "torque", "modelYearsJson", "notes", "sourceUrlsJson", "updatedAt")
      VALUES (${engine.id}, ${engine.make}, ${engine.family}, ${engine.code}, ${engine.displacement}, ${engine.architecture}, ${engine.fuelSystem}, ${engine.horsepower}, ${engine.torque}, ${stringifyJson(engine.modelYears)}, ${engine.notes}, ${stringifyJson(engine.sourceUrls)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "family" = excluded."family",
        "code" = excluded."code",
        "displacement" = excluded."displacement",
        "architecture" = excluded."architecture",
        "fuelSystem" = excluded."fuelSystem",
        "horsepower" = excluded."horsepower",
        "torque" = excluded."torque",
        "modelYearsJson" = excluded."modelYearsJson",
        "notes" = excluded."notes",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
  }
  for (const transmission of transmissionReferences) {
    await prisma.$executeRaw`
      INSERT INTO "TransmissionReference" ("id", "make", "type", "speeds", "code", "modelYearsJson", "notes", "sourceUrlsJson", "updatedAt")
      VALUES (${transmission.id}, ${transmission.make}, ${transmission.type}, ${transmission.speeds}, ${transmission.code}, ${stringifyJson(transmission.modelYears)}, ${transmission.notes}, ${stringifyJson(transmission.sourceUrls)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "type" = excluded."type",
        "speeds" = excluded."speeds",
        "code" = excluded."code",
        "modelYearsJson" = excluded."modelYearsJson",
        "notes" = excluded."notes",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
  }
}

async function seedFitmentClaims() {
  for (const claim of hondaPilotSeed.fitmentClaims) {
    const partId = `pilot-part-${slug(claim.oemPartNumber || claim.partName)}`;
    await prisma.$executeRaw`
      INSERT INTO "PartReference" ("id", "category", "name", "oemPartNumber", "aftermarketPartNumbersJson", "position", "notes", "sourceUrlsJson", "updatedAt")
      VALUES (${partId}, ${claim.partCategory}, ${claim.partName}, ${claim.oemPartNumber}, ${stringifyJson(claim.aftermarketPartNumbers)}, ${null}, ${claim.fitmentNotes}, ${stringifyJson([claim.evidenceSourceUrl])}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "category" = excluded."category",
        "name" = excluded."name",
        "oemPartNumber" = excluded."oemPartNumber",
        "aftermarketPartNumbersJson" = excluded."aftermarketPartNumbersJson",
        "notes" = excluded."notes",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
    await upsertEvidenceSourceReference(`ev-${claim.id}`, claim.evidenceSourceUrl, claim.evidenceType, `Evidence for ${claim.partName}. Confidence: ${claim.confidence}. Exclusions: ${claim.exclusions}`);
    await prisma.$executeRaw`
      INSERT INTO "FitmentClaimReference" ("id", "sourceVehicle", "compatibleVehicleOrYearRange", "partId", "partCategory", "partName", "oemPartNumber", "aftermarketPartNumbersJson", "fitmentNotes", "exclusions", "confidenceLevel", "evidenceSourceUrl", "evidenceType", "requiresVinCheck", "requiresTrimCheck", "requiresDrivetrainCheck", "requiresTransmissionCheck", "updatedAt")
      VALUES (${claim.id}, ${claim.sourceVehicle}, ${claim.compatibleVehicleOrYearRange}, ${partId}, ${claim.partCategory}, ${claim.partName}, ${claim.oemPartNumber}, ${stringifyJson(claim.aftermarketPartNumbers)}, ${claim.fitmentNotes}, ${claim.exclusions}, ${confidenceLevel(claim.confidence)}, ${claim.evidenceSourceUrl}, ${claim.evidenceType}, ${true}, ${true}, ${/awd|fwd|4wd|2wd|drive/i.test(`${claim.fitmentNotes} ${claim.exclusions}`)}, ${/6at|9at|10at|5at|transmission/i.test(`${claim.fitmentNotes} ${claim.exclusions}`)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "sourceVehicle" = excluded."sourceVehicle",
        "compatibleVehicleOrYearRange" = excluded."compatibleVehicleOrYearRange",
        "partId" = excluded."partId",
        "partCategory" = excluded."partCategory",
        "partName" = excluded."partName",
        "oemPartNumber" = excluded."oemPartNumber",
        "aftermarketPartNumbersJson" = excluded."aftermarketPartNumbersJson",
        "fitmentNotes" = excluded."fitmentNotes",
        "exclusions" = excluded."exclusions",
        "confidenceLevel" = excluded."confidenceLevel",
        "evidenceSourceUrl" = excluded."evidenceSourceUrl",
        "evidenceType" = excluded."evidenceType",
        "requiresVinCheck" = excluded."requiresVinCheck",
        "requiresTrimCheck" = excluded."requiresTrimCheck",
        "requiresDrivetrainCheck" = excluded."requiresDrivetrainCheck",
        "requiresTransmissionCheck" = excluded."requiresTransmissionCheck",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
  }
}

async function seedRepairSupport() {
  for (const guide of hondaPilotSeed.repairGuides) {
    await prisma.$executeRaw`
      INSERT INTO "RepairGuideReference" ("id", "affectedYears", "jobName", "summary", "symptomsJson", "requiredPartsJson", "requiredToolsJson", "torqueSpecsJson", "fluidTypeCapacity", "estimatedDifficulty", "estimatedLaborTime", "notesForTunr", "sourceUrlsJson", "updatedAt")
      VALUES (${guide.id}, ${guide.affectedYears}, ${guide.jobName}, ${`Summary-only support for ${guide.jobName}. Exact repair steps, torque specs, and service modes require public manufacturer or licensed service data.`}, ${stringifyJson(guide.symptoms)}, ${stringifyJson(guide.requiredParts)}, ${stringifyJson(guide.requiredTools)}, ${guide.torqueSpecs === null ? null : stringifyJson(guide.torqueSpecs)}, ${guide.fluidTypeCapacity}, ${guide.estimatedDifficulty}, ${guide.estimatedLaborTime}, ${guide.notesForTUNR}, ${stringifyJson(guide.sourceUrls)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "affectedYears" = excluded."affectedYears",
        "jobName" = excluded."jobName",
        "summary" = excluded."summary",
        "symptomsJson" = excluded."symptomsJson",
        "requiredPartsJson" = excluded."requiredPartsJson",
        "requiredToolsJson" = excluded."requiredToolsJson",
        "torqueSpecsJson" = excluded."torqueSpecsJson",
        "fluidTypeCapacity" = excluded."fluidTypeCapacity",
        "estimatedDifficulty" = excluded."estimatedDifficulty",
        "estimatedLaborTime" = excluded."estimatedLaborTime",
        "notesForTunr" = excluded."notesForTunr",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
    for (const [index, url] of guide.sourceUrls.entries()) {
      await upsertEvidenceSourceReference(`ev-${guide.id}-${index}`, url, "Repair support source", `Public summary source for ${guide.jobName}; not a copied service procedure.`);
    }
    const stepSummaries = [
      "Confirm the exact model year, drivetrain, transmission, trim, and symptoms before planning the repair.",
      "Use licensed Honda service data or legally available manufacturer instructions for exact steps, torque values, safety precautions, and service modes.",
      "Document parts, fluids, warnings, and post-service checks in the build record before using the vehicle hard.",
    ];
    for (const [index, summary] of stepSummaries.entries()) {
      await prisma.$executeRaw`
        INSERT INTO "RepairStepSummaryReference" ("id", "repairGuideId", "sequence", "summaryOnly", "sourceUrl", "updatedAt")
        VALUES (${`${guide.id}-summary-${index + 1}`}, ${guide.id}, ${index + 1}, ${summary}, ${guide.sourceUrls[0] ?? null}, CURRENT_TIMESTAMP)
        ON CONFLICT("id") DO UPDATE SET
          "summaryOnly" = excluded."summaryOnly",
          "sourceUrl" = excluded."sourceUrl",
          "updatedAt" = CURRENT_TIMESTAMP
      `;
    }
    await prisma.$executeRaw`
      INSERT INTO "TorqueSpecReference" ("id", "repairGuideId", "component", "specValue", "unit", "condition", "sourceUrl", "licenseStatus", "notes", "updatedAt")
      VALUES (${`${guide.id}-torque-unavailable`}, ${guide.id}, ${guide.jobName}, ${null}, ${null}, ${"Exact torque spec intentionally not seeded"}, ${guide.sourceUrls[0] ?? null}, ${"LICENSED_OR_PUBLIC_SOURCE_REQUIRED"}, ${"Torque specs are nullable until legally/publicly sourced or licensed service data is connected."}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "component" = excluded."component",
        "specValue" = NULL,
        "unit" = NULL,
        "condition" = excluded."condition",
        "sourceUrl" = excluded."sourceUrl",
        "licenseStatus" = excluded."licenseStatus",
        "notes" = excluded."notes",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
  }

  for (const item of maintenanceItems) {
    await prisma.$executeRaw`
      INSERT INTO "MaintenanceItemReference" ("id", "affectedYears", "code", "title", "intervalLogic", "affectedVehicleQuery", "sourceUrl", "notes", "updatedAt")
      VALUES (${item.id}, ${item.affectedYears}, ${item.code}, ${item.title}, ${item.intervalLogic}, ${item.affectedVehicleQuery}, ${item.sourceUrl}, ${item.notes}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "affectedYears" = excluded."affectedYears",
        "code" = excluded."code",
        "title" = excluded."title",
        "intervalLogic" = excluded."intervalLogic",
        "affectedVehicleQuery" = excluded."affectedVehicleQuery",
        "sourceUrl" = excluded."sourceUrl",
        "notes" = excluded."notes",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
  }
}

function vinSafeWarning(issue: HondaPilotKnownIssueSeed) {
  const base = issue.tunrWarningText.replace(/your vehicle is recalled/gi, "the vehicle may be in an affected recall population");
  if (/recall|do-not-drive|do not drive/i.test(`${issue.issue} ${base}`) && !/check vin/i.test(base)) {
    return `Check VIN recall status. ${base}`;
  }
  return base;
}

async function seedKnownIssuesAndWarnings() {
  for (const issue of hondaPilotSeed.knownIssues) {
    const warningText = vinSafeWarning(issue);
    await prisma.$executeRaw`
      INSERT INTO "KnownIssueReference" ("id", "modelYearRange", "issue", "affectedSystem", "symptomsJson", "severity", "relatedPartsJson", "sourceUrlsJson", "warningText", "requiresVinCheck", "updatedAt")
      VALUES (${issue.id}, ${issue.modelYearRange}, ${issue.issue}, ${issue.affectedSystem}, ${stringifyJson(issue.symptoms)}, ${issue.severity}, ${stringifyJson(issue.relatedParts)}, ${stringifyJson(issue.sourceUrls)}, ${warningText}, ${/recall|VIN/i.test(`${issue.issue} ${warningText}`)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "modelYearRange" = excluded."modelYearRange",
        "issue" = excluded."issue",
        "affectedSystem" = excluded."affectedSystem",
        "symptomsJson" = excluded."symptomsJson",
        "severity" = excluded."severity",
        "relatedPartsJson" = excluded."relatedPartsJson",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "warningText" = excluded."warningText",
        "requiresVinCheck" = excluded."requiresVinCheck",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
    for (const [index, url] of issue.sourceUrls.entries()) {
      await upsertEvidenceSourceReference(`ev-${issue.id}-${index}`, url, "Known issue / recall awareness source", `Source-backed warning for ${issue.modelYearRange} Honda Pilot: ${issue.issue}.`);
    }
    await prisma.$executeRaw`
      INSERT INTO "CompatibilityWarningReference" ("id", "vehicleQuery", "warningText", "triggerCondition", "severity", "sourceUrlsJson", "requiresVinCheck", "updatedAt")
      VALUES (${`cw-${issue.id}`}, ${`${issue.modelYearRange} Honda Pilot`}, ${warningText}, ${`Show when a user selects or researches ${issue.modelYearRange} Honda Pilot and the affected system is relevant.`}, ${issue.severity}, ${stringifyJson(issue.sourceUrls)}, ${/recall|VIN/i.test(`${issue.issue} ${warningText}`)}, CURRENT_TIMESTAMP)
      ON CONFLICT("id") DO UPDATE SET
        "vehicleQuery" = excluded."vehicleQuery",
        "warningText" = excluded."warningText",
        "triggerCondition" = excluded."triggerCondition",
        "severity" = excluded."severity",
        "sourceUrlsJson" = excluded."sourceUrlsJson",
        "requiresVinCheck" = excluded."requiresVinCheck",
        "updatedAt" = CURRENT_TIMESTAMP
    `;
  }
}

export async function seedHondaPilotResearch() {
  await seedGenerations();
  await seedVehicleYears();
  await seedPowertrains();
  await seedFitmentClaims();
  await seedRepairSupport();
  await seedKnownIssuesAndWarnings();

  const [vehicleYears, generations, fitmentClaims, repairGuides, knownIssues] = await Promise.all([
    prisma.$queryRaw<[{ count: bigint }]>`SELECT COUNT(*) AS count FROM "VehicleYearReference" WHERE "make" = 'Honda' AND "model" = 'Pilot'`,
    prisma.$queryRaw<[{ count: bigint }]>`SELECT COUNT(*) AS count FROM "VehicleGenerationReference" WHERE "make" = 'Honda' AND "model" = 'Pilot'`,
    prisma.$queryRaw<[{ count: bigint }]>`SELECT COUNT(*) AS count FROM "FitmentClaimReference"`,
    prisma.$queryRaw<[{ count: bigint }]>`SELECT COUNT(*) AS count FROM "RepairGuideReference"`,
    prisma.$queryRaw<[{ count: bigint }]>`SELECT COUNT(*) AS count FROM "KnownIssueReference"`,
  ]);

  return {
    vehicleYears: Number(vehicleYears[0]?.count ?? 0),
    generations: Number(generations[0]?.count ?? 0),
    fitmentClaims: Number(fitmentClaims[0]?.count ?? 0),
    repairGuides: Number(repairGuides[0]?.count ?? 0),
    knownIssues: Number(knownIssues[0]?.count ?? 0),
  };
}
