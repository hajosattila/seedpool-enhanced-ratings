<!-- AI workflow template: 1.1.2 -->

# Development Instructions

## Project Conventions

- The project is a standalone JavaScript userscript in `seedpool-add-rating.user.js`. It runs on Seedpool through a userscript manager. The repository has no build step, automated test suite, or CI release workflow.
- Write documentation, code comments, and developer-facing text in English. Communicate with the project owner in Hungarian. Preserve the existing UI language and localization.
- Follow the script's existing formatting and reuse its rating, caching, and userscript API helpers. Keep the existing install filename stable.
- Treat the script's name, namespace, and userscript storage keys as compatibility-sensitive. Keep the OMDb API key in userscript-manager storage and out of source, logs, screenshots, and documentation.
- Keep README screenshots at 414 px display width in two columns. Use the owner-supplied screenshots.
- Use `node --check seedpool-add-rating.user.js` for script syntax. For runtime changes, test on Seedpool through a supported userscript manager and report which pages and behaviors were exercised. For docs-only changes, check the diff and any affected links or commands.

## Session Initialization

- Read PROJECT_STATE.md at session start; use the repository as the source of truth, not assumed conversation history.
- Verify the active Git branch and working tree before changes; follow branch-specific rules.
- Report discrepancies between documentation and implementation instead of silently resolving them.

## Execution Efficiency

- Inspect only relevant files; avoid redundant reads, tool calls, and repository-wide analysis.
- Keep changes minimal and scoped; reuse existing patterns. Avoid unsolicited refactors, dependencies, and features.
- Run targeted validation; never skip required checks to save tokens. Keep updates concise.

## Model and Reasoning Recommendations

- Assess task complexity. Recommend a different model or reasoning level only when materially useful; do not interrupt routine work or acknowledgements for model changes.
- Pause and report concrete blockers after repeated failures instead of making speculative changes.
- Never claim unconfirmed model switches or invent token, quota, or context statistics.

## Session Lifecycle and Completion

- Continue clearly requested work without unnecessary confirmation. Ask only about genuine blockers or consequential ambiguity; do not invent new tasks.
- At task completion, briefly report status, changed files, validation, limitations, and model/reasoning advice if useful.
- CONTINUE, NEW SESSION, and CLOSE are advisory status labels, not commands or approval requests. Do not require the user to repeat them. Recommend a fresh session for unrelated objectives or unreliable context, not length alone.
- Preserve necessary handoff state. Session closure never authorizes release.

## Testing and Release Workflow

- On the existing non-production development branch selected or designated for the task, implement, validate, commit and push in-scope changes without separate approval. Use the established development branch when appropriate; switch to a clearly designated existing branch only when safe, otherwise ask. Preserve independent tracks and unrelated work.
- Before pushing changes for user testing through an existing version-based update mechanism, increment the version according to project conventions and verify the update target. Documentation-only changes must not bump application versions.
- After a development push, report the commit, version if applicable, checks, limitations and the simplest test method. Continue remaining requested work without waiting for release approval; manual user testing is optional unless project rules require it, and must not be claimed unless confirmed.
- Publishing application changes to main, production, or a stable release requires explicit approval for that destination and change (e.g. "mehet main-be"). Plain "mehet", routine acknowledgements and session labels are not release approval. Explicitly requested documentation-only pushes do not authorize an application release.
- If only main exists, follow the established workflow: prepare and validate changes locally, and obtain release approval before publishing application changes. Do not create branches automatically.
- After release approval, follow the existing project-specific versioning, changelog, and synchronization rules. Preserve unrelated experimental changes.
- Do not introduce beta versioning, new branches, CI/CD workflows or additional testing infrastructure without explicit approval. Use existing checks and report their limitations.
- Record pending releases and relevant commits and verification limits in PROJECT_STATE.md at necessary handoffs.

- This repository uses `main` directly for approved changes. Keep commits scoped, preserve unrelated working-tree changes, and use fast-forward pushes.
- GitHub `main` is the source for Greasy Fork script 595485. Greasy Fork imports the raw userscript and README. Use `@version` and `CHANGELOG.md` for releases intended to reach installed copies via update checks. Documentation and minor copy changes do not require a version bump.

## Documentation Maintenance

- Update PROJECT_STATE.md for significant decisions, milestones, unresolved issues, and handoffs; change AGENTS.md only for permanent rules.
- Keep both concise and current. Remove obsolete or duplicate material; never store secrets, sensitive personal information, or a chronological log.

## Cross-AI Compatibility

- AGENTS.md and PROJECT_STATE.md are canonical and provider-independent; support manual initialization.
- Do not create or maintain separate AI-specific memory or instruction files without explicit approval; if required, use a minimal reference without duplicating content.
- Preserve existing AI-specific files and report conflicting instructions; avoid provider-specific documentation dependencies.
