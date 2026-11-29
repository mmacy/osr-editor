# osr-editor

A local GUI application for creating and modifying adventure modules playable by [osrlib](https://github.com/mmacy/osrlib-python)-powered games. osr-editor authors the same stamped `adventure.json` documents that [osr-forge](https://github.com/mmacy/osr-forge) produces and [osr-web](https://github.com/mmacy/osr-web) plays: a FastAPI backend that holds the working document as real osrlib model objects, serving a React frontend to the browser.

**[Documentation](https://mmacy.github.io/osr-editor/)** · **[PyPI](https://pypi.org/project/osr-editor/)** · **[Changelog](https://github.com/mmacy/osr-editor/blob/main/CHANGELOG.md)**

## Install

```console
uv tool install osr-editor
```

Or `pipx install osr-editor`, or `pip install osr-editor`. Python ≥ 3.14; no node toolchain — the published wheel ships the built frontend.

## Quickstart

```console
osr-editor
```

The editor serves on `http://127.0.0.1:8630` and opens your browser to the home screen. Pass a project directory to open it straight away — `osr-editor ~/adventures/mill.osr`. The [quickstart](https://mmacy.github.io/osr-editor/getting-started/quickstart/) takes you from launch to a first exported adventure.

## What it does

- **[Projects](https://mmacy.github.io/osr-editor/guides/projects/)** — always-saved, canonically serialized, git-friendly project directories; every commit is one undo step, and the document on disk is always the artifact the game engine loads.
- **[The map editor](https://mmacy.github.io/osr-editor/guides/map-editor/)** — the full geometry tool set on graph paper: rooms, corridors, walls and doors in every state, areas, entrances, transitions, multi-level and multi-dungeon management, and live structural lint with click-to-navigate findings.
- **[Stocking and keyed content](https://mmacy.github.io/osr-editor/guides/stocking-and-keyed-content/)** — the map-first stocking flow, through type-ahead pickers that never author a dangling reference, with a page per content kind: [encounters](https://mmacy.github.io/osr-editor/guides/encounters/) and the level's wandering table, [treasure](https://mmacy.github.io/osr-editor/guides/treasure/), [traps](https://mmacy.github.io/osr-editor/guides/traps/), and [features](https://mmacy.github.io/osr-editor/guides/features/).
- **[The monster editor](https://mmacy.github.io/osr-editor/guides/monster-editor/)** — full stat-block authoring over the adventure's bundled templates: create from scratch or clone any catalog monster, with renames cascading through every reference.
- **[The item editor and gates](https://mmacy.github.io/osr-editor/guides/item-editor/)** — create items of your own beside the standard catalog (the brass key the module is about), cache them for the party to find, and gate doors and stairways on carrying them — with your own refusal and success text, tolls that consume the item, and per-level narrator guidance.
- **[Triggers](https://mmacy.github.io/osr-editor/guides/triggers/)** — the module's wiring: seven observable patterns, nine referee-command consequences, and two narrative voices per firing, authored in the Quests panel or placed straight from the map — the lever that raises the portcullis, with advisory lints watching for flags nobody writes, trigger cycles, and spawns that collide with keyed encounters.
- **[Quests](https://mmacy.github.io/osr-editor/guides/quests/)** — the goal the adventure can end on: activation clauses or standing charges, objectives with hidden/reveal and all-or-any completion, rewards over the same nine commands, and the concluding quest whose completion ends the module in victory — with advisory lints watching for treasure the XP machinery never prices and keys nothing places.
- **[Forge-backed review](https://mmacy.github.io/osr-editor/guides/forge-backed-review/)** — open an osr-forge workdir and correct it graphically: the report as a work list beside the source pages, every edit a reasoned `overrides.yaml` entry on forge's own pure assemble loop.
- **[Converting a PDF](https://mmacy.github.io/osr-editor/guides/converting-a-pdf/)** — the front door to forge's pipeline: price the run first, convert with live progress and cooperative cancel, land in the review queue. No credential is ever written to disk.
- **[Authoring aids](https://mmacy.github.io/osr-editor/guides/authoring-aids/)** — SRD stocking with seeded, reproducible re-rolls; treasure and encounter previews; and the prose assistant, present only when a provider is configured.
- **[The content library](https://mmacy.github.io/osr-editor/guides/content-library/)** — the third stocking mode: open any finished project or workdir as a read-only palette and drag its rooms onto your map, monsters travelling by closure; the two destructive acts offer to bank a level's content as a stash pack first, so a map swap never means starting the stocking over.
- **[Import, export, and publish](https://mmacy.github.io/osr-editor/guides/import-export-publish/)** — geometry in from another project or a Watabou One Page Dungeon export (or any installed [importer plugin](https://mmacy.github.io/osr-editor/reference/writing-a-geometry-importer/)); the stamped document out to any path; publish into an osr-web checkout as a live symlink or a snapshot.

## Development

Working on the editor itself takes both toolchains: Python ≥ 3.14 with [uv](https://docs.astral.sh/uv/), and Node.js (LTS, see `frontend/.nvmrc`). Build the frontend once, then run the editor from the checkout:

```console
cd frontend && npm ci && npm run build && cd ..
uv sync
uv run osr-editor
```

The dev loop runs the two halves side by side:

```console
# terminal one — the backend
uv run osr-editor --no-browser

# terminal two — the frontend with hot reload
cd frontend && npm run dev
```

Vite serves the frontend on its own port and proxies `/api` to the backend on 8630.

### The full local gauntlet

Everything CI runs, runnable locally:

```console
# backend
uv sync --locked
uv run ruff format --check
uv run ruff check
uv run pyright
uv run pytest

# docs
uv run mkdocs build --strict

# frontend (from frontend/)
npm ci
npx prettier --check .
npx eslint .
npx tsc -b --force
npx vitest run
npm run build

# generated types (from the repo root; fails CI on drift)
uv run scripts/generate_types.py

# end to end (from frontend/, after npm run build)
npx tsc -p ../tests/e2e
npx playwright test --project=e2e

# documentation screenshots (from frontend/, after npm run build)
npx tsc -p ../tests/screenshots
npm run shots
```

### Type generation

TypeScript types in `frontend/src/types/generated/` are generated from the pydantic models by `uv run scripts/generate_types.py`. Never hand-edit them; CI regenerates and fails on drift.

### Working against unreleased sibling checkouts

Dependencies resolve from PyPI. When a phase needs unreleased osrlib or osr-forge surface, flip the dependency to an editable path source in `pyproject.toml` for the duration:

```toml
[tool.uv.sources]
osrlib = { path = "../osrlib-python", editable = true }
```

Revert before merging — CI resolves `uv sync --locked` from PyPI.

### Releasing

Releases are tag-driven; the runbook lives in [`AGENTS.md`](https://github.com/mmacy/osr-editor/blob/main/AGENTS.md).

## License

osr-editor's code is licensed under the MIT license (see `LICENSE`).

The monsters, items, treasure types, and tables that the editor displays come from [osrlib](https://github.com/mmacy/osrlib-python), which compiles them from the Old-School Essentials System Reference Document. They are Open Game Content under the Open Game License 1.0a. The osr-editor package contains none of that content, because the editor reads it from the installed osrlib while it runs. `LICENSE-OGL.md` identifies the Open Game Content in this repository and its documentation, which includes screenshots of catalog entries, and reproduces the license. The app shows the license when you select **Open Game License** in the project screen's header.

When you clone a catalog monster or item, the editor copies its SRD entry into your `adventure.json`, so that document then contains Open Game Content. If you share such a document, include the Open Game License with its Section 15 notice.

A module you write is yours. A document converted from a published module contains that publisher's text, so the publisher's copyright and license govern it, and you keep it for your own table unless that license lets you share it. Either kind of module stays in your project directory.

The built frontend includes third-party npm packages, and the package lists them with their license texts in `osreditor/static/THIRD-PARTY-NOTICES.md`. The [licensing page](https://mmacy.github.io/osr-editor/licensing/) has the details.
