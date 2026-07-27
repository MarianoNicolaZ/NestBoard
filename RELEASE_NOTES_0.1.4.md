# NestBoard 0.1.4

This release fixes theme discovery and adds the new visual timer and native-window features developed since 0.1.3.

## Fixed

- Visual templates and bundled themes now load even when the installed plugin folder name differs from the manifest ID.
- Theme reload actions now report what was loaded or where NestBoard searched.
- Timer controls remain readable in dark themes.
- Dashboard scroll and panel state are preserved more reliably during partial refreshes.

## Added

- Countdown and stopwatch modes with one icon-only toggle.
- Circular, digital, and large progress-bar timer layouts.
- Theme-specific timer styling across all bundled themes.
- Stardew Cozy pixel-art clock frame.
- Responsive timer layout for compact and large Obsidian windows.
- Native draggable TaskNotes, Notion Bases, and Obsidian Canvas windows.
- Canvas image drops.
- Control Center language switch with expanded English coverage.
- Soft Control Center theme and additional Botanical Earth visual presets.

## Notes

- Desktop beta only.
- TaskNotes and Notion Bases integrations require those community plugins.
- Install the complete plugin folder, including `assets/`, `themes/`, `docs/`, and `blocks.js`.
- Keep your existing `data.json` when updating if you want to preserve dashboards and settings.
