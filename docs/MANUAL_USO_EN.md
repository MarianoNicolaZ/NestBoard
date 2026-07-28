# NestBoard User Manual

NestBoard adds a visual dashboard for organizing notes, notebooks, journals, tasks, quick actions, images, and custom windows inside Obsidian.

The screenshots in this manual were taken in a test vault. Some file names were replaced with examples, and some screenshots may show Spanish labels. If you switch NestBoard to English, the same controls use the English labels described here.

## What Is New in Version 0.1.5

- Embedded Canvas coordinates now stay synchronized with dashboard scrolling, fixing zoom-in drift and misplaced double-click text nodes.
- A linked countdown now marks its TaskNotes task as complete when it reaches zero.

## What Is New in Version 0.1.4

- Theme packs now load even when the installed folder is named `NestBoard-0.1.4`, `cozy-nest-dashboard`, or something else.
- The Control Center can change the dashboard language and active theme.
- TaskNotes and Notion Bases windows mount their real plugin views and can be moved around the dashboard.
- The Canvas window uses Obsidian's native Canvas view and accepts images on the board.
- Timers can operate as either countdowns or stopwatches.
- Every timer offers three layouts: dial, digital display, and a large progress bar.
- Timer controls use icons only and visually adapt to the active theme.
- Timer content responds to the panel size, with dedicated styling for every bundled theme.
- Stardew Cozy includes a custom pixel-art timer frame.
- Completed TaskNotes tasks remain visible with completed styling.
- Scroll restoration, embedded-view cleanup, internal timer cleanup, and partial dashboard refreshes were improved.

### Change the Timer Mode

Use the clock icon button to switch between:

- `Countdown`: starts from the configured duration and counts down to zero.
- `Stopwatch`: starts from zero and counts elapsed time.

The mode changes with one icon-only button. Accessible names remain available to screen readers and tooltips.

### Link a Timer to TaskNotes

Open the timer's three-dot menu and select a TaskNotes task. The panel displays the exact task name. When TaskNotes is available, starting, pausing, and resetting the timer synchronizes the task's time tracking. When a linked countdown reaches zero, NestBoard also marks that task as complete.

### Choose the Timer Layout

The three small buttons at the top switch between:

- Dial.
- Digital display.
- Large progress bar.

Each layout adjusts its typography, depth, borders, colors, and decoration to match the active theme.

### Native Plugin Windows

From `Add window`, you can add:

- `TaskNotes`: mounts a real `.base` view.
- `Notion Bases`: mounts the real base associated with `_database.md`.
- `Canvas board`: uses an Obsidian Canvas and accepts `.canvas` files or images.

If an integration has not been configured in the vault yet, NestBoard shows an action to open or create it instead of leaving an empty window.

## 1. Open the Dashboard

After enabling the plugin, you can open NestBoard in two ways:

- From the left ribbon, using the home icon.
- From the command palette: `Open NestBoard`.

![Dashboard overview](images/01-dashboard-overview-clean.png)

The main screen has three areas:

- Header: dashboard title, saved profiles, and the main menu.
- Windows: movable panels for notes, notebooks, tasks, quick notes, images, and customization.
- Notebooks/notes: vault folders shown as notebook covers or lists.

## 2. Change Language

Open the dashboard's three-dot menu and choose `Settings`. The first option lets you choose:

- `Castellano`
- `English`

![Language selector](images/10-language-setting-closeup.png)

The change applies to the dashboard and the main plugin labels. NestBoard does not translate or modify the content of your notes.

## 3. Main Three-Dot Menu

The three-dot menu keeps secondary actions out of the way until you need them.

![Main menu](images/09-dashboard-menu-closeup.png)

Main options:

- `Add window`: adds a new window to the dashboard.
- `Edit dashboard`: enables the mode for moving and arranging elements.
- `Save board`: saves the current layout as a profile.
- `Rename board`: renames the active profile.
- `Settings`: opens the plugin settings.

When edit mode is active, `Done` appears so you can return to the normal view.

## 4. Dashboard Profiles

Use the profile control in the top-right area to switch between saved dashboards.

![Dashboard profiles](images/04-header-and-profiles.png)

Each profile can have its own window order, title, theme, and visual organization. This is useful for separating spaces like work, study, projects, or a more minimal dashboard.

## 5. Use Notebooks

Notebooks represent real folders in your vault. When you open one, NestBoard shows the notes inside it.

![Notebook detail view](images/05-notebook-detail-clean.png)

Inside a notebook you can:

- Search notes inside that notebook.
- Open a note with one click.
- Create a new note inside that notebook.
- Open or create the notebook hub.
- Drop notes into the inner area to move them to that folder.
- Go back to the previous view with `Back`.

Moving notes asks for confirmation and does not delete files.

## 6. Drag Notes from the Sidebar

You can drag files from Obsidian's file explorer into a notebook or into the inner notebook area.

![Dragging files from the sidebar](images/08-left-sidebar-drag-source-clean.png)

Recommended flow:

1. Find the note or image in the Obsidian file explorer.
2. Drag it onto the notebook.
3. Drop the file.
4. Confirm the move when Obsidian asks.

This moves the note into the notebook folder. It does not delete the note.

## 7. Quick Note

The `Quick note` window is for capturing an idea before deciding where it belongs.

![Quick note](images/06-quick-note.png)

You can:

- Write an optional title.
- Save the note.
- Save a copy.
- Clear the draft.

The text stays as a draft until you turn it into a note.

## 8. Customization

The customization window lets you change the visual style without touching your notes.

![Customization panel](images/07-customization-panel.png)

From there you can:

- Choose visual templates.
- Switch themes such as Blueprint, Claymorphism, Lo-fi, Pastel, Stardew, or Botanical Earth.
- Adjust windows, notes, and board settings from collapsible sections.

Each window also has its own three-dot menu for customizing title, color, or opacity.

## 9. Add Windows

To add a window:

1. Open the dashboard's three-dot menu.
2. Choose `Add window`.
3. Select the content type.
4. Confirm with `Add`.

Common window types:

- Notebooks.
- Real vault note.
- Free collection for dropping content.
- Quick note.
- Tasks.
- Calendar.
- Shortcuts.
- Recent notes.
- Pinned notes.
- Tip pet.

## 10. Note Safety

NestBoard is designed to work with real notes without destructive operations.

- Creating notes uses configured vault folders.
- Moving notes into notebooks uses Obsidian's normal file move system.
- The plugin asks for confirmation before moving files by drag and drop.
- The dashboard does not delete notes as part of its normal actions.
- Removing a dashboard window only removes that panel from the dashboard. It does not delete the original note.

## 11. Usage Tips

- Use different profiles for different contexts.
- Create a hub note for each notebook to collect important links.
- Keep `Quick note` visible if you capture ideas throughout the day.
- Use `Pinned notes` for maps, indexes, or frequent references.
- If the dashboard feels crowded, move secondary actions into the three-dot menu and keep only your daily tools visible.

## 12. Common Issues

If you do not see changes after updating the plugin:

1. Disable and re-enable the plugin.
2. Restart Obsidian.
3. Check that the installed folder is `.obsidian/plugins/nest-board/`.

If notebooks do not appear:

1. Check `Notebook root` in settings.
2. Leave it empty to detect top-level folders.
3. Make sure your vault has folders that contain notes.

If an image or theme does not load:

1. Check that the `assets/` and `themes/` folders are inside the plugin folder.
2. Restart Obsidian.
3. In settings, use `Reload` under `Visual template`.
