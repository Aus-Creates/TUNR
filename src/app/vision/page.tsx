import { BadgeDollarSign, DatabaseZap, Eye, Scale, ShieldCheck, Wrench } from "lucide-react";
import { FeatureCard } from "@/components/FeatureCard";
import { SectionHeader } from "@/components/SectionHeader";

export default function VisionPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Product philosophy"
        title="Build smarter before you buy"
        description="TUNR is an automotive systems and tuning platform: evidence-first compatibility, conservative confidence, 3D planning, and transparent source history for repairs and custom mods."
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        <FeatureCard title="Not just a parts catalog" description="The system reasons about complete builds, dependencies, missing items, conflicts, manuals, and risk." icon={Wrench} />
        <FeatureCard title="Compatibility needs evidence" description="Every claim should show source, confidence, date, and evidence count instead of a fake yes/no." icon={ShieldCheck} />
        <FeatureCard title="3D needs data" description="Visual models are useful only when backed by dimensions, mount points, envelopes, and verified measurements." icon={Eye} />
        <FeatureCard title="Multiple verification paths" description="Manufacturer, shop, community, licensed, marketplace, and public sources are separated by trust level." icon={DatabaseZap} />
        <FeatureCard title="Confidence over certainty" description="The app should surface unknowns and conflicts early, especially for safety-critical systems." icon={Scale} />
        <FeatureCard title="Trust-protected monetization" description="Affiliate and marketplace revenue must never recommend worse or incompatible parts for higher commission." icon={BadgeDollarSign} />
      </div>
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-6">
        <h2 className="text-2xl font-semibold text-[#F4F7FA]">Long-term Architecture</h2>
        <div className="mt-5 grid gap-4 md:grid-cols-2">
          {[
            ["Affiliate parts sales", "Vendor links, price comparison, and buy buttons remain subordinate to fitment confidence."],
            ["Premium builder subscription", "Saved builds, advanced 3D comparison, exportable reports, version history, and calculators."],
            ["Shop Pro accounts", "Quote builder, customer portal, lead intake, public shop profiles, and verified recipes."],
            ["Manufacturer portal", "Fitment data, product specs, GLB/GLTF assets, install PDFs, requirements, conflicts, and analytics."],
            ["Marketplace commission", "Complete build kits, shop services, digital plans, verified recipes, and premium reports."],
            ["Licensed manuals and APIs", "Repair procedures, wiring diagrams, torque specs, 3D envelopes, and compatibility APIs."],
          ].map(([title, body]) => (
            <div key={title} className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
              <h3 className="font-semibold text-[#F4F7FA]">{title}</h3>
              <p className="mt-2 text-sm leading-6 text-[#9BA8B5]">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </div>
  );
}
