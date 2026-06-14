-- Build Recipe Mode: generic recipe templates plus editable build timeline items.
-- These templates are planning paths only and do not claim exact vehicle fitment.

ALTER TABLE "SavedBuild" ADD COLUMN "recipeTemplateId" TEXT;

CREATE TABLE "BuildRecipe" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "name" TEXT NOT NULL,
    "description" TEXT NOT NULL,
    "difficulty" TEXT NOT NULL,
    "estimatedBudgetMin" INTEGER NOT NULL,
    "estimatedBudgetMax" INTEGER NOT NULL,
    "targetUseCase" TEXT NOT NULL,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL
);

CREATE UNIQUE INDEX "BuildRecipe_name_key" ON "BuildRecipe"("name");

CREATE TABLE "BuildRecipeStage" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "recipeId" TEXT NOT NULL,
    "name" TEXT NOT NULL,
    "order" INTEGER NOT NULL,
    "description" TEXT NOT NULL,
    CONSTRAINT "BuildRecipeStage_recipeId_fkey" FOREIGN KEY ("recipeId") REFERENCES "BuildRecipe" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BuildRecipeStage_recipeId_order_key" ON "BuildRecipeStage"("recipeId", "order");

CREATE TABLE "BuildRecipeItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "stageId" TEXT NOT NULL,
    "title" TEXT NOT NULL,
    "itemType" TEXT NOT NULL,
    "partCategory" TEXT,
    "requirementLevel" TEXT NOT NULL,
    "notes" TEXT,
    "estimatedCostMin" INTEGER,
    "estimatedCostMax" INTEGER,
    "order" INTEGER NOT NULL,
    CONSTRAINT "BuildRecipeItem_stageId_fkey" FOREIGN KEY ("stageId") REFERENCES "BuildRecipeStage" ("id") ON DELETE CASCADE ON UPDATE CASCADE
);

CREATE UNIQUE INDEX "BuildRecipeItem_stageId_order_key" ON "BuildRecipeItem"("stageId", "order");

CREATE TABLE "BuildTimelineItem" (
    "id" TEXT NOT NULL PRIMARY KEY,
    "buildId" TEXT NOT NULL,
    "recipeItemId" TEXT,
    "title" TEXT NOT NULL,
    "type" TEXT NOT NULL,
    "stageName" TEXT NOT NULL,
    "status" TEXT NOT NULL DEFAULT 'NEEDED',
    "order" INTEGER NOT NULL,
    "estimatedCostMin" INTEGER,
    "estimatedCostMax" INTEGER,
    "notes" TEXT,
    "createdAt" DATETIME NOT NULL DEFAULT CURRENT_TIMESTAMP,
    "updatedAt" DATETIME NOT NULL,
    CONSTRAINT "BuildTimelineItem_buildId_fkey" FOREIGN KEY ("buildId") REFERENCES "SavedBuild" ("id") ON DELETE CASCADE ON UPDATE CASCADE,
    CONSTRAINT "BuildTimelineItem_recipeItemId_fkey" FOREIGN KEY ("recipeItemId") REFERENCES "BuildRecipeItem" ("id") ON DELETE SET NULL ON UPDATE CASCADE
);

CREATE INDEX "BuildTimelineItem_buildId_order_idx" ON "BuildTimelineItem"("buildId", "order");
