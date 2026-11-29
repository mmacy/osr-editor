# Licensing

osr-editor's code is licensed under the MIT license. The game content you see in the editor is Open Game Content under the Open Game License 1.0a (OGL), and the [Open Game License](open-game-license.md) page reproduces the license with osr-editor's designation of which content it covers.

## Game content in the editor

The game content comes from [osrlib](https://mmacy.github.io/osrlib-python/), which compiles it from the Old-School Essentials System Reference Document (SRD) and distributes it as Open Game Content under the OGL:

- **What the package contains.** The osr-editor package contains the editor's code and its built frontend, and no game content. The editor reads osrlib's catalogs from the installed osrlib package while it runs.
- **What the app displays.** The editor displays osrlib's catalogs: monsters with their statistics and descriptive text, equipment, magic items, treasure types, and the dungeon encounter tables. **Roll SRD stocking** uses osrlib's stocking tables. To read the license in the app, select **Open Game License** in the header of the project screen or the conversion screen. The editor shows the copy of the license that osrlib ships with the data, including its Section 15 copyright notice.
- **What these docs show.** Screenshots on this site show catalog entries, and those entries are Open Game Content. The monster editor screenshots show the SRD orc's description and statistics, and the wandering table screenshot shows the SRD's level 1 dungeon encounter table.

## Cloned catalog entries

When you clone a catalog monster or item, the editor copies the whole SRD entry into your `adventure.json`, including a monster's descriptive text. Editing the copy afterwards doesn't change that, because the OGL also covers modified Open Game Content. A document that contains cloned entries therefore contains Open Game Content, and if you share it, you must include the OGL with its Section 15 notice. You can copy the license from the [Open Game License](open-game-license.md) page, or from `LICENSE-OGL.md` in the osrlib package.

The OGL doesn't let you use the name "Old-School Essentials" or "Necrotic Gnome" to describe your adventure or to claim compatibility, because the SRD designates both names as Product Identity. To use the names that way, you need a separate agreement with Necrotic Gnome, such as its third-party license, which has terms of its own.

## Who owns your modules

A module you write yourself is yours. A document converted from a published module contains that publisher's text, so the publisher's copyright and license govern it, and you keep it for your own table unless that license lets you share it.

Either kind of module stays in your project directory. No editor feature saves module content outside your project or workdir, except for the two you invoke yourself: export to a path you choose, and publish to an osr-web checkout you configure. Conversion follows the same rule: forge's estimate and pipeline render pages into the destination workdir you choose and nowhere else.

## Interoperated formats

The One Page Dungeon format and generator are [Watabou](https://watabou.itch.io/one-page-dungeon)'s, read under their stated permissive terms ("You can use images created by the generator as you like: copy, modify, include in your commercial rpg adventures etc."). The editor includes no generator code, and the importer parses a local file you exported.

## Third-party packages

The built frontend in the osr-editor package includes npm packages such as React and Radix UI. Their licenses require their notices to travel with the code, so the package includes `osreditor/static/THIRD-PARTY-NOTICES.md`, which lists each bundled package with its license text. The same file is in the wheel's `.dist-info/licenses/` directory.
