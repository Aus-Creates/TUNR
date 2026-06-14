import { ClipboardList, FileText, Link2, MessageSquare, ReceiptText, ShieldCheck, UserRound, Wrench } from "lucide-react";
import { FeatureCard } from "@/components/FeatureCard";
import { PremiumButton } from "@/components/PremiumButton";
import { SectionHeader } from "@/components/SectionHeader";
import { SourceBadge } from "@/components/SourceBadge";

const proFeatures = [
  { title: "Quote Builder", description: "Convert selected parts, labor assumptions, missing items, and risks into a shop-ready quote.", icon: ReceiptText },
  { title: "Customer Intake", description: "Capture vehicle, goals, budget, photos, measurements, and evidence before the first call.", icon: UserRound },
  { title: "Verified Recipes", description: "Publish repeatable recipes with evidence, disclaimers, and shop-specific notes.", icon: ShieldCheck },
  { title: "Lead Requests", description: "Route build-plan leads to shops by platform, region, skill, and verified recipe history.", icon: MessageSquare },
  { title: "Risk Reports", description: "Generate customer-friendly missing-parts, unknowns, conflicts, and safety-critical summaries.", icon: FileText },
  { title: "Customer Share Link", description: "Share locked build versions, estimate ranges, and approval checkpoints.", icon: Link2 },
];

export default function ShopsPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Professional workflow"
        title="Shop Pro Portal"
        description="A prototype shop console for quotes, customer build intake, verified templates, lead requests, and risk report generation."
        action={<SourceBadge source="SHOP_VERIFIED" />}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {proFeatures.map((item) => (
          <FeatureCard key={item.title} {...item} />
        ))}
      </div>
      <section className="rounded-lg border border-[#263241] bg-[#111821] p-5">
        <div className="flex flex-col gap-4 md:flex-row md:items-center md:justify-between">
          <div>
            <h2 className="text-lg font-semibold text-[#F4F7FA]">Active Quote Draft</h2>
            <p className="mt-2 text-sm text-[#9BA8B5]">1967 C10 LS swap customer intake with missing support items and risk review.</p>
          </div>
          <PremiumButton>
            <ClipboardList className="h-4 w-4" aria-hidden="true" />
            Generate Quote
          </PremiumButton>
        </div>
        <div className="mt-5 grid gap-3 md:grid-cols-4">
          {[
            ["Parts", "$10,158"],
            ["Labor range", "42-68 hr"],
            ["Open risks", "7"],
            ["Confidence", "84%"],
          ].map(([label, value]) => (
            <div key={label} className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
              <p className="text-xs text-[#66717F]">{label}</p>
              <p className="mt-2 text-2xl font-semibold text-[#F4F7FA]">{value}</p>
            </div>
          ))}
        </div>
        <div className="mt-5 rounded-md border border-[#263241] bg-[#0B0F14] p-4">
          <h3 className="flex items-center gap-2 text-sm font-semibold text-[#F4F7FA]">
            <Wrench className="h-4 w-4 text-[#35D3FF]" aria-hidden="true" />
            Template Tasks
          </h3>
          <div className="mt-3 grid gap-2 md:grid-cols-2">
            {["Verify drivetrain placement", "Measure driveshaft", "Review fuel system routing", "Check cooling and fan depth", "Validate ECU/harness generation", "Confirm emissions/legal requirements"].map((item) => (
              <div key={item} className="rounded-md border border-[#263241] bg-[#111821] px-3 py-2 text-sm text-[#c7d0dc]">
                {item}
              </div>
            ))}
          </div>
        </div>
      </section>
    </div>
  );
}
