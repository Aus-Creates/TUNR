# Chapter 6 Feature Specification: TUNR Branding Pass

## Feature Summary

Replace all user-facing `Graphite Garage` branding with `TUNR` while preserving existing application functionality, layout, routing, authentication, data behavior, visual structure, and product claims.

This is a focused brand-text and metadata cleanup. It is not a redesign, rename of internal systems, or product repositioning sprint.

## Current Repository Observations

- Repository path observed: `C:\Users\Johns\Desktop\Project\TUNR`.
- The app is a Next.js App Router project with routes under `src/app`.
- The visible app shell is defined in `src/components/AppShell.tsx`.
- Global browser metadata is defined in `src/app/layout.tsx`.
- A favicon exists at `src/app/favicon.ico`.
- Public placeholder SVG assets exist in `public/`, including `file.svg`, `globe.svg`, `next.svg`, `vercel.svg`, and `window.svg`.
- The current top-left navigation brand text is `Graphite Garage`.
- The current root metadata title is `Graphite Garage | Build Before You Buy`.
- The Vision page contains the sentence `Graphite Garage is a vehicle build operating system...`.
- The app already contains some `TUNR` user-facing text in newer feature areas, including Maintenance Scanner, Install Realism, Budget Reality, and dependency warnings.
- The repo still contains legacy `BuildFit/buildfit` references in authentication demo values, session cookie names, logger prefixes, test emails, seed passwords, and a 3D screenshot filename. Those are not the same as `Graphite Garage`, but some are user-facing or externally visible and should be reviewed carefully during implementation.

## User-Facing Branding Surfaces To Replace

The implementation should replace visible `Graphite Garage` strings with `TUNR`.

Known direct `Graphite Garage` surfaces:

- `src/components/AppShell.tsx`
  - Top-left nav brand: `Graphite Garage`
  - Keep tagline `Build before you buy` unless product direction explicitly changes it.

- `src/app/layout.tsx`
  - Metadata title: `Graphite Garage | Build Before You Buy`
  - Recommended replacement: `TUNR | Build Before You Buy`

- `src/app/vision/page.tsx`
  - Vision description: `Graphite Garage is a vehicle build operating system...`
  - Recommended replacement: `TUNR is a vehicle build operating system...`

Likely indirect or future-visible surfaces to audit:

- `README.md`
- `docs/`
- `architecture.md`
- `CLAUDE.md`
- `AGENTS.md`
- `ai-context/`
- Any screenshots, browser titles, docs, or user onboarding copy that may mention `Graphite Garage`.

## Browser Metadata And Page Title Surfaces

Required metadata checks:

- `src/app/layout.tsx`
  - `metadata.title`
  - `metadata.description`

Expected outcome:

- Browser tab title should no longer show `Graphite Garage`.
- Page metadata should use `TUNR`.
- The description can remain functionally the same unless it contains old brand language.

Potential future metadata surfaces to inspect:

- Open Graph metadata if later added.
- Twitter card metadata if later added.
- Web app manifest if later added.
- Route-specific metadata if later added.

## Navigation And Homepage Surfaces

Navigation:

- The top-left brand in `AppShell` should read `TUNR`.
- The existing icon, spacing, colors, layout, and mobile nav behavior should remain unchanged.
- The tagline `Build before you buy` should remain unless separately requested.

Homepage:

- `src/app/page.tsx` currently uses `HeroSection`.
- `src/app/page.tsx` did not show a direct `Graphite Garage` string during inspection.
- `src/components/HeroSection.tsx` should still be audited during implementation because it likely contains the main hero title/tagline and could contain brand copy not surfaced in the initial grep excerpt.

Vision page:

- Replace old brand name in the product philosophy description.
- Do not alter the stated philosophy, trust posture, monetization principles, or fitment disclaimers.

## Logo And Favicon Placeholders

Current state:

- The nav uses a Lucide `Gauge` icon as the brand mark in `src/components/AppShell.tsx`.
- The app has `src/app/favicon.ico`.
- There is no observed custom TUNR logo asset in this inspection.

Implementation guidance:

- Do not redesign the logo in this feature.
- Keep the existing gauge icon unless a TUNR logo asset already exists and the implementation request explicitly asks to use it.
- Do not create new generated brand artwork as part of this feature.
- If touching favicon is required, keep it placeholder-level and minimal.
- Do not introduce new image generation, icon libraries, or branding dependencies.

## Files Likely To Be Affected

Primary expected files:

- `src/components/AppShell.tsx`
- `src/app/layout.tsx`
- `src/app/vision/page.tsx`

Possible audit-only files:

- `src/components/HeroSection.tsx`
- `src/app/page.tsx`
- `README.md`
- `architecture.md`
- `docs/**`
- `ai-context/**`

Potentially user-facing legacy `BuildFit` surfaces to flag, not automatically change unless the implementation scope expands:

- `src/components/auth/AuthPanel.tsx`
- `src/lib/db/devUser.ts`
- `prisma/seed.ts`
- `src/lib/auth/constants.ts`
- `src/lib/observability/logger.ts`
- `src/components/Build3DViewer.tsx`

## Explicit Out Of Scope

Do not:

- Edit vehicle, part, fitment, compatibility, evidence, maintenance, budget, or dependency data.
- Change routes or navigation destinations.
- Change authentication logic, session behavior, demo credentials, user roles, or auth schema.
- Change database schema or migrations.
- Change Prisma models, seed data, or production data.
- Add dependencies.
- Redesign the application.
- Replace layout structure, spacing, card system, colors, icons, or dashboard composition.
- Rename internal package name, database tables, cookies, logs, or test fixtures unless separately requested.
- Invent a new TUNR logo, favicon, vehicle dataset, fitment claim, or evidence source.
- Make any compatibility or safety claims stronger than the app currently makes.

## Risks And Assumptions

Risks:

- Some old brand references may live in documentation or generated artifacts outside active UI routes.
- `BuildFit/buildfit` strings may still appear after this pass. Some are user-facing demo credentials, while others are internal names. Replacing them blindly could break auth, tests, or existing sessions.
- Browser metadata may be cached during development. Manual QA should include hard refresh or restart of the dev server.
- Favicon changes can be sticky in browsers and may require cache clearing to verify.
- The visible brand area is compact; changing text length should not disturb nav layout. `TUNR` is shorter than `Graphite Garage`, so layout risk is low.

Assumptions:

- The desired public product name is exactly `TUNR`.
- The product tagline remains `Build before you buy` / `Build Before You Buy`.
- The Graphite Garage visual theme remains valid as a design language even if the user-facing product name changes.
- Internal event names such as `tunr:budget-updated` are already acceptable and should remain unchanged.
- This is a branding text pass only, not a full rename of all legacy identifiers.

## Acceptance Criteria

The feature is complete when:

- No user-facing page, browser title, or primary navigation element displays `Graphite Garage`.
- The top-left nav brand displays `TUNR`.
- The browser tab title displays `TUNR | Build Before You Buy` or an equivalent TUNR-branded title.
- The Vision page description refers to `TUNR`, not `Graphite Garage`.
- The homepage, builder, saved builds, reports, manuals, parts, data sources, manufacturer portal, shop portal, admin review, and share report still load.
- Existing authentication still works.
- Existing saved builds still load.
- No routes are renamed or removed.
- No schema or dependency changes are introduced.
- Existing tests and production build still pass.

## Required Verification Commands

Run from:

```powershell
cd C:\Users\Johns\Desktop\Project\TUNR
```

Search for old public brand:

```powershell
rg -n "Graphite Garage|graphite garage" . -g "!node_modules" -g "!.next" -g "!src/generated"
```

Expected result after implementation:

- No active app UI or metadata references.
- Documentation references are acceptable only if intentionally historical and clearly not user-facing.

Check for broader legacy brand strings:

```powershell
rg -n "BuildFit|buildfit" src prisma tests README.md docs ai-context -g "!src/generated"
```

Expected result:

- Any remaining references should be reviewed and documented as internal, demo-auth, test, migration, or out-of-scope legacy identifiers.

Typecheck:

```powershell
npm run build
```

Test suite:

```powershell
npm run test
```

Optional lint:

```powershell
npm run lint
```

Run locally:

```powershell
npm run dev
```

Open:

```text
http://127.0.0.1:3000
```

## Manual QA Checklist

Use the running local app at `http://127.0.0.1:3000`.

- Confirm browser tab title contains `TUNR`, not `Graphite Garage`.
- Confirm top-left nav brand reads `TUNR`.
- Confirm the tagline still reads cleanly and the nav layout is not visually broken.
- Visit `/` and confirm homepage loads.
- Visit `/builder` and confirm the build planner loads.
- Open a saved build and confirm the builder still hydrates saved data.
- Open the recipe/timeline editor and confirm dependency warnings still render.
- Visit `/builds` and confirm saved builds load.
- Visit `/report` and confirm the report page loads.
- Visit `/parts` and one `/parts/[id]` page.
- Visit `/manuals`.
- Visit `/data-sources`.
- Visit `/manufacturer`.
- Visit `/shops`.
- Visit `/vision` and confirm the description says `TUNR`.
- Visit `/admin/review` while signed in as admin and confirm page loads.
- Open a share report URL if one exists and confirm public report display is unchanged except brand shell/title.
- Sign out and sign back in with demo credentials to confirm auth was not altered.
- Use browser find/search on rendered pages for `Graphite Garage`.
- Confirm no new compatibility, fitment, safety, or evidence claims were introduced.

## Implementation Notes For The Next Step

This spec intentionally stops before code changes. The implementation should be a small text/metadata pass with a repo-wide audit before and after. If the implementation discovers `Graphite Garage` embedded in assets or binary files, document the file and ask whether asset replacement should be handled as a separate branding asset task.
