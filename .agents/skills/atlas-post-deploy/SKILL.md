---
name: atlas-post-deploy
description: Validate an Atlas frontend release after a main-branch deploy, using GitHub and Render data when available; trigger when a deploy was started, finished, failed, or needs production verification.
---

Determine the expected Git commit first.

Validate in order:
1. GitHub CI for the exact commit is successful.
2. Render deploy references the exact expected commit.
3. Do not call the release live while status is build_in_progress, update_in_progress, queued, or failed.
4. Confirm status is live.
5. For the static frontend, verify the production URL and smoke the affected routes/viewports when browser access is available.
6. If the release follows a role-specific UI change, smoke both student and trainer flows affected by it.
7. Report the exact commit, CI state, deploy state, and runtime checks.

Never trigger rollback, mutate environment variables, reveal secrets, or claim a runtime check happened when it did not.
