import { ArrowRight, BarChart3, CarFront, Database, FileText, ShieldCheck } from "lucide-react";
import { FeatureCard } from "@/components/FeatureCard";
import { HeroSection } from "@/components/HeroSection";
import { PremiumButton } from "@/components/PremiumButton";

export default function Home() {
  return (
    <div className="space-y-16">
      <HeroSection />
      <section className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <FeatureCard title="Build Sheet Exports" description="Structured reports capture cost, missing parts, risks, manuals, and source history." icon={FileText} />
        <FeatureCard title="Verified Recipes" description="Shops and manufacturers can publish build recipes with evidence and known issues." icon={ShieldCheck} />
        <FeatureCard title="Dataset Registry" description="Public, licensed, marketplace, manufacturer, and community sources are labeled clearly." icon={Database} />
        <FeatureCard title="Shop Pro Ready" description="Quote builder, customer intake, templates, risk reports, and lead flow are modeled." icon={BarChart3} />
      </section>
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-6 md:p-8">
        <div className="grid gap-6 lg:grid-cols-[1fr_360px] lg:items-center">
          <div>
            <p className="text-xs font-semibold uppercase tracking-[0.18em] text-[#35D3FF]">Not a parts catalog</p>
            <h2 className="mt-3 text-3xl font-semibold tracking-normal text-[#F4F7FA]">A planning system for the messy middle between idea and purchase.</h2>
            <p className="mt-4 text-sm leading-7 text-[#9BA8B5]">
              Compatibility needs evidence, supporting parts, measurements, manuals, and honest unknowns. The prototype shows how consumers, shops, manufacturers, and community evidence can all contribute without pretending uncertainty is certainty.
            </p>
          </div>
          <div className="rounded-lg border border-[#263241] bg-[#0B0F14] p-5">
            <CarFront className="h-8 w-8 text-[#35D3FF]" aria-hidden="true" />
            <p className="mt-4 text-lg font-semibold text-[#F4F7FA]">Primary demo</p>
            <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">1967 Chevrolet C10, LS 5.3L V8, 4L80E transmission, missing support parts, 3D clearance overlays, and a conservative 72-85% confidence range.</p>
            <PremiumButton href="/builder" className="mt-5">
              Open Builder
              <ArrowRight className="h-4 w-4" aria-hidden="true" />
            </PremiumButton>
          </div>
        </div>
      </section>
    </div>
  );
}
