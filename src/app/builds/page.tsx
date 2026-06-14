import { SectionHeader } from "@/components/SectionHeader";
import { BuildRecipeCard } from "@/components/builds/BuildRecipeCard";
import { SavedBuildsClient } from "@/components/builds/SavedBuildsClient";
import { buildRecipes } from "@/data/mock/buildRecipes";

export default function BuildsPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="User-owned saved plans"
        title="Saved Builds"
        description="Saved build plans persist per signed-in user with vehicle snapshots, part snapshots, warnings, required parts, build health, and share links."
      />
      <SavedBuildsClient />
      <div className="pt-4">
        <h2 className="text-lg font-semibold text-[#F4F7FA]">Verified Recipe Examples</h2>
        <p className="mt-1 text-sm text-[#9BA8B5]">Mock recipes remain separate from persisted user build plans.</p>
      </div>
      <div className="space-y-4">
        {buildRecipes.map((recipe) => (
          <BuildRecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </div>
    </div>
  );
}
