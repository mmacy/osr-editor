# Agent guide for osr-editor

osr-editor is a local GUI application for creating and modifying adventure modules playable by [osrlib](https://github.com/mmacy/osrlib-python)-powered games: a FastAPI backend that imports osrlib and [osr-forge](https://github.com/mmacy/osr-forge), serving a React frontend. It authors stamped `adventure.json` documents directly (native projects) and corrects forge conversions through `overrides.yaml` (forge-backed projects).

## Start here

- `docs/spec.md` is the single source of truth. Read it before any implementation work. It is decision-complete: architecture, contracts, interaction models, and a phased roadmap. Implement in phase order.
- `docs/backlog.md` records features cut from the spec and deferred indefinitely. It is not scope and never drives implementation; an item leaves it only when the owner puts it back on the roadmap. Read it when you need to know why a capability the spec once described is absent.
- osrlib (a sibling checkout at `../osrlib-python`, published as `osrlib`) is the schema and rules authority. The adventure document *is* osrlib's pydantic models; loading, validation, and play go through `check_document`, `Adventure.model_validate`, and `validate_adventure`. Never re-implement or fork osrlib's rules or validation — the one sanctioned exception (the live structural lint) is pinned in the spec with rationale.
- osr-forge (a sibling checkout at `../osr-forge`, published as `osr-forge`) is the conversion authority: workdir layout, `overrides.yaml` schema, report flag and finding vocabularies. When a forge-contract question comes up, its spec and code are the authority; verify against them rather than working from memory.
- osr-web (a sibling checkout at `../osr-web`) is the reference consumer; "publish" means satisfying its `adventures/` discovery rules.
- Frontend types under `frontend/src/types/generated/` are generated from the pydantic models. Never hand-edit them and never hand-write a TypeScript mirror of an osrlib schema.

## Plans and branches

The plans under `docs/phase-N-plan.md` are the record of phases already built. The worktree and pull request rules are in the suite guide at `../CLAUDE.md`.

Clean up after your own branches. When a pull request you opened merges, or you abandon its branch, remove the worktree you made for it with `git worktree remove`, delete the local branch with `git branch -D`, and delete the remote branch if GitHub has not already. Use `-D` rather than `-d`, because git reports a squash-merged branch as unmerged. Do this before you report the work finished. Leave alone any worktree or branch that you did not make, that has uncommitted changes, or whose pull request is still open.

## Stocking adventures

Stocking a module — keying areas, monsters, treasure, traps, gates, triggers, and quests into an `adventure.json` against an XP budget, then playtesting it to completion through scripted osrlib sessions — is content authoring, not editor development, and has its own runbook: `.claude/skills/stock-dungeon/SKILL.md`. Use it whenever asked to stock, populate, or key a dungeon level, or to prove an authored adventure plays through without blockers.

## Toolchain

- Python ≥ 3.14. Package management with `uv` exclusively (`uv add`, `uv sync`, `uv run`) — never `pip`.
- Format with `ruff format`, lint with `ruff check`, type-check with `pyright`, test with `pytest` (not unittest).
- Type hints use built-in generics (`list[str]`, `dict[str, int]`). Do not import `List`/`Dict`/`Tuple` from `typing` and do not use `from __future__ import annotations`.
- Docstrings are Google style, written in Markdown. Maximum line length 120.
- The node toolchain (React, TypeScript, Vite, Tailwind CSS, shadcn/ui as vendored source, vitest, Playwright) is development-only. The wheel ships the built frontend; users never need node.
- Type generation is a `uv run` script; CI regenerates and fails on drift, same discipline as osrlib's SRD data pipeline.
- All user-facing UI strings are sentence case.

## Greenfield discipline

Refactor freely and update every call site — tests are the safety net. No re-exports or aliases kept to preserve an old import path, no deprecation scaffolding, no code kept "just in case" — git history is the archive. Release changes nothing about this: delete, don't deprecate — no workarounds, compatibility shims, or other accommodations. Do the right thing even when it's the hard thing, and question existing code and the decisions behind it as the project matures — what was right then may not be right now. The fences that are real belong to others or to shipped artifacts: the stamped adventure document and its `schema_version` rules are osrlib's contract (consume, never fork), `overrides.yaml` and the workdir are osr-forge's contract (write only what its schema defines), and the editor's own `editor.json` sidecar schema is additive-only within its schema version. That last fence is owner-waived while no external consumers exist, mirroring the siblings' posture; the owner's declaration governs.

## Invariants the spec imposes

These are contracts, not suggestions — see the corresponding spec sections before touching related code:

- **The backend is authoritative.** The frontend renders state and sends edit operations; it never re-implements rules, validation, or serialization.
- **Ops in, state and diagnostics out.** Edit batches apply atomically, form one undo step each, and carry revision tokens; a stale revision is a 409, never a silent overwrite.
- **Always-saved, canonically serialized.** A committed op persists immediately; a no-op session over a document the editor wrote produces a byte-identical file (foreign documents normalize on first write).
- **Validity tiers.** Model validity is enforced by construction; dangling references are diagnostics, legal while editing; `validate_adventure` cleanliness gates publish, not editing.
- **Forge output stays reproducible.** In a forge-backed project the editor writes `overrides.yaml` and re-runs `assemble` — it never writes `adventure.json`, `report.json`, or previews in a workdir. Its own `editor.json` sidecar is the one editor file a workdir carries. Assembly purity is forge's core invariant and the editor honors it absolutely.
- **Seams stay honest.** Auth goes through the single auth dependency, persistence through `ProjectStore`, external map formats through `GeometryImporter` entry points, model access through forge's `ModelProvider`. No code outside a seam may assume single-user, local filesystem, a map format, or a vendor.
- **No secrets on disk.** Provider credentials come from the environment; editor config never stores them.
- **No network in tests.** Conversion and LLM paths test against forge's `FixtureProvider` recordings; live model calls never run in CI.

## Testing expectations

- Run `pytest` before committing. The backbone suites are op application/rejection, undo/redo, canonical-serialization byte-stability, lint findings, and op→override translation goldens.
- Frontend logic under vitest; core loops under Playwright, headless in CI. `npx playwright test` takes `--project=e2e` everywhere it is invoked — the capture projects share the config, and an unpinned invocation would start screenshotting.
- **The full local gate is the list below, not just the three suites.** Passing tests prove less than they look like they do: Playwright transpiles specs without type-checking them, so a spec that fails `tsc` still runs green locally while the `e2e` CI job and the release gate both fail on it. Every command CI runs that can run locally:

    | Command | From | Covers |
    | --- | --- | --- |
    | `uv run ruff format --check` / `ruff check` / `pyright` / `pytest` | repo root | the backend |
    | `npx prettier --check .` / `npx eslint .` | `frontend/` | `frontend/` only — `tests/` is outside both, since the configs live in `frontend/` |
    | `npx tsc -b --force` | `frontend/` | the app, through its project references |
    | `npx tsc -p ../tests/e2e` / `npx tsc -p ../tests/screenshots` | `frontend/` | the specs, which nothing else type-checks |
    | `npx vitest run` / `npx playwright test --project=e2e` | `frontend/` | the suites |
    | `uv run scripts/generate_types.py` then `git diff --exit-code` | repo root | generated-type drift |
    | `uv run mkdocs build --strict` | repo root | every doc page and cross-reference anchor |
    | `uv run python scripts/check_screenshots.py --produced frontend/test-results/produced-shots.txt` | repo root | the screenshot set, after `npm run shots` |

    The spec type-check projects are deliberately Node-only (`lib: ["ESNext"]`, `types: ["node"]`), so a spec needing browser globals inside a `page.evaluate` body declares `/// <reference lib="dom" />` at file scope rather than widening the tsconfig.
- CI runs the checks a change needs and no others. `.github/ci-scope.toml` is the map. Each prose file it names lists the jobs and test files that read it: a published page or screenshot runs the `docs` and `screenshots` jobs, because both run `scripts/check_screenshots.py`; `mkdocs.yml` runs the `docs` job; and the README, the changelog, this file, `.claude/`, and the design documents run nothing, because nothing in CI reads them. Any file the map doesn't name is code. Code runs every job whose `skip_for` list in the map doesn't cover it: a backend-only change skips `frontend`, a frontend-only change skips `backend` and `docs`, and a unit-test-only change runs `backend` alone. Each job's `roots` (and `ts_roots`) in the map name the files it runs or builds from, and `tests/test_ci_scope.py` follows their Python imports, path constants, and TypeScript import specifiers and fails when one reaches a path on that job's `skip_for` list.
- When you add a test or a CI check that reads a prose file, add it to that file's rule in the map, and when a job starts reading a new path, take that path out of the job's `skip_for` list. `tests/test_ci_scope.py` fails until the map, the test sources, the checks under `[[script]]`, and the workflow's `paths-ignore` list agree. It can't see a read through a path it can't name, such as a command a job runs or a string assembled at run time, so a change to what a job reads includes the map change.
- Golden `adventure.json` fixtures load against the pinned osrlib in CI, so an upstream change in document semantics fails loudly here first. Test fixtures use freely licensed or original material only — no retail module content enters the repository.

## Documentation screenshots

**A PR that changes a screenshotted surface re-captures in the same PR** (`cd frontend && npm run shots`). This is a convention the tooling does not enforce, and CI never compares pixels — so a cosmetic drift stays green while the committed image quietly ages. The harness, the setup it needs, what the `screenshots` job does and does not prove, and the `scripts/check_screenshots.py` gate are in `.claude/skills/screenshots/SKILL.md`.

## Crashes come first

A crash is a 500 response or a traceback from the server, or an uncaught error that breaks the page. A hang or a process that dies is also a crash. A refusal that the editor documents is not a crash: a rejected op, a 409 for a stale revision, or a validation error or diagnostic for bad content. The inputs include request bodies, edit ops, and the documents and workdirs a user opens or imports.

- A crash is the highest priority. Fix it in the current work session, ahead of other planned work. A crash that a user's request or document can cause comes before every other crash.
- A crash found while working on something else is fixed in the same session. Do not leave it, and do not defer it to an issue. If the fix needs a decision only the maintainer can make, stop and ask at once.
- A crash fix includes a test that reproduces the crash.
- A release waits until the work already in flight is complete. When no other work is in flight or planned for the session, fix the crash and release at once, following the runbook in `.claude/skills/release/SKILL.md`.

## Defects found along the way

A defect you notice while working on something else is yours to handle, by fixing it or by filing it. Never leave it unrecorded.

- Fix it in the current change only when all three hold: it's in a file the change already edits, someone who uses the editor couldn't observe the fix (it changes nothing in the interface, the API, or the documents it saves, and needs no changelog bullet of its own), and the fix needs no review of its own.
- Otherwise file an issue that says where the defect is and how to reproduce it, and name the issue in your report. Filing the issue is handling it.
- In a review, a defect the branch introduced is fixed in the branch. A defect that `main` already has gets an issue, not a fix in the branch. A branch gets one fix round, and a second review checks only those fixes. Anything else it finds becomes an issue.
- A crash is the exception, and "Crashes come first" above governs it.

## Releasing

The version lives in `pyproject.toml` alone and the bump procedure is: edit the version, run `uv lock`, and nothing else. A PR that changes user-visible behavior adds its `CHANGELOG.md` bullet in the same PR. The full runbook — changelog and link-reference discipline, the annotated tag that drives `release.yml`, the local dry run, recovery, and the 0.1.0 one-time setup provenance — is `.claude/skills/release/SKILL.md`.

## Licensing

Package code is MIT, and the wheel contains no game content. The catalogs the app displays are osrlib's Open Game Content (OGC), read from the installed osrlib at run time, and `GET /api/catalogs/license` serves osrlib's packaged `LICENSE-OGL.md` to the **Open Game License** button in the project and conversion screen headers. Any new screen that displays catalog content gets that button too.

- `LICENSE-OGL.md` is the repository's OGL section 8 designation followed by the license body, which `tests/test_licensing.py` holds byte-identical to the installed osrlib copy. When a change adds OGC to the repository or the docs (a screenshot of a catalog entry, a quoted SRD passage), update the header's list in the same PR. The docs site includes the file through snippets on `docs/open-game-license.md`.
- The name "Old-School Essentials" may appear only as attribution (where data came from), never in a title, tagline, description, or keyword that says what the editor is or works with. The projects use the OGL alone, not Necrotic Gnome's Third-Party License.
- Cloning a catalog monster or item copies its SRD entry into the user's document, and the clone dialogs and docs say so.
- A module a user writes is theirs. A document converted from a published module contains the publisher's text and is governed by the publisher's copyright and license. Either kind stays in the user's project directory: no editor feature may persist module content outside the user's project or workdir, except explicit user-invoked publish and export to destinations the user chooses.
- The Vite build writes `static/THIRD-PARTY-NOTICES.md` (the bundled npm packages and their license texts), which ships in the wheel and its `licenses/` directory. A bundled package that includes no LICENSE file gets its declared license from `SUPPLEMENTS` in `frontend/notices.ts`, and the build fails when a package has neither. `scripts/release/check_dist.py` fails a wheel without the file or with an entry that has no license text.

## Readability when communicating with the user and writing docs

Terse shorthand is fine between tool calls (that's you thinking out loud, and brevity there is good). Your final summary is different: it's for a reader who didn't see any of that.

If you've been working for a while without the user watching (overnight, across many tool calls, since they last spoke), your final message is their first look at any of it. Write it as a re-grounding, not a continuation of your working thread: the outcome first, then the one or two things you need from them, each explained as if new. The vocabulary you built up while working is yours, not theirs; leave it behind unless you re-introduce it.

When you write the summary at the end, drop the working shorthand. Write complete sentences. Spell out terms. Don't use arrow chains, hyphen-stacked compounds, or labels you made up earlier. When you mention files, commits, flags, or other identifiers, give each one its own plain-language clause. Open with the outcome: one sentence on what happened or what you found. Then the supporting detail. If you have to choose between short and clear, choose clear.

When you write or update documentation, including docstrings, adhere to the same readability guidance.