import { BarChart3, Box, FileUp, GitBranch, HardDriveUpload, ListChecks, Ruler, UploadCloud } from "lucide-react";
import { FeatureCard } from "@/components/FeatureCard";
import { PremiumButton } from "@/components/PremiumButton";
import { SectionHeader } from "@/components/SectionHeader";
import { SafetyDisclaimer } from "@/components/SafetyDisclaimer";
import { SourceBadge } from "@/components/SourceBadge";
import { UploadValidationPanel } from "@/components/uploads/UploadValidationPanel";

const workflow = [
  { title: "Upload fitment data", description: "ACES-ready import structure for licensed or vendor-provided fitment files.", icon: GitBranch },
  { title: "Upload product specs", description: "PIES-ready product mapping for attributes, kits, warranties, assets, and manuals.", icon: FileUp },
  { title: "Upload GLB/GLTF models", description: "Attach web-ready 3D assets plus CAD metadata, bounding boxes, and allowed usage.", icon: Box },
  { title: "Define requirements", description: "Create supporting-part rules, known conflicts, qualifiers, and vehicle exceptions.", icon: ListChecks },
  { title: "Measurement envelopes", description: "Define mount points, clearance zones, collision zones, and measurement confidence.", icon: Ruler },
  { title: "Analytics", description: "View build interest, missing-data requests, recipe performance, and demand by platform.", icon: BarChart3 },
];

export default function ManufacturerPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Vendor data portal"
        title="Manufacturer Portal"
        description="A monetization-ready upload and validation workflow for brands to publish trustworthy product, fitment, manual, and 3D metadata."
        action={<SourceBadge source="MANUFACTURER_VERIFIED" />}
      />
      <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {workflow.map((item) => (
          <FeatureCard key={item.title} {...item} />
        ))}
      </div>
      <UploadValidationPanel />
      <section className="grid gap-6 lg:grid-cols-[1fr_360px]">
        <div className="rounded-lg border border-[#263241] bg-[#111821] p-5">
          <h2 className="text-lg font-semibold text-[#F4F7FA]">Import Queue</h2>
          <div className="mt-5 grid gap-3">
            {[
              ["ACES XML", "Validate applications, map vehicles, flag unmapped records"],
              ["PIES XML", "Preview products, map to internal parts, attach digital assets"],
              ["Install PDFs", "Capture license status, allowed usage, version, related parts"],
              ["3D models", "Upload GLB/GLTF, bounding boxes, mount points, clearance zones"],
            ].map(([title, detail]) => (
              <div key={title} className="rounded-md border border-[#263241] bg-[#0B0F14] p-4">
                <div className="flex items-start justify-between gap-3">
                  <div>
                    <p className="font-semibold text-[#F4F7FA]">{title}</p>
                    <p className="mt-1 text-sm text-[#9BA8B5]">{detail}</p>
                  </div>
                  <PremiumButton variant="secondary" className="min-h-9 px-3">
                    <UploadCloud className="h-4 w-4" aria-hidden="true" />
                    Upload
                  </PremiumButton>
                </div>
              </div>
            ))}
          </div>
        </div>
        <aside className="rounded-lg border border-[#F4B740]/35 bg-[#2a2112] p-5">
          <HardDriveUpload className="h-7 w-7 text-[#F4B740]" aria-hidden="true" />
          <h2 className="mt-4 text-lg font-semibold text-[#ffd77a]">Licensed Data Boundary</h2>
          <p className="mt-3 text-sm leading-6 text-[#ffd77a]">
            ACES and PIES support is structured for licensed or vendor-provided files. Reference databases may require an Auto Care subscription. The prototype does not auto-download restricted content.
          </p>
        </aside>
      </section>
      <SafetyDisclaimer compact />
    </div>
  );
}
