# NestBoard

![NestBoard dashboard preview](docs/images/nestboard-preview-stardew.png)

NestBoard is a visual dashboard plugin for Obsidian. It gives you a cozy place to browse notebooks, recent notes, daily journals, tasks, pinned notes, quick drafts, images, and custom dashboard windows.

> Beta note: this plugin is currently intended for desktop beta testing. Please test it on a backup or secondary vault before using it as your daily dashboard.

## Current Status

- Version: `0.1.5`
- Beta channel: manual install by zip
- Platform: desktop only for now
- Default safety: Safe Mode is enabled on fresh installs

Mobile support and official Obsidian community-plugin packaging are not ready yet.

## Features

- Visual dashboard with movable and resizable windows.
- Notebook shelf and list views based on real vault folders.
- Read-only vault search and vault map.
- Safe Mode to block actions that create, move, or edit notes.
- Drag notes into notebooks with confirmation when Safe Mode is off.
- Quick note, new note, daily journal, and quick draft tools.
- Calendar panel for opening or creating journals.
- Task board based on Markdown checkboxes.
- Pinned notes, shortcuts, recent notes, image windows, and free collection windows.
- Theme packs, notebook cover styles, and dashboard customization.
- Language selector: Spanish and English.
- Language selector directly in the dashboard Control Center.
- Native draggable TaskNotes and Notion Bases windows.
- Native Obsidian Canvas windows with image drop support.
- Independent task timers with countdown and stopwatch modes.
- Circular, digital, and progress-bar timer layouts with theme-specific styling.
- Theme discovery that works even when the installed folder name differs from the plugin ID.
- Responsive timer layouts for compact and large Obsidian windows.
- Safe reset button for plugin settings only.

## Safety

NestBoard is designed to avoid destructive vault operations.

- It does not delete notes as part of normal dashboard actions.
- Safe Mode blocks creating notes, moving notes, editing tasks, creating journals, and saving drafts as notes.
- Moving notes into notebooks asks for confirmation first when Safe Mode is disabled.
- The safe reset button only resets plugin settings. It does not delete or edit notes.
- The shared beta zip does not include `data.json`, so it does not include personal dashboards or layouts.

## Manual Beta Installation

1. Download the latest `nest-board.zip` from the release.
2. Unzip it.
3. Move the inner `nest-board` folder into:
   `.obsidian/plugins/`
4. Restart Obsidian.
5. Open `Settings > Community plugins`.
6. Enable `NestBoard`.
7. Use the ribbon icon or command palette command `Open NestBoard`.

If Obsidian says community plugins are disabled, enable community plugins first.

## Recommended Test Flow

1. Install it in a test vault or a vault with backups.
2. Open the dashboard.
3. Confirm Safe Mode is active.
4. Try the vault search and vault map.
5. Try shelf/list notebook views.
6. Add a window and move it around.
7. Change theme packs.
8. Add a timer and test countdown, stopwatch, and the three visual layouts.
9. If available, add TaskNotes, Notion Bases, or Canvas as native windows.
10. Only disable Safe Mode if you intentionally want to test note creation or moving notes.

## Feedback That Helps

When reporting bugs, please include:

- Obsidian version.
- Operating system.
- NestBoard version.
- Whether Safe Mode was on or off.
- What you clicked or dragged before the issue happened.
- A screenshot if the issue is visual.
- Console errors if you know how to open Developer Tools.

## Known Beta Limits

- Desktop only for now.
- Manual install only for now.
- The official Obsidian community-plugin release needs a packaging pass because this plugin uses assets, themes, docs, and `blocks.js` in addition to `main.js`, `manifest.json`, and `styles.css`.
- Some visual theme packs are still being polished.
- TaskNotes and Notion Bases windows require those community plugins to be installed and configured.

## Language

Open plugin settings and choose:

- `Castellano`
- `English`

Spanish keeps the current wording. English translates the main dashboard and settings surfaces.

## Timer Windows

Timer windows can run independently or link to a TaskNotes task. A linked timer uses the exact task name and records time through TaskNotes when its API is available. When a linked countdown reaches zero, NestBoard also marks that TaskNotes task as complete.

- Use the hourglass/timer icon to switch between countdown and stopwatch.
- Use the three compact icon buttons to switch between circular, digital, and progress-bar layouts.
- The timer automatically adapts to the active NestBoard theme and to the available panel size.
- Stardew Cozy includes a dedicated pixel-art clock frame.

## Native Plugin Windows

NestBoard can mount real Obsidian and community-plugin views inside draggable dashboard windows:

- TaskNotes `.base` views.
- Notion Bases databases backed by `_database.md`.
- Obsidian Canvas files.

These are native views, not visual imitations. If an integration is not available, NestBoard shows a useful open/create state instead of an empty panel.

## Theme Loading

Version `0.1.4` fixes empty visual-template lists when the plugin folder is named something other than `nest-board`. NestBoard now discovers the installed resource folder by reading plugin manifests, so folders such as `NestBoard-0.1.4` also load their bundled themes correctly.

## Version 0.1.5

Version `0.1.5` keeps embedded Canvas coordinates synchronized while the dashboard scrolls, fixing zoom-in drift and misplaced double-click text nodes. Linked countdown timers now also complete their TaskNotes task when they reach zero.

## User Manuals

Manuals with screenshots:

- Spanish: [`docs/MANUAL_USO_ES.md`](docs/MANUAL_USO_ES.md)
- English: [`docs/MANUAL_USO_EN.md`](docs/MANUAL_USO_EN.md)

## Release Checklist

- Keep the plugin folder name and manifest `id` as `nest-board`.
- Keep `manifest.json`, `main.js`, `styles.css`, and `versions.json` valid.
- Exclude `data.json` from shared beta zips.
- Include `assets/`, `themes/`, `docs/`, and `blocks.js` in manual beta zips.
- Test in a clean vault before sharing a new beta.
- Create a GitHub release with a tag matching `manifest.json` version if publishing publicly.
