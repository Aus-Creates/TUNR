import { SectionHeader } from "@/components/SectionHeader";
import { ManualsLibraryClient } from "@/components/manuals/ManualsLibraryClient";

export default function ManualsPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="License-aware guide metadata"
        title="Manuals Library"
        description="Manufacturer install PDFs, torque-spec placeholders, wiring metadata, shop writeups, user guides, and video links without bundling restricted OEM content."
      />
      <div className="rounded-lg border border-[#F4B740]/35 bg-[#2a2112] p-4 text-sm leading-6 text-[#ffd77a]">
        Licensed repair data required for full procedure access. Manufacturer install PDFs can be linked or hosted only when permission allows.
      </div>
      <ManualsLibraryClient />
    </div>
  );
}
