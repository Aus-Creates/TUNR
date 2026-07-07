-- Persist per-build budget overrides for missing tool rental/buy assumptions.
-- Additive only; existing budget settings receive an empty override list.

ALTER TABLE "BuildBudgetSettings" ADD COLUMN "toolCostOverridesJson" TEXT NOT NULL DEFAULT '[]';
