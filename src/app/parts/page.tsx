import { SectionHeader } from "@/components/SectionHeader";
import { PartsLibraryClient } from "@/components/parts/PartsLibraryClient";

export default function PartsPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Product data"
        title="Parts Library"
        description="Search mock product records, compatibility status, requirements, manuals, 3D model availability, and verification sources."
      />
      <PartsLibraryClient />
    </div>
  );
}
