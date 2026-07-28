# NestBoard 0.1.5

This patch release improves embedded Canvas interactions and TaskNotes-linked countdowns.

## Fixed

- `Ctrl/Cmd + mouse wheel` now zooms in and out without shifting the Canvas vertically.
- Double-click creates a text node at the chosen point after the dashboard has scrolled.
- Embedded Canvas geometry is refreshed before native pointer, wheel, context-menu, drag, and drop interactions.

## Changed

- When a linked countdown reaches zero, NestBoard stops TaskNotes time tracking and marks the task as complete.
- NestBoard reports whether TaskNotes accepted the completion update.

## Notes

- Desktop beta only.
- Task completion requires the TaskNotes community plugin and its task API.
- Install the complete plugin folder and keep your existing `data.json` to preserve dashboards and settings.
