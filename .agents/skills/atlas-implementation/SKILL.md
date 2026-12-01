---
name: atlas-implementation
description: Implement Atlas frontend features and bug fixes when a task changes React UI, navigation, API integration, product behavior, or tests; use this workflow before editing and when preparing the handoff.
---

Read `AGENTS.md`, `PRODUCT.md`, and the relevant docs before editing.

1. Restate the acceptance criteria from the task.
2. Identify affected profiles (student/trainer), routes, viewports, data states, and API contracts.
3. Search all call sites before removing or renaming imports, assets, routes, state, shared components, or CSS selectors.
4. Keep new JS/JSX modules below 350 lines. Do not split legacy files only to satisfy a line count.
5. Preserve product rules and feedback behavior.
6. For mobile/navigation changes, verify the actual number of items and narrow widths.
7. For conditional UI, cover every affected profile/route rather than trusting build success.
8. Run `npm run verify`.
9. Report changed files, tests, runtime checks performed, and any checks that could not be performed.

Do not merge, deploy, alter production configuration, or change secrets.
