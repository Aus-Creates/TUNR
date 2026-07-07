import { SectionHeader } from "@/components/SectionHeader";
import { BuildRecipeCard } from "@/components/builds/BuildRecipeCard";
import { SavedBuildsClient } from "@/components/builds/SavedBuildsClient";
import { buildRecipes } from "@/data/mock/buildRecipes";

export default function BuildsPage() {
  return (
    <div className="space-y-6">
      <SectionHeader
        eyebrow="Garage Home"
        title="Your TUNR Garage"
        description="Track saved builds, vehicle context, health checks, generic planning risks, tool gaps, budget reality, and share-ready reports."
      />
      <SavedBuildsClient />
      <div className="pt-4">
        <h2 className="text-lg font-semibold text-[#F4F7FA]">Recipe Inspiration</h2>
        <p className="mt-1 text-sm text-[#9BA8B5]">These examples are separate from your saved garage builds and remain generic planning references.</p>
      </div>
      <div className="space-y-4">
        {buildRecipes.map((recipe) => (
          <BuildRecipeCard key={recipe.id} recipe={recipe} />
        ))}
      </div>
    </div>
  );
}
