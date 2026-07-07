import { ArrowRight, Box, FileWarning, Gauge, Layers3, ShieldCheck, Wrench } from "lucide-react";
import { BrandLogo } from "@/components/BrandLogo";
import { ConfidenceScore } from "@/components/ConfidenceScore";
import { FeatureCard } from "@/components/FeatureCard";
import { PremiumButton } from "@/components/PremiumButton";
import { StatusBadge } from "@/components/StatusBadge";

const features = [
  { title: "Compatibility Confidence", description: "Conservative scoring shows verified, risky, conflicting, and unknown areas.", icon: Gauge },
  { title: "Required Parts Detector", description: "Major parts trigger mounts, wiring, fuel, cooling, brake, and measurement dependencies.", icon: Wrench },
  { title: "3D Fitment Viewer", description: "Layered chassis, drivetrain, clearance zones, callouts, and collision overlays.", icon: Layers3 },
  { title: "Manuals & Install Guides", description: "License-aware guide metadata connects install evidence to build steps.", icon: FileWarning },
  { title: "Shop-Verified Recipes", description: "Recipes carry evidence, cost, difficulty, and known issue history.", icon: ShieldCheck },
  { title: "Manufacturer Portal", description: "Upload specs, manuals, GLB files, ACES/PIES records, requirements, and conflicts.", icon: Box },
];

export function HeroSection() {
  return (
    <section className="grid gap-8 lg:grid-cols-[1.02fr_0.98fr] lg:items-center">
      <div className="min-h-[560px] py-12 md:py-20">
        <BrandLogo variant="dark-background" size="lg" className="mb-8" />
        <p className="text-xs font-semibold uppercase tracking-[0.22em] text-[#51B655]">Automotive Systems & Tuning</p>
        <h1 className="mt-5 max-w-3xl text-5xl font-semibold leading-[1.02] tracking-normal text-[#F4F7FA] md:text-7xl">
          Smart, trusted repairs and custom mods for everyone.
        </h1>
        <p className="mt-6 max-w-2xl text-lg leading-8 text-[#9BA8B5]">
          Plan repairs, builds, fitment guidance, compatibility risks, and trusted vehicle data before spending money or turning wrenches.
        </p>
        <div className="mt-8 flex flex-col gap-3 sm:flex-row">
          <PremiumButton href="/builder">
            Start a Build
            <ArrowRight className="h-4 w-4" aria-hidden="true" />
          </PremiumButton>
          <PremiumButton href="/parts" variant="secondary">
            Check a Part
          </PremiumButton>
        </div>
      </div>

      <div className="rounded-lg border border-[#263241] bg-[#111821] p-3 shadow-[0_24px_80px_rgba(0,0,0,0.42)]">
        <div className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
          <div className="flex items-center justify-between gap-3 border-b border-[#263241] pb-4">
            <div>
              <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#66717F]">Live build preview</p>
              <h2 className="mt-1 text-lg font-semibold text-[#F4F7FA]">1967 Chevrolet C10 LS Swap</h2>
            </div>
            <StatusBadge status="NEEDS_SUPPORTING_PARTS">Needs supporting parts</StatusBadge>
          </div>
          <div className="mt-4 grid gap-4 xl:grid-cols-[1fr_220px]">
            <div className="relative min-h-[330px] overflow-hidden rounded-lg border border-[#263241] bg-[#0f1620]">
              <div className="absolute inset-0 bg-[linear-gradient(rgba(81,182,85,0.08)_1px,transparent_1px),linear-gradient(90deg,rgba(36,107,129,0.08)_1px,transparent_1px)] bg-[size:28px_28px]" />
              <div className="absolute left-[15%] top-[50%] h-16 w-[72%] -translate-y-1/2 rounded-full border border-[#246B81]/55 bg-[#16202B]/80" />
              <div className="absolute left-[37%] top-[41%] h-20 w-28 rounded-md border border-[#51B655]/50 bg-[#174230]/80" />
              <div className="absolute left-[54%] top-[47%] h-12 w-32 rounded-md border border-[#F4B740]/55 bg-[#3a2b13]/80" />
              <div className="absolute left-[66%] top-[35%] rounded-md border border-[#F4B740]/50 bg-[#201810] px-3 py-2 text-xs text-[#ffd77a]">Crossmember check</div>
              <div className="absolute left-[30%] top-[27%] rounded-md border border-[#246B81]/60 bg-[#10233a] px-3 py-2 text-xs text-[#9edbea]">LS mount points</div>
            </div>
            <ConfidenceScore score={78} compact explanation={["4 missing supporting items.", "Public data is identity/spec context only."]} />
          </div>
        </div>
      </div>

      <div className="grid gap-4 md:grid-cols-2 lg:col-span-2 xl:grid-cols-3">
        {features.map((feature) => (
          <FeatureCard key={feature.title} {...feature} />
        ))}
      </div>
    </section>
  );
}
