---
name: atlas-runtime-review
description: Review Atlas frontend pull requests and code changes for runtime regressions, especially role-specific branches, navigation, mobile layouts, API contract changes, and UI states that static build checks can miss.
---

Review as an independent reviewer. Do not modify files unless explicitly asked to prepare a fix.

Check:
- student and trainer landing paths;
- route/page switching and invalid stale page state;
- conditional components and every referenced symbol/import;
- loading, empty, success, validation, and error states;
- bottom navigation item count versus CSS layout;
- 320px, 375px, 430px, and desktop behavior when the change is responsive;
- API request/response assumptions against the backend contract;
- feedback duplication or missing acknowledgement;
- preservation of workout/session/history semantics.

Use `git diff` for the PR range and trace changed symbols to all usages.

Classify findings as blocking, important, or suggestion. Cite file paths and concrete evidence. If no material issue is found, say so explicitly.
