import { SectionHeader } from "@/components/SectionHeader";
import { BuilderWorkspace } from "@/components/builder/BuilderWorkspace";

export default function BuilderPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Main workflow"
        title="Build Planner"
        description="Select a platform, add major parts, inspect 3D fitment, and review required supporting parts, conflicts, manuals, and confidence."
      />
      <BuilderWorkspace />
    </div>
  );
}
