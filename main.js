const {
  FuzzySuggestModal,
  ItemView,
  MarkdownRenderer,
  Menu,
  Modal,
  Notice: ObsidianNotice,
  Plugin,
  PluginSettingTab,
  Setting,
  TFile,
  TFolder,
  TextComponent,
  WorkspaceLeaf,
  normalizePath,
  requestUrl,
  setIcon,
} = require("obsidian");

let activeNestBoardPlugin = null;
function getActiveNestBoardPlugin(app) {
  return activeNestBoardPlugin
    || app?.plugins?.getPlugin?.("cozy-nest-dashboard")
    || app?.plugins?.getPlugin?.("nest-board")
    || null;
}
class Notice extends ObsidianNotice {
  constructor(message, timeout) {
    super(activeNestBoardPlugin?.t(message) || message, timeout);
  }
}

const VIEW_TYPE = "nest-board-view";
const LOCALE = "es-AR";
const PANEL_DRAG_TYPE = "application/x-nest-board-panel";
const GALLERY_IMAGE_DRAG_TYPE = "application/x-nest-board-gallery-image";
const INTEGRATION_DRAG_TYPE = "application/x-nest-board-integration";
const MAX_IMPORTED_WEB_IMAGE_BYTES = 25 * 1024 * 1024;
const WEB_IMAGE_MIME_EXTENSIONS = {
  "image/jpeg": "jpg",
  "image/png": "png",
  "image/webp": "webp",
  "image/gif": "gif",
  "image/bmp": "bmp",
  "image/avif": "avif",
};
const THEME_PRESETS = [
  { id: "sunlit", label: "Miel", description: "Madera tibia y luz de tarde.", swatches: ["#f7ecce", "#d78a56", "#8e5636"] },
  { id: "sage", label: "Sage", description: "Verdes suaves y calma de jardín.", swatches: ["#eef1dd", "#8eaa82", "#5d6b4d"] },
  { id: "twilight", label: "Noche", description: "Lámparas cálidas y rincón nocturno.", swatches: ["#273147", "#9f6f52", "#f2d08d"] },
];
// Tamanos para UI general y cuadernos. El orden es chico -> grande para que los
// botones del panel Customization se lean de izquierda a derecha de menor a mayor.
// "tiny" quedo removido (se fusiona en "compact") porque no se diferenciaba del
// "compact" a simple vista.
const SIZE_PRESETS = [
  { id: "compact", label: "Chico" },
  { id: "default", label: "Normal" },
  { id: "comfortable", label: "Grande" },
];
const PANEL_SPACING_PRESETS = [
  { id: "auto", label: "Auto" },
  { id: "spaced", label: "Separadas" },
  { id: "tight", label: "Pegadas" },
];
const PANEL_SPACING_VALUES = {
  spaced: { boardGap: 18, columnGap: 18 },
  tight: { boardGap: 4, columnGap: 4 },
};
// Tamanos de sticky notes: reducido a solo 2 opciones para simplificar.
// Los valores CSS viven en styles.css en los selectores [data-sticky-size].
const STICKER_SIZE_PRESETS = [
  { id: "compact", label: "Chico" },
  { id: "default", label: "Normal" },
];
const NOTEBOOK_STYLE_VARIANTS = [
  { id: "novel", label: "Libro portada" },
  { id: "editorial", label: "Liso con etiqueta" },
  { id: "field", label: "Espiral" },
  { id: "ribbon", label: "Marcador" },
  { id: "journal", label: "Diario" },
  { id: "binder", label: "Archivador" },
  { id: "pocket", label: "Bolsillo" },
  { id: "tabs", label: "Pestanas" },
  { id: "pixel", label: "Pixel" },
  { id: "toybox", label: "Puffy" },
  { id: "codex", label: "Libro oscuro" },
];
const NOTEBOOK_ART_THEME_ASSETS = {
  "botanical-earth": [
    "themes/botanical-earth/assets/botanical-clean-forest.png",
    "themes/botanical-earth/assets/botanical-clean-moss.png",
    "themes/botanical-earth/assets/botanical-clean-bark.png",
    "themes/botanical-earth/assets/botanical-clean-clay.png",
    "themes/botanical-earth/assets/botanical-clean-sage.png",
    "themes/botanical-earth/assets/botanical-clean-night.png",
  ],
  "soft-control-center": [
    "themes/soft-control-center/assets/soft-clean-ivory.png",
    "themes/soft-control-center/assets/soft-clean-sage.png",
    "themes/soft-control-center/assets/soft-clean-blue.png",
    "themes/soft-control-center/assets/soft-clean-clay.png",
  ],
};
const STARDEW_NOTEBOOK_BOOK_COUNT = 8;
const STARDEW_NOTEBOOK_BOOK_OPTIONS = Array.from({ length: STARDEW_NOTEBOOK_BOOK_COUNT }, (_, index) => ({
  id: String(index + 1),
  label: `Libro ${index + 1}`,
}));
const NOTEBOOK_EMOJI_PRESETS = [
  { emoji: "", label: "Sin emoji" },
  { emoji: "🌿", label: "Planta" },
  { emoji: "🪴", label: "Maceta" },
  { emoji: "📚", label: "Lectura" },
  { emoji: "📝", label: "Notas" },
  { emoji: "💡", label: "Ideas" },
  { emoji: "🎨", label: "Arte" },
  { emoji: "🧪", label: "Laboratorio" },
  { emoji: "📁", label: "Archivo" },
  { emoji: "✨", label: "Brillo" },
  { emoji: "🌙", label: "Noche" },
  { emoji: "🍂", label: "Campo" },
  { emoji: "🧸", label: "Toybox" },
  { emoji: "🔖", label: "Marcador" },
];
const THEME_NOTEBOOK_STYLE_DEFAULTS = {
  "lo-fi-cafe": "editorial",
  "notion-minimal": "editorial",
  "studio-minimal": "editorial",
  "botanical-earth": "journal",
  "stardew-valley-cozy": "field",
  "tactile-toybox": "toybox",
  "pastel-kawaii": "toybox",
  "claymorphism-3d": "toybox",
  "soft-control-center": "field",
  "neo-skeuomorphic-dark": "codex",
  "tech-blueprint": "codex",
};
const NOTEBOOK_ART_THEME_STYLES = {
  "lo-fi-cafe": ["editorial"],
  "botanical-earth": ["journal"],
  "minimal-essence": ["novel"],
  "notion-minimal": ["editorial"],
  "studio-minimal": ["editorial"],
  "obsidian-native": ["field"],
  "claymorphism-3d": ["toybox"],
  "tactile-toybox": ["toybox"],
  "pastel-kawaii": ["toybox"],
  "soft-control-center": ["field"],
  "neo-skeuomorphic-dark": ["codex"],
  "tech-blueprint": ["codex"],
  "stardew-harvest": ["pixel"],
};
const DASHBOARD_PROFILE_FALLBACK_LABEL = "Dashboard";
const BLOCK_TYPES = [
  { id: "paragraph", label: "Texto", icon: "type", placeholder: "Escribe algo..." },
  { id: "heading1", label: "Titulo grande", icon: "heading-1", placeholder: "Titulo grande" },
  { id: "heading2", label: "Subtitulo", icon: "heading-2", placeholder: "Subtitulo" },
  { id: "bullet", label: "Lista", icon: "list", placeholder: "Item de lista" },
  { id: "numbered", label: "Lista numerada", icon: "list-ordered", placeholder: "Item numerado" },
  { id: "checklist", label: "Tarea", icon: "check-square", placeholder: "Tarea pendiente" },
  { id: "quote", label: "Cita", icon: "quote", placeholder: "Cita o pensamiento" },
  { id: "callout", label: "Callout", icon: "info", placeholder: "Mensaje destacado" },
  { id: "code", label: "Codigo", icon: "code", placeholder: "// codigo" },
  { id: "divider", label: "Separador", icon: "minus", placeholder: "" },
];
const CALLOUT_VARIANTS = [
  { id: "info", label: "Info", icon: "info" },
  { id: "tip", label: "Tip", icon: "lightbulb" },
  { id: "warn", label: "Aviso", icon: "alert-triangle" },
  { id: "success", label: "Exito", icon: "check-circle" },
];

const RECENT_PANEL_MODES = [
  { id: "recent", label: "Recientes" },
  { id: "favorites", label: "Favoritas" },
];
const PANEL_TITLE_FONT_PRESETS = [
  { id: "auto", label: "Automatica", family: "" },
  { id: "classic-serif", label: "Clasica serif", family: 'Georgia, "Times New Roman", serif' },
  { id: "bookish", label: "Editorial", family: '"Palatino Linotype", "Book Antiqua", Palatino, serif' },
  { id: "classic-sans", label: "Clasica limpia", family: '"Trebuchet MS", "Segoe UI", sans-serif' },
  { id: "soft-modern", label: "Moderna suave", family: '"Segoe UI", "Trebuchet MS", sans-serif' },
  { id: "handwritten-soft", label: "Mano alzada", family: '"Segoe Print", "Comic Sans MS", cursive' },
  { id: "handwritten-notes", label: "Anotacion", family: '"Bradley Hand", "Segoe Print", cursive' },
  { id: "cute-rounded", label: "Cute redondeada", family: '"Comic Sans MS", "Trebuchet MS", cursive' },
  { id: "thick-cozy", label: "Gruesa cozy", family: '"Arial Rounded MT Bold", "Trebuchet MS", sans-serif' },
  { id: "poster-bold", label: "Poster gruesa", family: 'Impact, "Arial Black", sans-serif' },
  { id: "pixel", label: "Pixel / 8-bit", family: '"Lucida Console", "Courier New", monospace' },
];

const CUSTOM_LINK_TYPES = [
  { id: "link", label: "Link" },
  { id: "command", label: "Comando" },
  { id: "note", label: "Nota" },
  { id: "folder", label: "Cuaderno" },
  { id: "raw", label: "Libre" },
];
const CUSTOM_LINK_VARIANTS = [
  { id: "pill", label: "Pastilla" },
  { id: "card", label: "Ficha" },
  { id: "sticky", label: "Sticky" },
];

const NOTEBOOK_PALETTES = [
  { cover: "#efe4cf", cover2: "#e2d2b6", spine: "#91624c", band: "#e9c37f", ink: "#4b3326", page: "#fffdf7" },
  { cover: "#dce8d8", cover2: "#bfd2b9", spine: "#6e8263", band: "#f0da93", ink: "#344127", page: "#fbfff8" },
  { cover: "#dbe1ec", cover2: "#c2cbdb", spine: "#66728d", band: "#f1c8a4", ink: "#2e3750", page: "#f8fbff" },
  { cover: "#ead7ce", cover2: "#d9bcae", spine: "#9b654d", band: "#d8e2a4", ink: "#4d3025", page: "#fffaf8" },
  { cover: "#e4dff0", cover2: "#cbc0de", spine: "#74618f", band: "#f2d48b", ink: "#3b304d", page: "#fcfaff" },
];
const DEFAULT_NOTE_KIND_COLORS = {
  note: "#d9b983",
  canvas: "#8fb4df",
  excalidraw: "#c79adf",
};
const NOTEBOOK_DRAG_TYPE = "application/x-nest-board-notebook";
const PET_TIPS = [
  "Arrastra una nota desde el lateral y soltala sobre un cuaderno para guardarla adentro.",
  "En Cuadernos puedes cambiar entre Estante y Lista segun quieras ver portadas o revisar rapido.",
  "El menu de tres puntos del dashboard guarda las acciones menos frecuentes para despejar la vista.",
  "Usa Quick note cuando quieras capturar una idea sin decidir todavia en que cuaderno va.",
  "En modo editar puedes mover ventanas y acomodar el tablero sin tocar tus notas.",
  "Si una ventana se ve muy fuerte, baja su transparencia desde Personalizar.",
  "El journal de hoy sirve como bandeja de entrada para ordenar lo que aparezca durante el dia.",
  "Las notas fijas son buenas para dejar a mano mapas, listas o archivos que abres todo el tiempo.",
];
const LANGUAGE_OPTIONS = [
  { id: "es", label: "Castellano" },
  { id: "en", label: "English" },
];
const I18N_EN = {
  "Idioma": "Language",
  "Cambia los textos principales del plugin. Castellano mantiene la experiencia actual.": "Changes the main plugin text. Spanish keeps the current experience.",
  "Castellano": "Spanish",
  "Ajustes principales para las acciones, el look del dashboard y la organización de carpetas.": "Main settings for actions, dashboard appearance, and folder organization.",
  "Titulo del dashboard": "Dashboard title",
  "Texto principal que aparece arriba de la vista.": "Main text shown at the top of the view.",
  "Subtitulo": "Subtitle",
  "Pequeña bajada debajo del título.": "Short supporting text under the title.",
  "Imagen del encabezado": "Header image",
  "Ruta opcional dentro del vault. También podés arrastrar una imagen directo sobre el título.": "Optional path inside the vault. You can also drag an image directly onto the title.",
  "Imagen de fondo general": "Board background image",
  "Ruta opcional dentro del vault. Tambien puedes arrastrar una imagen al fondo del dashboard y moverla desde los espacios vacios.": "Optional path inside the vault. You can also drag an image onto the dashboard background and move it from empty spaces.",
  "Carpeta de notas": "Notes folder",
  "Destino por defecto para las notas nuevas.": "Default destination for new notes.",
  "Carpeta de journals": "Journal folder",
  "Se usarán subcarpetas por año dentro de esta ruta.": "Year subfolders will be used inside this path.",
  "Carpeta de tasks": "Tasks folder",
  "Notas que queres tratar como tareas con mas contexto.": "Notes you want to treat as richer tasks.",
  "Raíz de cuadernos": "Notebook root",
  "Opcional. Si la completás, solo se detectan cuadernos dentro de esa carpeta.": "Optional. If filled, only folders inside this folder are detected as notebooks.",
  "Botones personalizados": "Custom buttons",
  "Formato avanzado opcional: Titulo | tipo | forma | destino. Igual podés crearlos más fácil desde el botón + del dashboard.": "Optional advanced format: Title | type | shape | target. You can also create them more easily from the dashboard + button.",
  "Ancho de paneles": "Panel widths",
  "Podés cambiarlos arrastrando los separadores del dashboard. Este botón vuelve al tamaño base.": "You can change them by dragging dashboard splitters. This button restores the base size.",
  "Ventanas del tablero": "Dashboard windows",
  "Puedes agregar, quitar, mover y redimensionar ventanas desde el dashboard. Este boton recompone el layout base.": "You can add, remove, move, and resize windows from the dashboard. This button restores the base layout.",
  "Orden de cuadernos": "Notebook order",
  "Se guarda el orden que armes arrastrando cuadernos en el dashboard.": "The order you create by dragging notebooks in the dashboard is saved.",
  "Semana empieza el lunes": "Week starts on Monday",
  "Cambia el orden de encabezados en el calendario.": "Changes the calendar header order.",
  "Template visual": "Visual template",
  "Pack visual con assets, tokens y estructura exportable para el dashboard.": "Visual pack with assets, tokens, and exportable dashboard structure.",
  "Preset visual": "Visual preset",
  "Paleta base para el dashboard. Puedes combinarla con el template visual activo.": "Base palette for the dashboard. You can combine it with the active visual template.",
  "Color general de ventanas": "Global window color",
  "Dejalo vacio para que las ventanas sigan el color del theme. Cada ventana puede sobrescribirlo desde Editar ventana.": "Leave empty so windows follow the theme color. Each window can override it from Edit window.",
  "Opacidad general de ventanas": "Global window opacity",
  "Las ventanas usan este valor salvo que tengan una opacidad propia.": "Windows use this value unless they have their own opacity.",
  "Color de notas": "Note color",
  "Hex del papel para notas markdown normales.": "Paper hex color for regular Markdown notes.",
  "Color de canvas": "Canvas color",
  "Hex del papel para archivos .canvas.": "Paper hex color for .canvas files.",
  "Color de Excalidraw": "Excalidraw color",
  "Hex del papel para notas Excalidraw.": "Paper hex color for Excalidraw notes.",
  "Prende o apaga la ambientación decorativa del encabezado.": "Turns decorative header ambience on or off.",
  "Nombre de la mascota": "Pet name",
  "Texto mostrado junto a la mascota de consejos.": "Text shown next to the tips pet.",
  "Plantilla de nota": "Note template",
  "Podés usar {{title}} y {{date}}.": "You can use {{title}} and {{date}}.",
  "Plantilla de journal": "Journal template",
  "Podés usar {{date}}.": "You can use {{date}}.",
  "Plantilla de task": "Task template",
  "Cada carpeta de grupo se convierte en un cuaderno. Si definís una raíz, se usan sus subcarpetas directas; si no, se toman las carpetas del nivel principal del vault excepto journal y ocultas.": "Each group folder becomes a notebook. If you set a root, direct subfolders are used; otherwise top-level vault folders are used except journal and hidden folders.",
  "Abrir NestBoard": "Open NestBoard",
  "Crear nota desde NestBoard": "Create note from NestBoard",
  "Abrir journal de hoy desde NestBoard": "Open today's journal from NestBoard",
  "Limpiar": "Clear",
  "Restablecer": "Restore",
  "Resetear ventanas": "Reset windows",
  "Resetear orden": "Reset order",
  "Recargar": "Reload",
  "Seguir theme": "Follow theme",
  "Nuevo grupo": "New group",
  "Nueva nota": "New note",
  "Crear journal de hoy": "Create today's journal",
  "Abrir journal de hoy": "Open today's journal",
  "Editar": "Edit",
  "Listo": "Done",
  "Estante": "Shelf",
  "Lista": "List",
  "Agregar ventana": "Add window",
  "Editar dashboard": "Edit dashboard",
  "Salir de edicion": "Exit edit mode",
  "Guardar tablero": "Save dashboard",
  "Renombrar tablero": "Rename dashboard",
  "Agregar deco": "Add decoration",
  "Fondo header": "Header background",
  "Quitar fondo header": "Remove header background",
  "Quitar fondo base": "Remove board background",
  "Ajustes": "Settings",
  "Personalizar": "Customize",
  "Quitar panel": "Remove panel",
  "Contenido": "Content",
  "Cancelar": "Cancel",
  "Agregar": "Add",
  "Cuadernos": "Notebooks",
  "Calendario": "Calendar",
  "Notas recientes": "Recent notes",
  "Atajos": "Shortcuts",
  "Notas fijas": "Pinned notes",
  "Nota rapida": "Quick note",
  "Pizarra": "Board",
  "Mascota": "Pet",
  "Personalizacion": "Customization",
  "Mapa del vault": "Vault map",
  "Buscador del vault": "Vault search",
  "Modo seguro": "Safe mode",
  "Bloquea acciones que crean, mueven o editan notas. El dashboard sigue pudiendo visualizar todo.": "Blocks actions that create, move, or edit notes. The dashboard can still visualize everything.",
  "Reset seguro del plugin": "Safe plugin reset",
  "Vuelve NestBoard a la configuracion inicial. No borra ni edita notas del vault.": "Returns NestBoard to its initial configuration. It does not delete or edit vault notes.",
  "Restablecer NestBoard": "Reset NestBoard",
  "Solo lectura": "Read-only",
  "Permite escribir": "Writes enabled",
  "Notas": "Notes",
  "Imágenes": "Images",
  "Archivos": "Files",
  "Carpetas": "Folders",
  "Recientes del vault": "Recent vault files",
  "Resultados del vault": "Vault results",
  "Cuadernos activos": "Active notebooks",
  "Buscar en todo el vault...": "Search the whole vault...",
  "Buscar en todo el vault": "Search the whole vault",
  "Mostrar": "Show",
  "Ocultar": "Hide",
  "Raiz del vault": "Vault root",
  "Explora todo el vault sin modificar archivos.": "Explore the whole vault without changing files.",
  "No encontre archivos con esa busqueda.": "I could not find files for that search.",
  "Todavia no hay archivos para mostrar.": "There are no files to show yet.",
  "No encontre archivos recientes.": "I could not find recent files.",
  "Todavia no hay cuadernos activos.": "There are no active notebooks yet.",
  "Cargando vista segura...": "Loading safe view...",
  "No pude renderizar esta nota en modo seguro.": "I could not render this note in safe mode.",
  "Explora todo el vault sin modificar archivos. Escribe para buscar por nombre, ruta o extension.": "Explore the whole vault without changing files. Type to search by name, path, or extension.",
  "Resumen visual de notas, archivos y cuadernos del vault. Solo lectura.": "Visual summary of vault notes, files, and notebooks. Read-only.",
  "Tips de uso": "Usage tips",
  "Consejos rapidos para usar mejor tu dashboard.": "Quick tips to use your dashboard better.",
  "Mascota cozy que muestra consejos para usar mejor el dashboard.": "Cozy pet that shows tips for using the dashboard better.",
  "Ventana libre para soltar notas/carpetas del vault y verlas embebidas.": "Free window for dropping notes/folders from the vault and viewing them embedded.",
  "Muestra una nota real del vault con renderizado Obsidian. Editala inline o abrila en el editor completo. Tip: arrastrar una nota al dashboard crea una ventana asi.": "Shows a real vault note with Obsidian rendering. Edit it inline or open it in the full editor. Tip: dragging a note to the dashboard creates this kind of window.",
  "Vista compacta del graph con las conexiones de tu vault.": "Compact graph view with your vault connections.",
  "Un borrador seguro para escribir ideas rapidas y convertirlas en nota cuando quieras.": "A safe draft for writing quick ideas and turning them into a note later.",
  "Galeria de imagenes de una carpeta del vault. Click en una imagen abre su nota.": "Image gallery from a vault folder. Click an image to open its note.",
  "Calendario mensual con tus journals.": "Monthly calendar with your journals.",
  "Botones personalizados para abrir notas, links o comandos.": "Custom buttons for opening notes, links, or commands.",
  "Atajos rapidos para crear notas y journals.": "Quick actions for creating notes and journals.",
  "Tus cuadernos como portadas tipo libro.": "Your notebooks as book-like covers.",
  "Notas recientemente abiertas.": "Recently opened notes.",
  "Notas fijas embebidas.": "Embedded pinned notes.",
  "Tablero kanban de tasks.": "Kanban board for tasks.",
  "Panel de personalizacion del dashboard.": "Dashboard customization panel.",
  "Resumen seguro del vault con estadisticas, recientes y cuadernos activos.": "Safe vault summary with stats, recent files, and active notebooks.",
  "Crea una ventana libre para soltar contenido de Obsidian adentro, o vuelve a sumar modulos que no esten en pantalla.": "Create a free window to drop Obsidian content into, or add back modules that are not on screen.",
  "Suma ventanas de contenido, herramientas o un navegador web al dashboard.": "Add content windows, tools, or a web browser to the dashboard.",
};
const I18N_EN_EXTRA = {
  "Temporizador": "Timer",
  "Configurar temporizador": "Configure timer",
  "El reloj puede funcionar solo o registrar cada sesion dentro de una tarea de TaskNotes.": "The clock can work on its own or record each session in a TaskNotes task.",
  "Nombre del reloj local": "Local timer name",
  "Si vinculas una tarea, el titulo usara exactamente el nombre de TaskNotes.": "When you link a task, the title will use its exact TaskNotes name.",
  "El titulo sera exactamente el nombre de esta tarea.": "The title will exactly match this task name.",
  "Reloj visual independiente. Puede funcionar solo o registrar el tiempo directamente en una tarea de TaskNotes.": "Independent visual clock. It can work on its own or record time directly in a TaskNotes task.",
  "Tarea de TaskNotes": "TaskNotes task",
  "Sin tarea vinculada": "No linked task",
  "Cargando tareas...": "Loading tasks...",
  "Tipo de reloj": "Clock type",
  "Cuenta regresiva": "Countdown",
  "Cronometro": "Stopwatch",
  "Cuenta regresiva. Cambiar a cronometro": "Countdown. Switch to stopwatch",
  "Cronometro. Cambiar a cuenta regresiva": "Stopwatch. Switch to countdown",
  "Duracion (minutos)": "Duration (minutes)",
  "Estilo visual": "Visual style",
  "Circular": "Circular",
  "Digital": "Digital",
  "Barra": "Bar",
  "Color del reloj": "Clock color",
  "Usar tema": "Use theme",
  "Configurar reloj": "Configure clock",
  "Abrir tarea": "Open task",
  "Reloj local": "Local clock",
  "Reloj personal": "Personal timer",
  "Tiempo para": "Time for",
  "Vista": "View",
  "Aro": "Ring",
  "Iniciar": "Start",
  "Continuar": "Resume",
  "Pausar": "Pause",
  "Reiniciar": "Reset",
  "Repetir": "Repeat",
  "En marcha": "Running",
  "En pausa": "Paused",
  "Completado": "Completed",
  "Listo": "Ready",
  "tiempo completado y tarea marcada como completa.": "time completed and task marked as complete.",
  "tiempo completado, pero no se pudo marcar la tarea como completa.": "time completed, but the task could not be marked as complete.",
  "tiempo completado.": "time completed.",
  "Idioma, temas, fondo y controles esenciales en un solo lugar.": "Language, themes, background, and essential controls in one place.",
  "Temas": "Themes",
  "Elige el aspecto completo del dashboard.": "Choose the dashboard's complete look.",
  "Fondo": "Background",
  "Imagen, color o fondo del tema.": "Use an image, a color, or the theme background.",
  "Apariencia": "Appearance",
  "Color y solidez de las ventanas.": "Window color and opacity.",
  "Color de ventanas": "Window color",
  "Puedes elegir uno o dejar que cada tema use el suyo.": "Choose a color or let each theme use its own.",
  "Usar color del tema": "Use theme color",
  "Solidez de ventanas": "Window opacity",
  "100% es completamente solido; los valores bajos dejan ver el fondo.": "100% is fully solid; lower values let the background show through.",
  "Tema": "Theme",
  "Gradiente": "Gradient",
  "Fondo del tema": "Theme background",
  "Imagen del vault": "Vault image",
  "Arrastra una imagen aqui para usarla como fondo.": "Drop an image here to use it as the background.",
  "Elegir imagen": "Choose image",
  "Volver al tema": "Use theme background",
  "Controles esenciales": "Essential controls",
  "Seguridad y calendario.": "Safety and calendar.",
  "Plugins activos": "Active plugins",
  "Integraciones disponibles en este vault.": "Integrations available in this vault.",
  "No hay integraciones activas para mostrar.": "There are no active integrations to show.",
  "Acciones táctiles, switches útiles e integraciones del vault.": "Quick actions, useful switches, and vault integrations.",
  "Centro de controles": "Control Center",
  "Ventanas": "Windows",
  "Tablero": "Dashboard",
  "Compatibilidad": "Compatibility",
  "Volver": "Back",
  "Expandir buscador del vault": "Expand vault search",
  "Colapsar buscador del vault": "Collapse vault search",
  "Miel": "Honey",
  "Madera tibia y luz de tarde.": "Warm wood and afternoon light.",
  "Verdes suaves y calma de jardín.": "Soft greens and a calm garden feel.",
  "Lámparas cálidas y rincón nocturno.": "Warm lamps and a quiet nighttime corner.",
  "Verde Tierra": "Earthy Green",
  "Verdes botanicos, tierra tostada y superficies solidas con volumen marcado.": "Botanical greens, toasted earth tones, and solid surfaces with pronounced depth.",
  "Volumenes pastel con gradients, squircle y sombras dobles. Superficies blandas sin bordes, inner glow en CTAs.": "Pastel depth with gradients, squircles, and layered shadows. Soft borderless surfaces with inner glow on primary actions.",
  "Cafe editorial: crema, espresso, musgo y papel tostado con calma de playlist lo-fi.": "Editorial café palette: cream, espresso, moss, and toasted paper with a relaxed lo-fi feel.",
  "Editorial monocromo: 1px de borde, cero ruido, decoraciones ocultas. Tipografia limpia y enfoque en el contenido.": "Monochrome editorial style with 1px borders, no visual noise, hidden decorations, clean typography, and content-first focus.",
  "Paleta oscura tactil con acentos cobre. Volumenes neo-skeuomorficos: emboss, deboss, iluminacion zenital y CTA con glow radial.": "Tactile dark palette with copper accents, embossed and debossed depth, top lighting, and radial glow on primary actions.",
  "Dashboard editorial estilo Notion: blanco o negro, aire amplio, bordes casi invisibles y foco en el contenido.": "Notion-inspired editorial dashboard in black or white, with generous space, nearly invisible borders, and content-first focus.",
  "Hereda colores y tipografia del tema activo de Obsidian. Usalo cuando quieras que el dashboard se integre sin friccion.": "Uses the active Obsidian theme's colors and typography for seamless integration.",
  "Lavanda, menta y rosa. Dulce sin ser empalagoso.": "Lavender, mint, and pink. Sweet without feeling overwhelming.",
  "Paneles mate, switches suaves, controles tactiles y sombras internas inspiradas en dashboards de telefono.": "Matte windows, soft switches, tactile controls, and inset shadows inspired by mobile control centers.",
  "Variante otoñal del mundo Stardew: calabaza, trigo y rojo granero.": "An autumn Stardew-inspired palette with pumpkin, wheat, and barn red.",
  "UI de videojuego cozy: marco pixel art fino, fondo plano tibio y cuadernos tipo inventario.": "Cozy game UI with a fine pixel-art frame, warm flat background, and inventory-style notebooks.",
  "Neutros calmados, contraste editorial y una presencia mas profesional.": "Calm neutrals, editorial contrast, and a more professional presence.",
  "Pasteles saturados, volumen blando y un look 3D tactil inspirado en el zip de referencia.": "Saturated pastels, soft depth, and a tactile 3D look inspired by the reference pack.",
  "Azules sobrios, contraste nitido y un aire de estudio tecnico.": "Restrained blues, crisp contrast, and a technical studio feel.",
  "Tu espacio cozy para bajar ideas, mirar el mes y cuidar tu rincón.": "Your cozy space to capture ideas, plan your month, and care for your corner.",
  "Ventana libre": "Freeform window",
  "Navegador": "Browser",
  "Canvas mural": "Canvas board",
  "Notas (bloques)": "Notes (blocks)",
  "Nota del vault": "Vault note",
  "Galería de imágenes": "Image gallery",
  "Galería": "Gallery",
  "Grid de bloques": "Block grid",
  "Idioma del dashboard": "Dashboard language",
  "Cambia toda la interfaz de NestBoard.": "Changes the entire NestBoard interface.",
  "Panel": "Window",
  "Captura": "Capture",
  "Crear": "Create",
  "Abrir hoy": "Open today",
  "Journal hoy": "Today's journal",
  "Mover": "Move",
  "Cerrar edición": "Exit edit mode",
  "Editar tablero": "Edit dashboard",
  "Graph": "Graph",
  "Abrir mapa": "Open graph",
  "Lunes primero": "Monday first",
  "Orden del calendario mensual.": "Monthly calendar order.",
  "Alterna cuadernos entre estante y lista.": "Switches notebooks between shelf and list.",
  "Bloquea crear, mover o editar notas desde el dashboard.": "Blocks creating, moving, or editing notes from the dashboard.",
  "Opacidad": "Opacity",
  "Integraciones": "Integrations",
  "Activo": "Active",
  "Instalado": "Installed",
  "No instalado": "Not installed",
  "Arranque": "Quick start",
  "Botones rápidos para capturar y ordenar el día.": "Quick actions to capture and organize your day.",
  "Crea una nota con título manual.": "Create a note with your own title.",
  "Guarda una nota con fecha y hora para capturar algo al vuelo.": "Save a timestamped note to capture something quickly.",
  "Journal de hoy": "Today's journal",
  "Abrí tu entrada de hoy.": "Open today's entry.",
  "Crea la entrada del día en un click.": "Create today's entry in one click.",
  "Ruta del journal": "Journal path",
  "Mes visible": "Visible month",
  "Template activo": "Active template",
  "Paleta activa": "Active palette",
  "Nuevo botón": "New button",
  "Editar botón": "Edit button",
  "Elegí el nombre, la forma del botón y qué acción querés que ejecute.": "Choose the button name, style, and action.",
  "Nombre": "Name",
  "Mi atajo": "My shortcut",
  "Tipo": "Type",
  "Forma": "Style",
  "Color del texto": "Text color",
  "Destino": "Target",
  "Link": "Link",
  "Comando": "Command",
  "Nota": "Note",
  "Cuaderno": "Notebook",
  "Libre": "Custom",
  "Pastilla": "Pill",
  "Ficha": "Card",
  "Abre un link externo o un URI de Obsidian.": "Opens an external link or an Obsidian URI.",
  "Usa el command id de Obsidian o de otro plugin.": "Use an Obsidian or plugin command ID.",
  "Abre una nota concreta por ruta.": "Opens a specific note by path.",
  "Abre el cuaderno o carpeta como navegador de notas.": "Opens the notebook or folder in the note browser.",
  "Destino libre": "Custom target",
  "Modo avanzado. Si no coincide con otro tipo, intenta abrirlo igual.": "Advanced mode. If it does not match another type, NestBoard will still try to open it.",
  "Eliminar": "Delete",
  "Guardar": "Save",
  "Crear botón": "Create button",
  "Necesito un destino o acción para este botón.": "Enter a target or action for this button.",
  "Editar ventana": "Edit window",
  "Puedes cambiar el nombre, la fuente y el look de esta ventana. Si dejas color u opacidad sin personalizar, siguen el ajuste general.": "Change this window's name, font, and appearance. If color or opacity are not customized, the global settings are used.",
  "Título": "Title",
  "Fuente": "Font",
  "Color del título": "Title color",
  "Elegir color del título": "Choose title color",
  "Color de la ventana": "Window color",
  "Elegir color de la ventana": "Choose window color",
  "Seguir general": "Use global",
  "Usar color general de ventanas": "Use global window color",
  "Transparencia de la ventana": "Window opacity",
  "seguir general": "use global",
  "Ajustar transparencia de la ventana": "Adjust window opacity",
  "Usar transparencia general de ventanas": "Use global window opacity",
  "Ocultar título": "Hide title",
  "Agregar decoración": "Add decoration",
  "Elige una pieza cozy. Después la podrás mover por el tablero mientras el modo edición esté activo.": "Choose a cozy decoration. You can move it around the dashboard while edit mode is active.",
  "Flores": "Flowers",
  "Mariposa": "Butterfly",
  "Osito": "Bear",
  "Abrir hub": "Open hub",
  "Buscar nota": "Search notes",
  "Buscar por nombre, carpeta o texto...": "Search by name, folder, or text...",
  "Cargando notas del cuaderno...": "Loading notebook notes...",
  "Leyendo notas...": "Reading notes...",
  "No encontré notas que coincidan con esa búsqueda.": "No notes match that search.",
  "Este cuaderno todavía está vacío. Podés crear la primera nota desde arriba.": "This notebook is still empty. Create its first note using the button above.",
  "Este cuaderno todavía está vacío. Crea la primera nota desde el Centro de controles o arrástrala desde el lateral.": "This notebook is still empty. Create the first note from the Control Center or drag it in from the sidebar.",
  "Buscar nota del vault...": "Search vault notes...",
  "Buscar imagen del vault...": "Search vault images...",
  "Buscar carpeta del vault...": "Search vault folders...",
  "Modo edición — mové ventanas, soltá imágenes para el fondo": "Edit mode — move windows or drop images onto the background",
  "Modo edicion — movi ventanas, solta imagenes para el fondo": "Edit mode — move windows or drop images onto the background",
  "Opciones del panel": "Window options",
  "Opciones": "Options",
  "Cambiar tamaño de la ventana": "Resize window",
  "Opciones del dashboard": "Dashboard options",
  "Agregar atajo": "Add shortcut",
  "Agregar favorita": "Add favorite",
  "Abrir graph aparte": "Open graph separately",
  "Refrescar graph": "Refresh graph",
  "Cambiar nota": "Change note",
  "Abrir en editor": "Open in editor",
  "Abrir aparte": "Open separately",
  "Abrir grande": "Open full view",
  "Externo": "External",
  "Abrir el navegador en una pestaña grande": "Open the browser in a full tab",
  "Abrir en el navegador externo": "Open in the external browser",
  "Imágenes": "Images",
  "Ver imágenes de la página": "Show images from this page",
  "Imágenes de esta página": "Images on this page",
  "Arrastra una miniatura a otra ventana, o haz click para agregarla al dashboard.": "Drag a thumbnail to another window, or click it to add it to the dashboard.",
  "No encontré imágenes grandes visibles en esta página.": "No large visible images were found on this page.",
  "No pude leer las imágenes de esta página.": "Images from this page could not be read.",
  "No pude descargar esa imagen.": "That image could not be downloaded.",
  "Imagen agregada al dashboard.": "Image added to the dashboard.",
  "Ir": "Go",
  "Direccion web": "Web address",
  "Escribe una direccion, por ejemplo obsidian.md": "Enter an address, for example obsidian.md",
  "Escribe una direccion arriba para comenzar.": "Enter an address above to get started.",
  "Navega por internet desde una ventana del dashboard.": "Browse the web from a dashboard window.",
  "Algunos sitios bloquean la vista integrada. Si una pagina no carga, usa Abrir aparte.": "Some sites block embedded viewing. If a page does not load, use Open separately.",
  "La sesion se guarda en Obsidian. Si Google bloquea el acceso, usa el correo y la contraseña propios del sitio.": "Your session is saved in Obsidian. If Google blocks sign-in, use the site's own email and password instead.",
  "Cargando navegador...": "Loading browser...",
  "No pude abrir el visor web de Obsidian. Activa Web viewer en Ajustes > Plugins principales.": "Obsidian's Web viewer could not be opened. Enable Web viewer in Settings > Core plugins.",
  "Puedes arrastrar imagenes desde el navegador al dashboard, a una ventana libre, a una nota o al Canvas mural.": "You can drag images from the browser to the dashboard, a freeform window, a note, or the canvas board.",
  "Importando imagen web...": "Importing web image...",
  "No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.": "That image could not be downloaded. Try dragging the image itself instead of the page link.",
  "La imagen es demasiado grande para importarla.": "The image is too large to import.",
  "Imagen web importada.": "Web image imported.",
  "Imagen agregada al Canvas.": "Image added to Canvas.",
  "Imagen agregada a Excalidraw.": "Image added to Excalidraw.",
  "Excalidraw todavia esta cargando. Proba soltar la imagen otra vez.": "Excalidraw is still loading. Try dropping the image again.",
  "No pude agregar la imagen a Excalidraw.": "The image could not be added to Excalidraw.",
  "No pude leer ese contenido arrastrado.": "That dragged content could not be read.",
  "No pude leer este Canvas.": "This Canvas could not be read.",
  "Arrastra uno o mas archivos .canvas o imagenes a esta ventana.": "Drag one or more .canvas files or images into this window.",
  "Este mural esta vacio. Arrastra un Canvas o una imagen, o usa Canvas activo.": "This canvas board is empty. Drag in a Canvas or image, or use Active canvas.",
  "La direccion no es valida. Usa una pagina http o https.": "That address is not valid. Use an http or https page.",
  "Navega sitios web desde una ventana del dashboard. Algunos sitios pueden impedir la vista integrada; en ese caso puedes abrirlos aparte.": "Browse websites from a dashboard window. Some sites may block embedded viewing; in that case you can open them separately.",
  "Recargar vista": "Reload view",
  "Elegir carpeta": "Choose folder",
  "Cambiar imagen": "Change image",
  "Abrir imagen": "Open image",
  "Guardar y limpiar": "Save and clear",
  "Guardar copia": "Save a copy",
  "Limpiar borrador": "Clear draft",
  "Crear task": "Create task",
  "Abrir ajustes del modo seguro": "Open safe mode settings",
  "Carpetas del dashboard": "Dashboard folders",
  "Todavía no hay carpetas para mostrar.": "There are no folders to show yet.",
  "Esta carpeta todavía está vacía.": "This folder is still empty.",
  "Buscar dentro del cuaderno...": "Search this notebook...",
  "Arrastra notas para moverlas adentro y arrastra cuadernos para reordenarlos.": "Drag notes into notebooks and drag notebooks to reorder them.",
  "Vista estante": "Shelf view",
  "Vista lista": "List view",
  "Todavía no veo grupos. Crea una carpeta o usa Nuevo grupo y el cuaderno aparece solo.": "No groups yet. Create a folder or use New group and the notebook will appear automatically.",
  "Todavia no veo grupos. Crea una carpeta o usa Nuevo grupo desde el Centro de controles.": "No groups yet. Create a folder or use New group from the Control Center.",
  "Este cuaderno todavia esta vacio. Puedes crear la primera nota desde el Centro de controles o arrastrarla desde el lateral.": "This notebook is still empty. Create the first note from the Control Center or drag it in from the sidebar.",
  "Selecciona al menos un libro.": "Select at least one book.",
  "Elegir estilo de tapa": "Choose cover style",
  "Seguir tema": "Follow theme",
  "Usar el orden automático de tapas": "Use automatic cover order",
  "Elegir color de libro": "Choose book color",
  "Reset libro": "Reset book",
  "Arrastra un libro aquí para crear otro estante.": "Drag a book here to create another shelf.",
  "Click en cualquier día para abrir o crear el journal correspondiente.": "Click any day to open or create its journal entry.",
  "Atajos a lo último que tocaste en tus cuadernos y journal.": "Shortcuts to your latest notebook and journal activity.",
  "Todavía no encontré notas en las carpetas configuradas. Los botones de arriba ya están listos para arrancar.": "No notes were found in the configured folders yet. Use the buttons above to get started.",
  "Vista de notas": "Notes view",
  "Agrega un atajo desde el menú ⋮ del panel.": "Add a shortcut from the window's ⋮ menu.",
  "Arrastra una nota aquí o usa el menú ⋮ para fijar una.": "Drag a note here or pin one from the ⋮ menu.",
  "Arrastra una nota aquí o agrégala desde el menú ⋮ del panel.": "Drag a note here or add one from the window's ⋮ menu.",
  "Cargando nota...": "Loading note...",
  "Título opcional": "Optional title",
  "Título de la nota rápida": "Quick note title",
  "Escribí acá sin pensar demasiado. Se guarda como borrador hasta que lo conviertas en nota.": "Write freely here. It stays as a draft until you turn it into a note.",
  "Borrador de nota rápida": "Quick note draft",
  "Guardar nota": "Save note",
  "Guardar dashboard": "Save dashboard",
  "Guarda este estado completo del tablero con un nombre. Si escribes uno existente, se actualiza.": "Save the complete dashboard state with a name. Enter an existing name to update it.",
  "Colegio": "School",
  "Cambia el nombre del tablero guardado. No modifica las ventanas ni el layout.": "Change the saved dashboard name. This does not change its windows or layout.",
  "Trabajo": "Work",
  "Renombrar": "Rename",
  "Esta ventana está vacía. Arrastra notas, imágenes, canvas o carpetas del vault para agregarlas acá.": "This window is empty. Drag vault notes, images, canvases, or folders here to add them.",
  "Carpeta": "Folder",
  "Abrir": "Open",
  "Cargando contenido...": "Loading content...",
  "Este mural está vacío. Arrastra un canvas desde el lateral o usa Canvas activo.": "This canvas window is empty. Drag a canvas from the sidebar or use Active canvas.",
  "Leyendo estructura del mural...": "Reading canvas structure...",
  "No pude leer este canvas, pero puedes abrirlo igual desde el mural.": "This canvas could not be read, but you can still open it from the window.",
  "No pude previsualizar este canvas.": "This canvas could not be previewed.",
  "Todavía no veo suficientes enlaces entre notas para dibujar un graph útil.": "There are not enough links between notes to draw a useful graph yet.",
  "Esta ventana muestra una nota del vault. Arrastra una nota (.md) dentro del dashboard o elegí una manualmente.": "This window displays a vault note. Drag a note (.md) onto the dashboard or choose one manually.",
  "Elegir nota": "Choose note",
  "Click para abrir en el editor completo": "Click to open in the full editor",
  "Imagen": "Image",
  "La imagen ya no existe o fue movida. Arrastra otra imagen para reemplazarla.": "This image no longer exists or was moved. Drag another image here to replace it.",
  "(sin carpeta)": "(no folder)",
  "Cambiar": "Change",
  "Elegí una carpeta con imágenes": "Choose an image folder",
  "No hay imágenes en esta carpeta": "There are no images in this folder",
  "Tipo de bloque": "Block type",
  "Agregar bloque": "Add block",
  "+ Agregar bloque": "+ Add block",
  "Texto": "Text",
  "Escribe algo...": "Write something...",
  "Título grande": "Large heading",
  "Subtítulo": "Subheading",
  "Lista numerada": "Numbered list",
  "Item de lista": "List item",
  "Item numerado": "Numbered item",
  "Tarea": "Task",
  "Tarea pendiente": "Pending task",
  "Cita": "Quote",
  "Cita o pensamiento": "Quote or thought",
  "Mensaje destacado": "Highlighted message",
  "Código": "Code",
  "Separador": "Divider",
  "Aviso": "Warning",
  "Éxito": "Success",
  "Abrir TaskNotes": "Open TaskNotes",
  "Abrir Notion Bases": "Open Notion Bases",
  "Todavía no veo tasks abiertas. Usa el + para crear la primera.": "There are no open tasks yet. Use + to create the first one.",
  "No pude cargar las tasks del vault en este momento.": "Vault tasks could not be loaded right now.",
  "Checkboxes reales de Obsidian para marcar y abrir lo pendiente sin salir del dashboard.": "Real Obsidian checkboxes for completing and opening tasks without leaving the dashboard.",
  "No encontré tareas pendientes con checkbox en tus notas.": "No unchecked tasks were found in your notes.",
  "No pude cargar las tareas del vault en este momento.": "Vault tasks could not be loaded right now.",
  "Monta una vista real de TaskNotes. También puedes arrastrar cualquiera de sus archivos .base al tablero.": "Embeds a real TaskNotes view. You can also drag any of its .base files onto the dashboard.",
  "Monta una base real de Notion Bases. También puedes arrastrar su archivo _database.md al tablero.": "Embeds a real Notion Bases database. You can also drag its _database.md file onto the dashboard.",
  "Switches, sliders, acciones táctiles y estado de plugins populares.": "Switches, sliders, quick actions, and the status of popular plugins.",
  "Consejo extra de la mascota": "Another tip from your pet",
  "Color y transparencia": "Color and opacity",
  "Color general": "Global color",
  "Color general de ventanas en hexadecimal": "Global window color in hexadecimal",
  "Opacidad general": "Global opacity",
  "Reset": "Reset",
  "Fondo de notas embebidas": "Embedded note background",
  "Fondo del tablero": "Dashboard background",
  "Color inicial": "Start color",
  "Color final": "End color",
  "Color": "Color",
  "Escribí aquí... se guarda automáticamente.": "Write here... it saves automatically.",
  "Ángulo": "Angle",
  "Arrastra una imagen al tablero en modo edición para usarla, o configura la ruta en Ajustes.": "Drag an image onto the dashboard in edit mode, or set its path in Settings.",
  "Usa el fondo que defina el theme activo (si no trae, usa el color del tablero).": "Use the active theme's background. If it has none, use the dashboard color.",
  "Herramientas": "Tools",
  "Recargar templates": "Reload templates",
  "Abrir ajustes": "Open settings",
  "En ajustes puedes cambiar nombre del dashboard, carpetas, plantillas, semana inicial, nombre de la mascota y grupos. Los packs nuevos aparecen al recargarlos.": "In Settings you can change the dashboard name, folders, templates, first day of the week, pet name, and groups. Reload to see newly added packs.",
  "Chico": "Small",
  "Normal": "Medium",
  "Grande": "Large",
  "Separadas": "Spaced",
  "Pegadas": "Tight",
  "Libro portada": "Cover book",
  "Liso con etiqueta": "Label cover",
  "Espiral": "Spiral",
  "Marcador": "Bookmark",
  "Diario": "Journal",
  "Archivador": "Binder",
  "Bolsillo": "Pocket",
  "Pestañas": "Tabs",
  "Libro oscuro": "Dark book",
  "Sin emoji": "No emoji",
  "Maceta": "Potted plant",
  "Lectura": "Reading",
  "Ideas": "Ideas",
  "Arte": "Art",
  "Laboratorio": "Lab",
  "Brillo": "Sparkle",
  "Noche": "Night",
  "Campo": "Field",
  "Automática": "Automatic",
  "Clásica serif": "Classic serif",
  "Clásica limpia": "Classic sans",
  "Moderna suave": "Soft modern",
  "Mano alzada": "Handwritten",
  "Anotación": "Notes handwriting",
  "Cute redondeada": "Cute rounded",
  "Gruesa cozy": "Cozy bold",
  "Poster gruesa": "Bold poster",
  "Recientes": "Recent",
  "Favoritas": "Favorites",
  "No pude leer esa nota arrastrada desde el lateral.": "That note could not be read from the sidebar drag.",
  "Arrastra una imagen del vault para usarla como fondo.": "Drag a vault image here to use it as the background.",
  "Arrastra una nota, una vista de TaskNotes, una base de Notion, una imagen o una carpeta.": "Drag a note, TaskNotes view, Notion base, image, or folder.",
  "La nota todavía está cargando. Probá soltar la imagen otra vez.": "The note is still loading. Try dropping the image again.",
  "No pude ubicar el punto de inserción dentro de la nota.": "The insertion point inside the note could not be found.",
  "No pude leer la imagen de la galería.": "The gallery image could not be read.",
  "Arrastra una imagen del vault para reemplazar esta ventana.": "Drag a vault image here to replace this window.",
  "No pude actualizar esa tarea.": "That task could not be updated.",
  "Reset cancelado. No se modificó nada.": "Reset canceled. Nothing was changed.",
  "Dashboard restablecido. Tus notas no fueron modificadas.": "Dashboard reset. Your notes were not changed.",
  "No encontré ese tablero guardado.": "That saved dashboard could not be found.",
  "Ya existe otro tablero con ese nombre.": "Another dashboard already has that name.",
  "No encontré ese dashboard guardado.": "That saved dashboard could not be found.",
  "Esa ventana ya existe en el tablero.": "That window is already on the dashboard.",
  "No hay espacio libre ahí para crear esa ventana.": "There is no free space there for this window.",
  "Ese contenido ya estaba dentro de la ventana.": "That content is already in the window.",
  "Contenido agregado a la ventana.": "Content added to the window.",
  "Abre una nota, imagen o canvas y después usa Activo.": "Open a note, image, or canvas, then use Active.",
  "Esta ventana mural solo acepta archivos .canvas.": "This canvas window only accepts .canvas files.",
  "Necesitas al menos un estante para mostrar los cuadernos.": "You need at least one shelf to display notebooks.",
  "Necesito una imagen del vault para usarla como fondo.": "Choose a vault image to use as the background.",
  "Fondo del encabezado actualizado.": "Header background updated.",
  "Necesito una imagen del vault para usarla como fondo general.": "Choose a vault image to use as the dashboard background.",
  "Fondo general actualizado.": "Dashboard background updated.",
  "No pude abrir el graph nativo en esta versión de Obsidian.": "The native graph could not be opened in this version of Obsidian.",
  "No encontré notas nuevas para fijar.": "No new notes were found to pin.",
  "No pude fijar esa nota.": "That note could not be pinned.",
  "Nota fijada.": "Note pinned.",
  "Esas notas ya estaban dentro de ese cuaderno o no eran archivos movibles.": "Those notes are already in that notebook or cannot be moved.",
  "Movimiento cancelado. No se modificó ninguna nota.": "Move canceled. No notes were changed.",
  "Esas notas ya estaban dentro de ese cuaderno.": "Those notes are already in that notebook.",
  "No pude mover la nota al cuaderno.": "The note could not be moved to the notebook.",
  "Fijar nota": "Pin note",
  "Fijar": "Pin",
  "> Nota vacía.": "> Empty note.",
  "Pega la ruta de una nota markdown. Si dejas el valor sugerido, se fija la nota actual.": "Paste the path of a Markdown note. Keep the suggested value to pin the current note.",
  "Necesito una ruta de nota para fijarla.": "Enter a note path to pin it.",
  "Necesito la ruta de una nota markdown existente.": "Enter the path of an existing Markdown note.",
  "Esa nota ya está fijada.": "That note is already pinned.",
  "No pude renderizar esta nota fija.": "This pinned note could not be rendered.",
  "No pude abrir ese atajo.": "That shortcut could not be opened.",
  "No encontré la nota de esa tarea.": "The note for that task could not be found.",
  "Ya existe un archivo con ese nombre.": "A file with that name already exists.",
  "Quick note creada.": "Quick note created.",
  "La nota rápida está vacía.": "The quick note is empty.",
  "Borrador limpio.": "Draft cleared.",
  "Nueva task": "New task",
  "Task importante": "Important task",
  "Se crea como una nota dentro de la carpeta de tasks para que puedas sumarle contexto.": "Creates a note in the tasks folder so you can add more context.",
  "Se crea una carpeta nueva y el cuaderno aparece solo en el dashboard.": "Creates a new folder and automatically adds its notebook to the dashboard.",
  "Crear grupo": "Create group",
  "Elegí un título para la nota. Si ya existe, se crea una copia numerada.": "Choose a note title. If it already exists, a numbered copy is created.",
  "Nueva idea": "New idea",
  "Proyectos": "Projects",
  "Aprendizaje": "Learning",
  "Capturas, bocetos y conceptos que todavía están creciendo.": "Captures, sketches, and ideas that are still taking shape.",
  "Espacio para tareas activas, avances y próximos pasos.": "Space for active tasks, progress, and next steps.",
  "Clases, resúmenes, lecturas y material para estudiar.": "Classes, summaries, reading, and study material.",
  "La nota de esa task ya no existe.": "The note for that task no longer exists.",
  "La nota de esa tarea ya no existe.": "The note for that task no longer exists.",
  "No pude encontrar esa tarea en la nota.": "That task could not be found in the note.",
  "Notas/mi-nota.md": "Notes/my-note.md",
  "Assets/fondo-dashboard.png": "Assets/dashboard-background.png",
  "Arrastra una nota desde el lateral y soltala sobre un cuaderno para guardarla adentro.": "Drag a note from the sidebar onto a notebook to move it there.",
  "En Cuadernos puedes cambiar entre Estante y Lista segun quieras ver portadas o revisar rapido.": "In Notebooks, switch between Shelf and List depending on how you want to browse.",
  "El menu de tres puntos del dashboard guarda las acciones menos frecuentes para despejar la vista.": "The dashboard's three-dot menu keeps less common actions out of the way.",
  "Usa Quick note cuando quieras capturar una idea sin decidir todavia en que cuaderno va.": "Use Quick note to capture an idea before deciding which notebook it belongs in.",
  "En modo editar puedes mover ventanas y acomodar el tablero sin tocar tus notas.": "In edit mode, move windows and arrange the dashboard without changing your notes.",
  "Si una ventana se ve muy fuerte, baja su transparencia desde Personalizar.": "If a window looks too strong, lower its opacity in Customize.",
  "El journal de hoy sirve como bandeja de entrada para ordenar lo que aparezca durante el dia.": "Today's journal works as an inbox for anything that comes up during the day.",
  "Las notas fijas son buenas para dejar a mano mapas, listas o archivos que abres todo el tiempo.": "Pinned notes keep frequently used maps, lists, and files within reach.",
  "Todavía no hay tips cargados.": "There are no tips yet.",
  "Línea": "Line",
  "Marcar": "Complete",
  "También puedes soltar notas aquí.": "You can also drop notes here.",
  "Activo.": "Active.",
  "No activo.": "Inactive.",
  "No disponible.": "Unavailable.",
  "Planta": "Plant",
  "Archivo": "File",
  "archivo": "file",
  "Atajo": "Shortcut",
  "Tareas": "Tasks",
  "Dejar vacío para todo el vault": "Leave empty to use the whole vault",
  "Activo · arrastra al tablero": "Active · drag onto dashboard",
  "No activo": "Inactive",
  "Todavía no hay texto visible para esta nota.": "There is no visible text in this note yet.",
  "Este cuaderno todavía está vacío. Puedes crear la primera nota o arrastrarla desde el lateral.": "This notebook is still empty. Create the first note or drag one in from the sidebar.",
  "Haz click en uno o varios libros. Con Shift puedes seleccionar varios seguidos.": "Click one or more books. Hold Shift to select a range.",
  "Usar tapa automática": "Use automatic cover",
  "Emoji para la tapa del libro": "Book cover emoji",
  "Todavía no hay notas favoritas. Agrégalas desde el menú del panel o desde Notas fijas.": "There are no favorite notes yet. Add them from the window menu or Pinned notes.",
  "Todavía no encontré notas en las carpetas configuradas.": "No notes were found in the configured folders yet.",
  "Borrador guardado automáticamente.": "Draft saved automatically.",
  "Escribí una idea y queda guardada como borrador.": "Write an idea and it will be saved as a draft.",
  "Guardando borrador...": "Saving draft...",
  "Borrador vacío.": "Empty draft.",
  "Arrastra notas, canvas, imágenes o carpetas del vault para construir esta ventana como quieras.": "Drag vault notes, canvases, images, or folders here to build this window your way.",
  "Quitar": "Remove",
  "Carpeta vacía. Sirve igual para reservar un lugar del tablero y soltar contenido después.": "Empty folder. It can still reserve a place on the dashboard for content you add later.",
  "Arrastra archivos .canvas o imagenes para usarlos como piezas del mural. Si sueltas una imagen sobre un Canvas, se agrega dentro de ese archivo.": "Drag .canvas files or images here as board pieces. Drop an image onto a Canvas to add it inside that file.",
  "Canvas activo": "Active canvas",
  "Agregar Canvas activo": "Add active Canvas",
  "Abrir Canvas aparte": "Open Canvas separately",
  "Quitar Canvas de la ventana": "Remove Canvas from window",
  "Nombre del mural": "Canvas board name",
  "Canvas vacío. Puedes usarlo como base del tablero.": "Empty canvas. You can use it as the foundation of the board.",
  "No pude leer esta nota.": "This note could not be read.",
  "No pude montar el graph nativo en este panel. Te dejo una vista simple como respaldo.": "The native graph could not be embedded in this window. A simplified fallback is shown instead.",
  "No se pudo montar la vista nativa.": "The native view could not be embedded.",
  "Nota markdown": "Markdown note",
  "Embed de nota": "Note embed",
  "No encontré una vista .base de TaskNotes. Abrí TaskNotes una vez para crear sus vistas predeterminadas.": "No TaskNotes .base view was found. Open TaskNotes once to create its default views.",
  "Todavía no hay una base de Notion Bases. Crea o abre una y después arrastra su _database.md al tablero.": "There is no Notion Bases database yet. Create or open one, then drag its _database.md file onto the dashboard.",
  "Paleta base": "Base palette",
  "Color del panel": "Window color",
  "Arrastra uno o más archivos .canvas a esta ventana.": "Drag one or more .canvas files into this window.",
  "No encontré contenido válido para soltar en esta ventana.": "No valid content was found to drop into this window.",
  "tu próxima tarea": "your next task",
  "guía": "guide",
  "Capturas": "Captures",
  "Próximos pasos": "Next steps",
  "Tip: crea el journal de hoy y úsalo como bandeja de entrada para ordenar después.": "Tip: create today's journal and use it as an inbox to organize later.",
  "Tip: cuando no hay pendientes, fija una nota clave para tenerla siempre a mano.": "Tip: when nothing is pending, pin a key note to keep it within reach.",
  "Tip: abre o crea el journal de hoy y déjalo como punto de partida.": "Tip: open or create today's journal and use it as your starting point.",
  "Tip: usa el journal de hoy como base y reparte después cada idea en su cuaderno.": "Tip: use today's journal as a base, then move each idea to its notebook.",
  "Tip: crea el journal de hoy para dejar una bandeja de entrada ordenada.": "Tip: create today's journal to keep an organized inbox.",
  "Hoy": "Today",
  "Compatible con tareas Markdown y queries del plugin Tasks.": "Works with Markdown tasks and Tasks plugin queries.",
  "Arrastralo al tablero para montar una base como ventana nativa.": "Drag it onto the dashboard to embed the database as a native window.",
  "Arrastralo al tablero para montar la vista de tareas como ventana nativa.": "Drag it onto the dashboard to embed the task view as a native window.",
  "Ideal para paneles con queries y tablas dinamicas.": "Ideal for windows with queries and dynamic tables.",
  "Complementa el calendario de journals de NestBoard.": "Complements NestBoard's journal calendar.",
  "NestBoard puede montar boards markdown en ventanas libres.": "NestBoard can embed Markdown boards in freeform windows.",
  "Las tablas Markdown renderizadas se pueden estilizar dentro del dashboard.": "Rendered Markdown tables can be styled inside the dashboard.",
  "Usable desde botones de comando y flujos de creacion.": "Available from command buttons and creation workflows.",
  "Buen candidato para botones de captura personalizados.": "A good fit for custom capture buttons.",
  "NestBoard detecta notas Excalidraw como material visual.": "NestBoard detects Excalidraw notes as visual content.",
  "Puede convivir con los tokens visuales del dashboard.": "Works alongside the dashboard's visual tokens.",
  "Canvas de Obsidian. Click para abrirlo.": "Obsidian canvas. Click to open it.",
  "Graph nativo de Obsidian embebido dentro del dashboard.": "Native Obsidian graph embedded in the dashboard.",
  "No pude montar el graph nativo en esta version de Obsidian. Te dejo una vista simple como respaldo.": "The native Obsidian graph could not be embedded. A simplified fallback is shown instead.",
  "modificar el vault": "modify the vault",
  "agregar esta imagen a la nota": "add this image to the note",
  "editar esta nota": "edit this note",
  "mover notas a un cuaderno": "move notes to a notebook",
  "crear una carpeta de grupo": "create a group folder",
  "crear una nota": "create a note",
  "crear una quick note": "create a quick note",
  "guardar este borrador como nota": "save this draft as a note",
  "crear una task": "create a task",
  "crear el journal": "create the journal entry",
  "editar el estado de una tarea": "change a task's status",
  "crear el hub del cuaderno": "create the notebook hub",
  "Restablecer NestBoard?\n\nEsto solo borra la configuración del plugin: ventanas, dashboards guardados, estilos y ajustes. No borra ni modifica notas del vault.": "Reset NestBoard?\n\nThis only clears plugin settings: windows, saved dashboards, styles, and preferences. It does not delete or modify vault notes.",
};
const I18N_EN_RULES = [
  [/^(\d+) resultado(s?) para "([\s\S]*)"\.$/u, (_match, count, plural, query) => `${count} result${plural} for "${query}".`],
  [/^(\d+) elemento(s?) dentro del cuaderno\.$/u, (_match, count, plural) => `${count} item${plural} in this notebook.`],
  [/^Abrir dashboard ([\s\S]+)\. Click derecho para renombrar\.$/u, (_match, name) => `Open ${name} dashboard. Right-click to rename.`],
  [/^Buscar dentro de ([\s\S]+)$/u, (_match, name) => `Search in ${name}`],
  [/^General \((\d+)%\)$/u, (_match, value) => `Global (${value}%)`],
  [/^Ventana creada: ([\s\S]+)$/u, (_match, name) => `Window created: ${name}`],
  [/^Galer[ií]a creada: ([\s\S]+)$/u, (_match, name) => `Gallery created: ${name}`],
  [/^Imagen agregada: ([\s\S]+)$/u, (_match, name) => `Image added: ${name}`],
  [/^Imagen agregada a ([\s\S]+)\.$/u, (_match, name) => `Image added to ${name}.`],
  [/^Imagen reemplazada: ([\s\S]+)$/u, (_match, name) => `Image replaced: ${name}`],
  [/^Dashboard actualizado: ([\s\S]+)$/u, (_match, name) => `Dashboard updated: ${name}`],
  [/^Dashboard guardado: ([\s\S]+)$/u, (_match, name) => `Dashboard saved: ${name}`],
  [/^Tablero renombrado: ([\s\S]+)$/u, (_match, name) => `Dashboard renamed: ${name}`],
  [/^Dashboard activo: ([\s\S]+)$/u, (_match, name) => `Active dashboard: ${name}`],
  [/^(\d+) elementos agregados a la ventana\.$/u, (_match, count) => `${count} items added to the window.`],
  [/^(\d+) notas fijadas\.$/u, (_match, count) => `${count} notes pinned.`],
  [/^Nota movida a ([\s\S]+)\.$/u, (_match, name) => `Note moved to ${name}.`],
  [/^(\d+) notas movidas a ([\s\S]+)\.$/u, (_match, count, name) => `${count} notes moved to ${name}.`],
  [/^Nota fijada: ([\s\S]+)$/u, (_match, name) => `Note pinned: ${name}`],
  [/^No pude ejecutar el comando: ([\s\S]+)$/u, (_match, name) => `Could not run command: ${name}`],
  [/^Ese grupo ya existe: ([\s\S]+)$/u, (_match, name) => `That group already exists: ${name}`],
  [/^Grupo creado: ([\s\S]+)$/u, (_match, name) => `Group created: ${name}`],
  [/^Nota creada: ([\s\S]+)$/u, (_match, name) => `Note created: ${name}`],
  [/^Nota guardada: ([\s\S]+)$/u, (_match, name) => `Note saved: ${name}`],
  [/^Task creada: ([\s\S]+)$/u, (_match, name) => `Task created: ${name}`],
  [/^Journal listo para ([\s\S]+)\.$/u, (_match, date) => `Journal ready for ${date}.`],
  [/^Hub creado para ([\s\S]+)\.$/u, (_match, name) => `Hub created for ${name}.`],
  [/^(\d+) archivo(s?)$/u, (_match, count, plural) => `${count} file${plural}`],
  [/^(\d+) nota(s?)$/u, (_match, count, plural) => `${count} note${plural}`],
  [/^(\d+) elemento(s?) dentro del cuaderno\. Tambi[eé]n puedes soltar notas aqu[ií]\.$/u, (_match, count, plural) => `${count} item${plural} in this notebook. You can also drop notes here.`],
  [/^[UÚ]ltimo archivo: ([\s\S]+)\. Puedes seguir arrastrando notas dentro para usar esta ventana como colecci[oó]n\.$/u, (_match, name) => `Latest file: ${name}. Keep dragging notes here to use this window as a collection.`],
  [/^Archivo ([\s\S]+)\. Haz click en Abrir para verlo completo en Obsidian\.$/u, (_match, type) => `${type} file. Click Open to view it in Obsidian.`],
  [/^Canvas de Obsidian\. Haz click en Abrir para verlo completo\.$/u, () => "Obsidian canvas. Click Open to view it in full."],
  [/^([\s\S]+) del vault$/u, (_match, type) => `${type} vault file`],
  [/^Imagen ([\s\S]*) dentro de ([\s\S]+)\.$/u, (_match, extension, folder) => `Image ${extension} in ${folder}.`],
  [/^Archivo ([\s\S]*) dentro de ([\s\S]+)\.$/u, (_match, extension, folder) => `File ${extension} in ${folder}.`],
  [/^Abrir ([\s\S]+)$/u, (_match, name) => `Open ${name}`],
  [/^La ruta ([\s\S]+) ya existe y no es una carpeta\.$/u, (_match, path) => `The path ${path} already exists and is not a folder.`],
  [/^([\s\S]+) no est[aá] activo\. Act[ií]valo en Plugins de la comunidad y recarga esta ventana\.$/u, (_match, name) => `${name} is inactive. Enable it under Community plugins and reload this window.`],
  [/^No pude montar ([\s\S]+) dentro del dashboard\. Usa Abrir aparte desde el men[uú] de la ventana\.$/u, (_match, name) => `${name} could not be embedded in the dashboard. Use Open separately from the window menu.`],
  [/^Marcar ([\s\S]+)$/u, (_match, name) => `Complete ${name}`],
  [/^Arrastrar ([\s\S]+)$/u, (_match, name) => `Drag ${name}`],
  [/^Canvas con (\d+) nodos? y (\d+) conexion(?:es)?\.$/u, (_match, nodes, edges) => `Canvas with ${nodes} node${Number(nodes) === 1 ? "" : "s"} and ${edges} connection${Number(edges) === 1 ? "" : "s"}.`],
  [/^(\d+) libro(s?) seleccionado(s?)$/u, (_match, count, plural) => `${count} book${plural} selected`],
  [/^Nueva nota para ([\s\S]+)$/u, (_match, name) => `New note for ${name}`],
  [/^Grupo (\d+)$/u, (_match, number) => `Group ${number}`],
  [/^Nota rapida ([\s\S]+)$/u, (_match, suffix) => `Quick note ${suffix}`],
  [/^([\s\S]+)\nArrastra para agregarla al tablero o a una nota\.$/u, (_match, path) => `${path}\nDrag to add it to the dashboard or a note.`],
  [/^L[ií]nea (\d+)$/u, (_match, line) => `Line ${line}`],
  [/^([\s\S]+) no pudo leer las tareas ahora mismo\.$/u, (_match, name) => `${name} could not read tasks right now.`],
  [/^Tip: abre la tarea "([\s\S]+)" desde Pizarra para seguir el hilo sin buscarla a mano\.$/u, (_match, name) => `Tip: open "${name}" from Board to continue without searching for it.`],
  [/^Tip: tienes una tarea visible aca\. Abrela desde el dashboard: ([\s\S]+)\.$/u, (_match, name) => `Tip: you have a visible task. Open it from the dashboard: ${name}.`],
  [/^Tip: hay (\d+) tareas en la pizarra\. La primera para revisar es: ([\s\S]+)\.$/u, (_match, count, name) => `Tip: there are ${count} tasks on the board. Review this one first: ${name}.`],
  [/^Modo seguro activo: no voy a ([\s\S]+)\. Desactivalo en ajustes si queres permitir escrituras\.$/u, (_match, action) => `Safe mode is active: ${action} is blocked. Disable it in Settings to allow changes.`],
  [/^Mover ([\s\S]+) a "([\s\S]+)"\?\n\nEsto no borra notas, solo cambia su carpeta dentro del vault\.$/u, (_match, count, name) => `Move ${count} to "${name}"?\n\nThis does not delete notes; it only changes their folder in the vault.`],
];
function normalizeTranslationKey(value) {
  return String(value || "").normalize("NFD").replace(/\p{M}/gu, "");
}
const I18N_EN_NORMALIZED = Object.fromEntries(
  Object.entries({ ...I18N_EN, ...I18N_EN_EXTRA }).map(([key, value]) => [normalizeTranslationKey(key), value]),
);
const DECORATION_LIBRARY = [
  { id: "flower", label: "Flores", asset: "deco-flower.svg", width: 108, height: 108 },
  { id: "plant", label: "Planta", asset: "deco-plant.svg", width: 126, height: 126 },
  { id: "butterfly", label: "Mariposa", asset: "deco-butterfly.svg", width: 118, height: 88 },
  { id: "bear", label: "Osito", asset: "deco-bear.svg", width: 112, height: 112 },
  { id: "sparkles", label: "Cozy", asset: "deco-sparkles.svg", width: 126, height: 82 },
];
const BUILTIN_THEME_PACKS = [];
const HIDDEN_THEME_PACK_IDS = new Set([
  "cozy-classic",
  "minimal-essence",
  "obsidian-native",
  "stardew-harvest",
  "stardew-pixel",
  "test",
]);
const HIDDEN_THEME_PACK_FOLDERS = new Set([
  "_shared",
  "2",
  "cozy-classic",
  "minimal-essence",
  "obsidian-native",
  "stardew-harvest",
  "stardew-pixel",
  "test",
  "test2",
]);
const LEGACY_THEME_PACK_MIGRATIONS = {
  "cozy-classic": "botanical-earth",
  "stardew-pixel": "botanical-earth",
};
const PANEL_CATALOG = [
  { type: "calendar", label: "Calendario", defaultColumn: "left", defaultHeight: 420, singleton: true, addable: true },
  { type: "shortcuts", label: "Atajos", defaultColumn: "left", defaultHeight: 280, singleton: true, addable: true },
  { type: "quick_actions", label: "Arranque", defaultColumn: "left", defaultHeight: 320, singleton: true, addable: false, deprecated: true },
  { type: "control_center", label: "Centro de controles", defaultColumn: "left", defaultHeight: 720, singleton: true, addable: true },
  { type: "notebooks", label: "Cuadernos", defaultColumn: "center", defaultHeight: 760, singleton: true, addable: true },
  { type: "vault_map", label: "Mapa del vault", defaultColumn: "center", defaultHeight: 420, singleton: true, addable: true },
  { type: "recent", label: "Notas recientes", defaultColumn: "center", defaultHeight: 320, singleton: true, addable: true },
  { type: "pinned", label: "Notas fijas", defaultColumn: "right", defaultHeight: 320, singleton: true, addable: true },
  { type: "tasks", label: "Tasks", defaultColumn: "right", defaultHeight: 500, singleton: true, addable: true },
  { type: "tasknotes", label: "TaskNotes", defaultColumn: "center", defaultHeight: 560, singleton: false, addable: true },
  { type: "timer", label: "Temporizador", defaultColumn: "center", defaultHeight: 264, singleton: false, addable: true },
  { type: "notion_bases", label: "Notion Bases", defaultColumn: "center", defaultHeight: 560, singleton: false, addable: true },
  { type: "pet", label: "Mascota", defaultColumn: "right", defaultHeight: 420, singleton: true, addable: true },
  { type: "customization", label: "Personalizacion", defaultColumn: "right", defaultHeight: 320, singleton: true, addable: false, deprecated: true },
  { type: "collection", label: "Ventana libre", defaultColumn: "center", defaultHeight: 360, singleton: false, addable: true },
  { type: "browser", label: "Navegador", defaultColumn: "center", defaultHeight: 560, singleton: false, addable: true },
  { type: "quick_note_draft", label: "Nota rapida", defaultColumn: "center", defaultHeight: 320, singleton: false, addable: true },
  { type: "canvas_board", label: "Canvas mural", defaultColumn: "center", defaultHeight: 460, singleton: false, addable: false },
  { type: "graph", label: "Graph", defaultColumn: "center", defaultHeight: 420, singleton: false, addable: true },
  { type: "notes_blocks", label: "Notas (bloques)", defaultColumn: "center", defaultHeight: 420, singleton: false, addable: false, deprecated: true },
  { type: "vault_note", label: "Nota del vault", defaultColumn: "center", defaultHeight: 360, singleton: false, addable: true },
  { type: "image_gallery", label: "Galeria de imagenes", defaultColumn: "center", defaultHeight: 320, singleton: false, addable: true },
  { type: "image_frame", label: "Imagen", defaultColumn: "center", defaultHeight: 320, singleton: false, addable: false },
  { type: "cozy_grid", label: "Grid de bloques", defaultColumn: "center", defaultHeight: 480, singleton: false, addable: false, deprecated: true },
];
const DEFAULT_PANEL_LAYOUT = [
  { id: "panel-calendar", type: "calendar", column: "left", height: 420 },
  { id: "panel-control-center", type: "control_center", column: "left", height: 420 },
  { id: "panel-shortcuts", type: "shortcuts", column: "left", height: 280 },
  { id: "panel-notebooks", type: "notebooks", column: "center", height: 760 },
  { id: "panel-pinned", type: "pinned", column: "right", height: 320 },
  { id: "panel-tasks", type: "tasks", column: "right", height: 500 },
];
const DEFAULT_PANEL_COLUMNS = [
  { id: "left", width: 248 },
  { id: "center", width: 760 },
  { id: "right", width: 300 },
];
const PANEL_GRID_COLUMNS = 12;
const PANEL_GRID_MIN_W = 2;
const PANEL_GRID_MIN_H = 3;
const PANEL_GRID_MAX_H = 320;
const PANEL_GRID_ROW_HEIGHT = 24;
const PANEL_GRID_GAP = 18;
const PANEL_GRID_BOTTOM_RESERVE_ROWS = 10;
const PANEL_GRID_DEFAULTS = {
  left: { x: 0, w: 3 },
  center: { x: 3, w: 6 },
  right: { x: 9, w: 3 },
};

const DEFAULT_SETTINGS = {
  language: "es",
  safeMode: true,
  vaultExplorerCollapsed: false,
  dashboardTitle: "Nook & Nest",
  subtitle: "Tu espacio cozy para bajar ideas, mirar el mes y cuidar tu rincón.",
  heroImagePath: "",
  heroImagePositionX: 50,
  heroImagePositionY: 50,
  boardBackgroundImagePath: "",
  boardBackgroundPositionX: 50,
  boardBackgroundPositionY: 50,
  // Modo de fondo: "auto" = usa el que trae el theme pack (imagen/color/gradient);
  // "image" = usa boardBackgroundImagePath; "color" = color1 pleno; "gradient" = c1->c2 con angulo.
  boardBackgroundMode: "auto",
  boardBackgroundColor1: "#f5e8cf",
  boardBackgroundColor2: "#d78a55",
  boardBackgroundGradientAngle: 135,
  notesFolder: "Notas",
  journalFolder: "Journal",
  taskFolder: "Tareas",
  groupRootFolder: "",
  noteTemplate: "# {{title}}\n\n## Idea central\n- \n\n## Próximo paso\n- \n",
  journalTemplate: "# {{date}}\n\n## Enfoque del día\n- \n\n## Qué pasó\n\n## Gratitud\n- \n",
  taskTemplate:
    "---\n" +
    "task: true\n" +
    "status: open\n" +
    "created: {{date}}\n" +
    "---\n\n" +
    "# {{title}}\n\n" +
    "## Resumen\n- \n\n" +
    "## Proximo paso\n- [ ] \n\n" +
    "## Notas\n\n",
  calendarStartsMonday: false,
  themePackId: getDefaultThemePackId(),
  themePreset: "sunlit",
  uiScalePreset: "compact",
  panelSpacingPreset: "tight",
  globalPanelColor: "",
  globalPanelOpacity: 100,
  notebookSizePreset: "compact",
  stickyNoteSizePreset: "compact",
  notebookBrowserViewMode: "cards",
  notebookShelfView: "shelf",
  notebookCoverVariant: "a2",
  embeddedNoteBackground: "panel",
  leftPanelWidth: 248,
  rightPanelWidth: 300,
  panelColumns: DEFAULT_PANEL_COLUMNS.map((item) => ({ ...item })),
  panelLayout: DEFAULT_PANEL_LAYOUT.map((item) => ({ ...item })),
  notebookOrder: [],
  notebookShelves: [],
  notebookStyles: {},
  dashboardProfiles: [],
  activeDashboardProfileId: "",
  customLinks: [],
  pinnedNotes: [],
  noteKindColors: { ...DEFAULT_NOTE_KIND_COLORS },
  petName: "Mochi",
  decorations: [],
  groups: [
    { id: "ideas", label: "Ideas", icon: "💡", folder: "Notas/Ideas", description: "Capturas, bocetos y conceptos que todavía están creciendo." },
    { id: "proyectos", label: "Proyectos", icon: "🌿", folder: "Proyectos", description: "Espacio para tareas activas, avances y próximos pasos." },
    { id: "aprendizaje", label: "Aprendizaje", icon: "📚", folder: "Notas/Aprendizaje", description: "Clases, resúmenes, lecturas y material para estudiar." },
  ],
};
const ENGLISH_DEFAULT_CONTENT = {
  subtitle: "Your cozy space to capture ideas, plan your month, and care for your corner.",
  noteTemplate: "# {{title}}\n\n## Main idea\n- \n\n## Next step\n- \n",
  journalTemplate: "# {{date}}\n\n## Focus for today\n- \n\n## What happened\n\n## Gratitude\n- \n",
  taskTemplate:
    "---\n" +
    "task: true\n" +
    "status: open\n" +
    "created: {{date}}\n" +
    "---\n\n" +
    "# {{title}}\n\n" +
    "## Summary\n- \n\n" +
    "## Next step\n- [ ] \n\n" +
    "## Notes\n\n",
};

function cloneDefaultSettings() {
  return {
    ...DEFAULT_SETTINGS,
    panelLayout: DEFAULT_SETTINGS.panelLayout.map((item) => ({ ...item })),
    notebookOrder: [...DEFAULT_SETTINGS.notebookOrder],
    notebookShelves: DEFAULT_SETTINGS.notebookShelves.map((shelf) => [...shelf]),
    notebookStyles: { ...DEFAULT_SETTINGS.notebookStyles },
    dashboardProfiles: DEFAULT_SETTINGS.dashboardProfiles.map((profile) => ({
      ...profile,
      snapshot: profile?.snapshot ? JSON.parse(JSON.stringify(profile.snapshot)) : {},
    })),
    customLinks: DEFAULT_SETTINGS.customLinks.map((link) => ({ ...link })),
    pinnedNotes: [...DEFAULT_SETTINGS.pinnedNotes],
    noteKindColors: { ...DEFAULT_SETTINGS.noteKindColors },
    decorations: DEFAULT_SETTINGS.decorations.map((item) => ({ ...item })),
    groups: DEFAULT_SETTINGS.groups.map((group) => ({ ...group })),
    panelColumns: DEFAULT_SETTINGS.panelColumns.map((item) => ({ ...item })),
  };
}

function getDefaultThemePackId() {
  return "lo-fi-cafe";
}

function clamp(value, min = 0, max = 100) {
  return Math.max(min, Math.min(max, value));
}

function pad(value) {
  return String(value).padStart(2, "0");
}

function formatTimerSeconds(value) {
  const total = Math.max(0, Math.round(Number(value) || 0));
  const hours = Math.floor(total / 3600);
  const minutes = Math.floor((total % 3600) / 60);
  const seconds = total % 60;
  return hours > 0
    ? `${pad(hours)}:${pad(minutes)}:${pad(seconds)}`
    : `${pad(minutes)}:${pad(seconds)}`;
}

function slugify(value) {
  return String(value || "")
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "");
}

function sanitizeTitle(value, fallback) {
  const cleanValue = String(value || "")
    .replace(/[\\/#^|[\]:]+/g, " ")
    .replace(/\s+/g, " ")
    .trim();
  return cleanValue || fallback;
}

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function shiftMonth(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function sameDay(left, right) {
  return left.getFullYear() === right.getFullYear() && left.getMonth() === right.getMonth() && left.getDate() === right.getDate();
}

function toDateKey(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`;
}

function formatMonthLabel(date, locale = LOCALE) {
  const text = new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
  return text.charAt(0).toUpperCase() + text.slice(1);
}

function formatFriendlyDate(date, locale = LOCALE) {
  return new Intl.DateTimeFormat(locale, { weekday: "long", day: "numeric", month: "long" }).format(date);
}

function formatCompactDate(date, locale = LOCALE) {
  return new Intl.DateTimeFormat(locale, { day: "numeric", month: "short" }).format(date);
}

function formatTimestampTitle(date) {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())} ${pad(date.getHours())}-${pad(date.getMinutes())}`;
}

function replaceTemplate(template, replacements) {
  return Object.entries(replacements).reduce((output, [key, value]) => output.replaceAll(`{{${key}}}`, value), template);
}

function isThemePreset(value) {
  return THEME_PRESETS.some((preset) => preset.id === value);
}

function normalizeThemePackId(value, fallback = getDefaultThemePackId()) {
  return slugify(value) || fallback;
}
function normalizeVisibleThemePackId(value, fallback = getDefaultThemePackId()) {
  const safeThemePackId = normalizeThemePackId(value, fallback);
  const migratedThemePackId = LEGACY_THEME_PACK_MIGRATIONS[safeThemePackId];
  if (migratedThemePackId) {
    return migratedThemePackId;
  }
  return HIDDEN_THEME_PACK_IDS.has(safeThemePackId) ? fallback : safeThemePackId;
}

function normalizeSizePreset(value, fallback = "default") {
  // Migracion legacy: "tiny" ya no existe como opcion, colapsa a "compact".
  if (value === "tiny") return "compact";
  return SIZE_PRESETS.some((item) => item.id === value) ? value : fallback;
}

function normalizePanelSpacingPreset(value, fallback = "auto") {
  return PANEL_SPACING_PRESETS.some((item) => item.id === value) ? value : fallback;
}

function normalizeStickerSizePreset(value, fallback = "default") {
  // Stickers ahora tienen solo 2 tamanos: "compact" y "default".
  // Valores legacy ("tiny", "comfortable") se mapean al mas cercano.
  if (value === "tiny") return "compact";
  if (value === "comfortable") return "default";
  return STICKER_SIZE_PRESETS.some((item) => item.id === value) ? value : fallback;
}

function normalizeNotebookBrowserViewMode(value, fallback = "cards") {
  return ["cards", "list"].includes(String(value || "").trim()) ? String(value).trim() : fallback;
}
function normalizeNotebookShelfView(value, fallback = "shelf") {
  const safeValue = String(value || "").trim();
  return ["shelf", "list"].includes(safeValue) ? safeValue : fallback;
}
function normalizeNotebookCoverVariant(value, fallback = "default") {
  return ["default", "a2"].includes(String(value || "").trim()) ? String(value).trim() : fallback;
}
function normalizeNotebookStyleVariant(value, fallback = "") {
  const safeValue = String(value || "").trim().toLowerCase();
  return NOTEBOOK_STYLE_VARIANTS.some((item) => item.id === safeValue) ? safeValue : fallback;
}
function normalizeNotebookEmoji(value) {
  return Array.from(String(value ?? "").replace(/\s+/g, "").trim()).slice(0, 4).join("");
}
function normalizeStardewNotebookBook(value) {
  const bookIndex = Number.parseInt(String(value || "").trim(), 10);
  return Number.isInteger(bookIndex) && bookIndex >= 1 && bookIndex <= STARDEW_NOTEBOOK_BOOK_COUNT
    ? String(bookIndex)
    : "";
}
function getThemeNotebookStyleVariant(themePackId, fallback = "editorial") {
  const safeThemePackId = normalizeThemePackId(themePackId, "");
  return THEME_NOTEBOOK_STYLE_DEFAULTS[safeThemePackId] || fallback;
}
function clonePlainData(value, fallback = {}) {
  try {
    return JSON.parse(JSON.stringify(value ?? fallback));
  } catch (error) {
    return JSON.parse(JSON.stringify(fallback));
  }
}
function extractDashboardSnapshot(settings) {
  const snapshot = clonePlainData(settings, {});
  if (!snapshot || typeof snapshot !== "object" || Array.isArray(snapshot)) {
    return {};
  }
  delete snapshot.dashboardProfiles;
  delete snapshot.activeDashboardProfileId;
  delete snapshot.showAmbientLights;
  return snapshot;
}
function createDashboardProfileId(value, existingIds = []) {
  const occupiedIds = new Set(Array.isArray(existingIds) ? existingIds : [...existingIds]);
  const baseId = slugify(value) || `dashboard-${Date.now()}`;
  let candidate = baseId;
  let suffix = 2;
  while (occupiedIds.has(candidate)) {
    candidate = `${baseId}-${suffix}`;
    suffix += 1;
  }
  return candidate;
}
function panelTypeSupportsBlocks(type) {
  return type === "notes_blocks" || type === "cozy_grid";
}
function panelTypeSupportsFilePath(type) {
  return ["vault_note", "image_frame", "tasknotes", "notion_bases"].includes(type);
}
function panelTypeSupportsFolderPath(type) {
  return type === "image_gallery";
}

function panelTypeSupportsWebUrl(type) {
  return type === "browser";
}

function panelTypeSupportsQuickDraft(type) {
  return type === "quick_note_draft";
}

function normalizeRelativePath(pathValue) {
  return String(pathValue || "").replace(/\\/g, "/").trim();
}

function normalizeBrowserUrl(value) {
  const rawValue = String(value || "").trim();
  if (!rawValue) {
    return "";
  }
  const candidate = /^https?:\/\//iu.test(rawValue) ? rawValue : `https://${rawValue}`;
  try {
    const parsed = new URL(candidate);
    return ["http:", "https:"].includes(parsed.protocol) ? parsed.toString() : "";
  } catch (_error) {
    return "";
  }
}

function resolveRelativePath(basePath, targetPath) {
  const normalizedTarget = normalizeRelativePath(targetPath);
  if (!normalizedTarget) {
    return "";
  }
  if (/^(?:[A-Za-z]:\/|\/|https?:\/\/|app:\/\/)/u.test(normalizedTarget)) {
    return normalizedTarget;
  }

  const segments = `${normalizeRelativePath(basePath)}/${normalizedTarget}`
    .split("/")
    .filter((segment) => segment.length);
  const resolved = [];

  segments.forEach((segment) => {
    if (segment === ".") {
      return;
    }
    if (segment === "..") {
      resolved.pop();
      return;
    }
    resolved.push(segment);
  });

  return normalizePath(resolved.join("/"));
}

function normalizeInsetBox(rawValue, fallback = 0) {
  const safeFallback = Number.isFinite(Number(fallback)) ? Number(fallback) : 0;

  if (Number.isFinite(Number(rawValue))) {
    const value = Number(rawValue);
    return { top: value, right: value, bottom: value, left: value };
  }

  if (Array.isArray(rawValue)) {
    const values = rawValue.map((value) => Number(value));
    if (values.length === 2 && values.every((value) => Number.isFinite(value))) {
      return { top: values[0], right: values[1], bottom: values[0], left: values[1] };
    }
    if (values.length === 4 && values.every((value) => Number.isFinite(value))) {
      return { top: values[0], right: values[1], bottom: values[2], left: values[3] };
    }
  }

  if (rawValue && typeof rawValue === "object") {
    return {
      top: Number.isFinite(Number(rawValue.top)) ? Number(rawValue.top) : safeFallback,
      right: Number.isFinite(Number(rawValue.right)) ? Number(rawValue.right) : safeFallback,
      bottom: Number.isFinite(Number(rawValue.bottom)) ? Number(rawValue.bottom) : safeFallback,
      left: Number.isFinite(Number(rawValue.left)) ? Number(rawValue.left) : safeFallback,
    };
  }

  return { top: safeFallback, right: safeFallback, bottom: safeFallback, left: safeFallback };
}

function normalizeThemePackMinSize(rawValue) {
  if (!rawValue || typeof rawValue !== "object" || Array.isArray(rawValue)) {
    return null;
  }

  const width = Number(rawValue.width);
  const height = Number(rawValue.height);
  return {
    width: Number.isFinite(width) && width > 0 ? width : 0,
    height: Number.isFinite(height) && height > 0 ? height : 0,
  };
}

function normalizeThemePackAssetEntry(rawAsset, basePath) {
  if (typeof rawAsset === "string") {
    return {
      src: resolveRelativePath(basePath, rawAsset),
      frameMode: "",
      slice: null,
      border: null,
      contentInset: null,
      repeat: "stretch",
      fill: true,
      radius: 0,
      shadow: "",
      minSize: null,
    };
  }

  if (!rawAsset || typeof rawAsset !== "object" || Array.isArray(rawAsset)) {
    return {
      src: "",
      frameMode: "",
      slice: null,
      border: null,
      contentInset: null,
      repeat: "stretch",
      fill: true,
      radius: 0,
      shadow: "",
      minSize: null,
    };
  }

  const src = resolveRelativePath(basePath, rawAsset.src || rawAsset.path || rawAsset.url || "");
  const frameMode = String(rawAsset.frameMode || rawAsset.mode || "").trim() === "nine-slice" ? "nine-slice" : "";
  const slice = frameMode ? normalizeInsetBox(rawAsset.slice, 0) : null;
  const border = frameMode ? normalizeInsetBox(rawAsset.border || rawAsset.borderWidth || rawAsset.slice, 0) : null;
  const contentInset = frameMode
    ? normalizeInsetBox(rawAsset.contentInset || rawAsset.padding || rawAsset.border || rawAsset.slice, 0)
    : null;
  const radius = Number(rawAsset.radius);
  const repeat = ["stretch", "round", "repeat", "space"].includes(String(rawAsset.repeat || "").trim())
    ? String(rawAsset.repeat).trim()
    : "stretch";

  return {
    src,
    frameMode,
    slice,
    border,
    contentInset,
    repeat,
    fill: rawAsset.fill !== false,
    radius: Number.isFinite(radius) && radius >= 0 ? radius : 0,
    shadow: typeof rawAsset.shadow === "string" ? rawAsset.shadow.trim() : "",
    minSize: normalizeThemePackMinSize(rawAsset.minSize),
  };
}

function normalizeThemeTokenGroup(rawGroup) {
  if (!rawGroup || typeof rawGroup !== "object" || Array.isArray(rawGroup)) {
    return {};
  }

  return Object.entries(rawGroup).reduce((tokens, [key, value]) => {
    const tokenName = String(key || "").trim();
    const tokenValue = String(value || "").trim();
    if (tokenName && tokenValue) {
      tokens[tokenName] = tokenValue;
    }
    return tokens;
  }, {});
}

function normalizeThemePackAssets(rawAssets, basePath) {
  const assets = rawAssets && typeof rawAssets === "object" && !Array.isArray(rawAssets) ? rawAssets : {};
  const decorations = assets.decorations && typeof assets.decorations === "object" && !Array.isArray(assets.decorations) ? assets.decorations : {};
  return {
    notebookCover: normalizeThemePackAssetEntry(assets.notebookCover, basePath),
    panelMain: normalizeThemePackAssetEntry(assets.panelMain, basePath),
    panelSide: normalizeThemePackAssetEntry(assets.panelSide, basePath),
    headerFrame: normalizeThemePackAssetEntry(assets.headerFrame, basePath),
    headerBackground: normalizeThemePackAssetEntry(assets.headerBackground, basePath),
    boardBackground: normalizeThemePackAssetEntry(assets.boardBackground, basePath),
    dashboardOverlay: normalizeThemePackAssetEntry(assets.dashboardOverlay, basePath),
    chipFrame: normalizeThemePackAssetEntry(assets.chipFrame, basePath),
    buttonFrame: normalizeThemePackAssetEntry(assets.buttonFrame, basePath),
    iconButtonFrame: normalizeThemePackAssetEntry(assets.iconButtonFrame, basePath),
    stickyNoteSm: normalizeThemePackAssetEntry(assets.stickyNoteSm, basePath),
    stickyNoteMd: normalizeThemePackAssetEntry(assets.stickyNoteMd, basePath),
    stickyNoteLg: normalizeThemePackAssetEntry(assets.stickyNoteLg, basePath),
    petHelper: normalizeThemePackAssetEntry(assets.petHelper, basePath),
    decorations: Object.entries(decorations).reduce((result, [key, value]) => {
      const decorationId = normalizeThemePackId(key, "");
      const assetEntry = normalizeThemePackAssetEntry(value, basePath);
      if (decorationId && assetEntry.src) {
        result[decorationId] = assetEntry;
      }
      return result;
    }, {}),
  };
}

/**
 * Valida el preset de fondo que un theme pack puede declarar en theme.json.
 * Estructura esperada: { mode: "color"|"gradient", color1: "#hex", color2?: "#hex", angle?: 0-360 }
 * Devuelve null si el preset no es usable.
 */
function normalizeThemeBoardBackground(raw) {
  if (!raw || typeof raw !== "object") return null;
  const mode = raw.mode === "gradient" ? "gradient" : raw.mode === "color" ? "color" : null;
  if (!mode) return null;
  const color1 = normalizeOptionalColorHex(raw.color1);
  if (!color1) return null;
  if (mode === "color") {
    return { mode: "color", color1 };
  }
  const color2 = normalizeOptionalColorHex(raw.color2);
  if (!color2) return null;
  const rawAngle = Number(raw.angle);
  const angle = Number.isFinite(rawAngle) ? clamp(rawAngle, 0, 360) : 135;
  return { mode: "gradient", color1, color2, angle };
}

function normalizeThemePack(rawPack, options = {}) {
  const basePath = normalizeRelativePath(options.basePath);
  const fallbackId = options.idFallback || getDefaultThemePackId();
  const id = normalizeThemePackId(rawPack?.id, fallbackId);
  const fallbackPreset = rawPack?.themePreset && isThemePreset(rawPack.themePreset) ? rawPack.themePreset : DEFAULT_SETTINGS.themePreset;
  const swatches = Array.isArray(rawPack?.previewSwatches)
    ? rawPack.previewSwatches.map((value) => String(value || "").trim()).filter(Boolean).slice(0, 4)
    : [];

  return {
    id,
    label: sanitizeTitle(rawPack?.label, id),
    description: String(rawPack?.description || "").trim() || "Pack visual exportable para el dashboard.",
    previewSwatches: swatches.length ? swatches : (THEME_PRESETS.find((preset) => preset.id === fallbackPreset)?.swatches || []),
    themePreset: fallbackPreset,
    assets: normalizeThemePackAssets(rawPack?.assets, basePath),
    tokens: {
      shared: normalizeThemeTokenGroup(rawPack?.tokens?.shared),
      light: normalizeThemeTokenGroup(rawPack?.tokens?.light),
      dark: normalizeThemeTokenGroup(rawPack?.tokens?.dark),
    },
    // Preset de fondo heredado del theme cuando el usuario usa modo "auto".
    // Se acepta en `rawPack.boardBackground` (raiz) o en `rawPack.tokens.shared.boardBackground`.
    boardBackground: normalizeThemeBoardBackground(rawPack?.boardBackground)
      || normalizeThemeBoardBackground(rawPack?.tokens?.shared?.boardBackground),
    sourcePath: basePath,
  };
}

function normalizeFolderPath(value, fallback) {
  const baseValue = String(value || fallback || "").trim().replace(/^\/+|\/+$/g, "");
  return baseValue ? normalizePath(baseValue) : "";
}

function extractNotePreview(content) {
  const cleaned = String(content || "")
    .replace(/^---[\s\S]*?---\s*/u, " ")
    .replace(/```[\s\S]*?```/g, " ")
    .replace(/!\[[^\]]*\]\([^)]+\)/g, " ")
    .replace(/\[\[([^\]|]+)\|([^\]]+)\]\]/g, "$2")
    .replace(/\[\[([^\]]+)\]\]/g, "$1")
    .replace(/\[([^\]]+)\]\([^)]+\)/g, "$1")
    .replace(/^#{1,6}\s+/gmu, "")
    .replace(/^>\s?/gmu, "")
    .replace(/[`*_~|-]/g, " ")
    .replace(/\s+/g, " ")
    .trim();

  if (!cleaned) {
    return "Todavia no hay texto visible para esta nota.";
  }

  return cleaned.length > 180 ? `${cleaned.slice(0, 177)}...` : cleaned;
}

function extractCanvasPreview(content) {
  try {
    const parsed = JSON.parse(String(content || "{}"));
    const nodeCount = Array.isArray(parsed.nodes) ? parsed.nodes.length : 0;
    const edgeCount = Array.isArray(parsed.edges) ? parsed.edges.length : 0;
    return `Canvas con ${nodeCount} nodo${nodeCount === 1 ? "" : "s"} y ${edgeCount} conexion${edgeCount === 1 ? "" : "es"}.`;
  } catch (error) {
    return "Canvas de Obsidian. Click para abrirlo.";
  }
}

function normalizeGroup(rawGroup, index) {
  const label = sanitizeTitle(rawGroup && rawGroup.label, `Grupo ${index + 1}`);
  return {
    id: slugify((rawGroup && rawGroup.id) || label || `grupo-${index + 1}`) || `grupo-${index + 1}`,
    label,
    icon: typeof rawGroup?.icon === "string" && rawGroup.icon.trim() ? rawGroup.icon.trim() : "🗂️",
    folder: normalizeFolderPath(rawGroup?.folder, `Grupos/${label}`),
    description: typeof rawGroup?.description === "string" && rawGroup.description.trim() ? rawGroup.description.trim() : "Un rincón del dashboard para agrupar notas relacionadas.",
  };
}

function normalizeGroups(groups) {
  if (!Array.isArray(groups) || !groups.length) {
    return cloneDefaultSettings().groups;
  }

  return groups.map((group, index) => normalizeGroup(group, index)).filter((group) => group.folder);
}

function normalizeCustomLinkType(value, fallback = "raw") {
  return CUSTOM_LINK_TYPES.some((item) => item.id === value) ? value : fallback;
}

function normalizeCustomLinkVariant(value, fallback = "pill") {
  return CUSTOM_LINK_VARIANTS.some((item) => item.id === value) ? value : fallback;
}

function normalizeCustomLinkTextColor(value, fallback = "#3d291b") {
  return normalizeColorHex(value, fallback);
}

function inferCustomLinkType(target) {
  const rawTarget = String(target || "").trim();
  if (rawTarget.startsWith("cmd:")) return "command";
  if (rawTarget.startsWith("note:")) return "note";
  if (rawTarget.startsWith("folder:")) return "folder";
  if (/^(https?:|mailto:|obsidian:\/\/)/iu.test(rawTarget)) return "link";
  return "raw";
}

function normalizeCustomLinks(links) {
  if (typeof links === "string") {
    return links
      .split(/\r?\n/u)
      .map((line) => line.trim())
      .filter(Boolean)
      .map((line) => {
        const parts = line.split("|").map((part) => part.trim());
        const [labelPart, secondPart = "", thirdPart = "", fourthPart = "", ...restParts] = parts;
        const hasExpandedFormat = parts.length >= 5;
        const rawTarget = hasExpandedFormat
          ? [fourthPart, ...restParts].join("|").trim()
          : parts.length >= 4
            ? [fourthPart, ...restParts].join("|").trim()
            : parts.length === 3
              ? thirdPart
              : thirdPart || secondPart;
        const type = parts.length >= 3
          ? normalizeCustomLinkType(secondPart, inferCustomLinkType(rawTarget))
          : inferCustomLinkType(rawTarget);
        const variant = parts.length >= 3 ? normalizeCustomLinkVariant(thirdPart) : "pill";
        const textColor = hasExpandedFormat
          ? normalizeCustomLinkTextColor(fourthPart, "#3d291b")
          : "#3d291b";
        return {
          id: slugify(labelPart || rawTarget || "atajo") || `link-${Date.now()}`,
          label: sanitizeTitle(labelPart, "Atajo"),
          type,
          variant,
          textColor,
          target: rawTarget,
        };
      })
      .filter((link) => link.label && link.target);
  }

  if (!Array.isArray(links)) {
    return [];
  }

  return links
    .map((link, index) => ({
      id: slugify(link?.id || link?.label || `link-${index + 1}`) || `link-${index + 1}`,
      label: sanitizeTitle(link?.label, `Atajo ${index + 1}`),
      type: normalizeCustomLinkType(link?.type, inferCustomLinkType(link?.target)),
      variant: normalizeCustomLinkVariant(link?.variant),
      textColor: normalizeCustomLinkTextColor(link?.textColor, "#3d291b"),
      target: String(link?.target || "").trim(),
    }))
    .filter((link) => link.label && link.target);
}

function formatCustomLinks(links) {
  return normalizeCustomLinks(links)
    .map((link) => `${link.label} | ${link.type} | ${link.variant} | ${link.textColor} | ${link.target}`)
    .join("\n");
}

function normalizePinnedNotes(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  const unique = new Set();
  items.forEach((item) => {
    const rawValue = String(item || "").trim();
    if (!rawValue) {
      return;
    }
    const normalized = normalizePath(rawValue);
    if (normalized) {
      unique.add(normalized);
    }
  });
  return [...unique];
}

function normalizeOrderedPaths(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  const unique = new Set();
  items.forEach((item) => {
    const rawValue = String(item || "").trim();
    if (!rawValue) {
      return;
    }
    unique.add(normalizePath(rawValue));
  });
  return [...unique];
}

function normalizeNotebookShelves(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  const seen = new Set();
  return items
    .map((shelf) => {
      if (!Array.isArray(shelf)) {
        return [];
      }
      return shelf
        .map((item) => normalizePath(String(item || "").trim()))
        .filter((path) => path && !seen.has(path) && seen.add(path));
    })
    .filter((shelf) => shelf.length);
}

function normalizeNotebookStyleEntry(rawStyle) {
  if (!rawStyle || typeof rawStyle !== "object" || Array.isArray(rawStyle)) {
    return { color: "", variant: "", size: "", emoji: "", book: "" };
  }

  return {
    color: normalizeOptionalColorHex(rawStyle.color),
    variant: normalizeNotebookStyleVariant(rawStyle.variant),
    size: String(rawStyle.size || "").trim().slice(0, 40),
    emoji: normalizeNotebookEmoji(rawStyle.emoji),
    book: normalizeStardewNotebookBook(rawStyle.book),
  };
}

function normalizeNotebookStyles(rawStyles) {
  if (!rawStyles || typeof rawStyles !== "object" || Array.isArray(rawStyles)) {
    return {};
  }

  return Object.entries(rawStyles).reduce((styles, [folderPath, rawStyle]) => {
    const path = normalizePath(String(folderPath || "").trim());
    if (!path) {
      return styles;
    }
    const style = normalizeNotebookStyleEntry(rawStyle);
    if (!style.color && !style.variant && !style.size && !style.emoji && !style.book) {
      return styles;
    }
    styles[path] = style;
    return styles;
  }, {});
}
function normalizeDashboardProfiles(rawProfiles) {
  if (!Array.isArray(rawProfiles)) {
    return [];
  }

  const usedIds = new Set();
  return rawProfiles.reduce((profiles, rawProfile, index) => {
    if (!rawProfile || typeof rawProfile !== "object" || Array.isArray(rawProfile)) {
      return profiles;
    }
    const label = sanitizeTitle(rawProfile.label, `${DASHBOARD_PROFILE_FALLBACK_LABEL} ${index + 1}`).slice(0, 48);
    const id = createDashboardProfileId(rawProfile.id || label, usedIds);
    usedIds.add(id);
    const snapshot = rawProfile.snapshot && typeof rawProfile.snapshot === "object" && !Array.isArray(rawProfile.snapshot)
      ? extractDashboardSnapshot(rawProfile.snapshot)
      : {};
    profiles.push({ id, label, snapshot });
    return profiles;
  }, []);
}

function normalizeColorHex(value, fallback) {
  const rawValue = String(value || "").trim();
  if (/^#([\da-f]{3}|[\da-f]{6})$/iu.test(rawValue)) {
    return rawValue.startsWith("#") ? rawValue : `#${rawValue}`;
  }
  return fallback;
}

function normalizeOptionalColorHex(value) {
  const rawValue = String(value ?? "").trim();
  return rawValue ? normalizeColorHex(rawValue, "") : "";
}

function normalizePanelOpacityPercent(value, fallback = 100) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return fallback;
  }
  const numericValue = Number(value);
  return Number.isFinite(numericValue)
    ? clamp(Math.round(numericValue), 15, 100)
    : fallback;
}

function normalizeOptionalPanelOpacityPercent(value) {
  if (value === undefined || value === null || String(value).trim() === "") {
    return "";
  }
  return normalizePanelOpacityPercent(value, 100);
}

function formatAlphaValue(opacityPercent) {
  const alpha = normalizePanelOpacityPercent(opacityPercent, 100) / 100;
  return String(Math.round(alpha * 1000) / 1000);
}

function cssColorToRgba(colorValue, opacityPercent = 100) {
  const rawValue = String(colorValue || "").trim();
  const alpha = formatAlphaValue(opacityPercent);
  const hexValue = normalizeOptionalColorHex(rawValue);
  if (hexValue) {
    return rgba(hexValue, alpha);
  }

  const rgbMatch = rawValue.match(/^rgba?\(\s*([\d.]+)\s*,\s*([\d.]+)\s*,\s*([\d.]+)(?:\s*,\s*[\d.]+)?\s*\)$/i);
  if (rgbMatch) {
    const [, r, g, b] = rgbMatch;
    return `rgba(${clamp(Number(r), 0, 255)}, ${clamp(Number(g), 0, 255)}, ${clamp(Number(b), 0, 255)}, ${alpha})`;
  }

  return "";
}

function resolveCssColorToRgba(element, colorValue, opacityPercent = 100) {
  const rawValue = String(colorValue || "").trim();
  if (!rawValue) return "";
  const direct = cssColorToRgba(rawValue, opacityPercent);
  if (direct) return direct;
  if (!(element instanceof HTMLElement) || !element.ownerDocument || typeof window === "undefined" || !window.getComputedStyle) {
    return "";
  }

  const probe = element.ownerDocument.createElement("span");
  probe.setAttribute("aria-hidden", "true");
  probe.style.position = "absolute";
  probe.style.visibility = "hidden";
  probe.style.pointerEvents = "none";
  probe.style.color = rawValue;
  element.appendChild(probe);
  const resolved = window.getComputedStyle(probe).color;
  probe.remove();
  return cssColorToRgba(resolved, opacityPercent);
}

function applyPanelBackgroundPresentation(panel, panelItem, settings = {}) {
  if (!(panel instanceof HTMLElement) || !panelItem) {
    return;
  }

  const panelColor = normalizeOptionalColorHex(panelItem.panelColor);
  const globalPanelColor = normalizeOptionalColorHex(settings.globalPanelColor);
  const panelOpacity = normalizeOptionalPanelOpacityPercent(panelItem.panelOpacity);
  const globalPanelOpacity = normalizePanelOpacityPercent(settings.globalPanelOpacity, DEFAULT_SETTINGS.globalPanelOpacity);
  const effectiveOpacity = panelOpacity === "" ? globalPanelOpacity : panelOpacity;
  const computedPanelTop = typeof window !== "undefined" && window.getComputedStyle
    ? window.getComputedStyle(panel).getPropertyValue("--cozy-panel-top").trim()
    : "";
  const computedPanelBottom = typeof window !== "undefined" && window.getComputedStyle
    ? window.getComputedStyle(panel).getPropertyValue("--cozy-panel-bottom").trim()
    : "";
  const effectivePanelColor = panelColor || globalPanelColor;
  const effectivePanelBackground = effectivePanelColor
    ? cssColorToRgba(effectivePanelColor, effectiveOpacity)
    : "";

  if (effectivePanelBackground) {
    panel.style.setProperty("--cozy-panel-custom-bg", effectivePanelColor);
    panel.style.setProperty("--cozy-panel-custom-bg-rgba", effectivePanelBackground);
    panel.style.setProperty("--cozy-panel-custom-opacity", String(effectiveOpacity));
    panel.style.setProperty("background", effectivePanelBackground, "important");
    panel.style.setProperty("background-image", `linear-gradient(${effectivePanelBackground}, ${effectivePanelBackground})`, "important");
    const frameSlice = panel.style.getPropertyValue("--cozy-theme-frame-slice");
    if (frameSlice) {
      panel.style.setProperty("--cozy-theme-frame-slice", frameSlice.replace(/\s+fill\b/iu, ""));
    }
    panel.addClass("has-custom-panel-color");
    panel.toggleClass("has-custom-panel-opacity", effectiveOpacity < 100);
    return;
  }

  const opacityTop = resolveCssColorToRgba(panel, computedPanelTop, effectiveOpacity);
  const opacityBottom = resolveCssColorToRgba(panel, computedPanelBottom || computedPanelTop, effectiveOpacity);
  if (opacityTop) {
    const top = opacityTop;
    const bottom = opacityBottom || opacityTop;
    panel.style.removeProperty("--cozy-panel-custom-bg");
    panel.style.removeProperty("--cozy-panel-custom-bg-rgba");
    panel.style.setProperty("--cozy-panel-custom-opacity", String(effectiveOpacity));
    panel.style.setProperty("background", `linear-gradient(180deg, ${top}, ${bottom})`, "important");
    panel.style.setProperty("background-image", `linear-gradient(180deg, ${top}, ${bottom})`, "important");
    const frameSlice = panel.style.getPropertyValue("--cozy-theme-frame-slice");
    if (frameSlice) {
      panel.style.setProperty("--cozy-theme-frame-slice", frameSlice.replace(/\s+fill\b/iu, ""));
    }
    panel.removeClass("has-custom-panel-color");
    panel.addClass("has-custom-panel-opacity");
    return;
  }

  panel.style.removeProperty("--cozy-panel-custom-bg");
  panel.style.removeProperty("--cozy-panel-custom-bg-rgba");
  panel.style.removeProperty("--cozy-panel-custom-opacity");
  panel.style.removeProperty("background");
  panel.style.removeProperty("background-image");
  panel.removeClass("has-custom-panel-color");
  panel.removeClass("has-custom-panel-opacity");
}

function normalizePanelTitleValue(value, fallback = "", allowEmpty = false) {
  if (value === undefined) {
    return fallback;
  }
  return sanitizeTitle(value, allowEmpty ? "" : fallback);
}

function normalizePanelTitleFont(value) {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, 120);
}

function normalizeQuickDraftTitle(value) {
  return String(value ?? "")
    .replace(/[\r\n]+/g, " ")
    .trim()
    .slice(0, 120);
}

function normalizeQuickDraftText(value) {
  return String(value ?? "")
    .replace(/\r\n/g, "\n")
    .slice(0, 200000);
}

function deriveQuickDraftTitle(text, fallbackDate = new Date(), fallbackLabel = "Nota rapida") {
  const firstLine = String(text || "")
    .split("\n")
    .map((line) => line.replace(/^#+\s*/u, "").trim())
    .find(Boolean);
  return sanitizeTitle(firstLine || `${fallbackLabel} ${formatTimestampTitle(fallbackDate)}`, `${fallbackLabel} ${formatTimestampTitle(fallbackDate)}`).slice(0, 96);
}

function buildQuickDraftMarkdown(title, text, date = new Date(), fallbackLabel = "Nota rapida") {
  const cleanTitle = sanitizeTitle(title, `${fallbackLabel} ${formatTimestampTitle(date)}`);
  const body = normalizeQuickDraftText(text).trim();
  if (!body) {
    return `# ${cleanTitle}\n\n`;
  }

  const firstLine = body.split("\n")[0]?.replace(/^#+\s*/u, "").trim() || "";
  const startsWithMatchingHeading = /^#\s+/u.test(body) && slugify(firstLine) === slugify(cleanTitle);
  return startsWithMatchingHeading ? `${body}\n` : `# ${cleanTitle}\n\n${body}\n`;
}

function normalizeDecorations(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  return items
    .map((item, index) => {
      const definition = getDecorationDefinition(item?.type);
      return {
        id: String(item?.id || createEntityId(`deco-${index + 1}`)),
        type: definition.id,
        x: clamp(Number(item?.x ?? 50), 0, 100),
        y: clamp(Number(item?.y ?? 50), 0, 100),
        scale: clamp(Number(item?.scale ?? 1), 0.45, 2.2),
        rotation: clamp(Number(item?.rotation ?? 0), -45, 45),
      };
    })
    .filter(Boolean);
}

function getPanelDefinition(type) {
  return PANEL_CATALOG.find((item) => item.type === type) || PANEL_CATALOG[0];
}

function normalizePanelColumn(value, fallback = "left") {
  const normalized = slugify(value);
  return normalized || fallback;
}

function panelTypeSupportsItems(type) {
  return ["collection", "canvas_board"].includes(String(type || "").trim());
}

function normalizeTimerMode(value) {
  return value === "stopwatch" ? "stopwatch" : "countdown";
}

function normalizeTimerStyle(value) {
  return ["digital", "ring", "bar"].includes(value) ? value : "ring";
}

function normalizeTimerStatus(value) {
  return ["idle", "running", "paused", "completed"].includes(value) ? value : "idle";
}

function normalizeTimerDurationMinutes(value) {
  return clamp(Math.round(Number(value) || 25), 1, 1440);
}

function normalizeTimerElapsedSeconds(value) {
  return clamp(Math.round(Number(value) || 0), 0, 365 * 24 * 60 * 60);
}

function normalizeTimerTaskTitle(value) {
  return sanitizeTitle(value, "").slice(0, 120);
}

function getTimerTaskTitle(panel) {
  const storedTitle = normalizeTimerTaskTitle(panel?.timerTaskTitle);
  if (storedTitle) return storedTitle;
  const taskPath = String(panel?.timerTaskPath || "").trim();
  if (taskPath) {
    return sanitizeTitle(taskPath.split("/").pop()?.replace(/\.md$/iu, ""), "Tarea");
  }
  return sanitizeTitle(panel?.title, "Temporizador");
}

function normalizeRecentPanelMode(value, fallback = "recent") {
  const normalized = slugify(value);
  if (normalized === "loose") {
    return fallback;
  }
  return RECENT_PANEL_MODES.some((mode) => mode.id === normalized) ? normalized : fallback;
}

function normalizePanelItems(items) {
  if (!Array.isArray(items)) {
    return [];
  }

  const seen = new Set();
  return items
    .map((item, index) => {
      const rawPath = String(item?.path || "").trim();
      if (!rawPath) {
        return null;
      }

      const path = normalizePath(rawPath);
      const kind = item?.kind === "folder" ? "folder" : "file";
      const key = `${kind}:${path}`;
      if (seen.has(key)) {
        return null;
      }
      seen.add(key);

      return {
        id: String(item?.id || createEntityId(`panel-item-${index + 1}`)),
        kind,
        path,
      };
    })
    .filter(Boolean);
}

function normalizePanelColumns(items, panelLayout, defaults = DEFAULT_PANEL_COLUMNS) {
  const layoutColumnIds = [...new Set((panelLayout || []).map((item) => normalizePanelColumn(item?.column, "")).filter(Boolean))];
  const fallbackColumns = defaults.map((item) => ({ id: item.id, width: item.width }));
  const source = Array.isArray(items) && items.length ? items : fallbackColumns;
  const seen = new Set();
  const columns = source
    .map((item, index) => {
      const id = normalizePanelColumn(item?.id, fallbackColumns[index]?.id || `column-${index + 1}`);
      if (!id || seen.has(id)) {
        return null;
      }
      seen.add(id);
      const baseWidth = fallbackColumns.find((column) => column.id === id)?.width || 320;
      return {
        id,
        width: clamp(Number(item?.width ?? baseWidth), 220, 980),
      };
    })
    .filter(Boolean);

  layoutColumnIds.forEach((id) => {
    if (!columns.some((column) => column.id === id)) {
      const baseWidth = fallbackColumns.find((column) => column.id === id)?.width || 320;
      columns.push({ id, width: baseWidth });
    }
  });

  return columns.length ? columns : fallbackColumns;
}

// IMPORTANTE: usar Number.isFinite en vez de `|| fallback`, porque 0 es falsy
// y hacia que gridX/gridY=0 se colapsara al fallback (bug: no se podia mover al borde izquierdo).
function normalizePanelGridWidth(value, fallback = 3) {
  const raw = Number(value);
  const safeFallback = Number.isFinite(Number(fallback)) ? Number(fallback) : 3;
  const n = Number.isFinite(raw) ? raw : safeFallback;
  return clamp(Math.round(n), PANEL_GRID_MIN_W, PANEL_GRID_COLUMNS);
}

function normalizePanelGridHeight(value, fallback = 12) {
  const raw = Number(value);
  const safeFallback = Number.isFinite(Number(fallback)) ? Number(fallback) : 12;
  const n = Number.isFinite(raw) ? raw : safeFallback;
  return clamp(Math.round(n), PANEL_GRID_MIN_H, PANEL_GRID_MAX_H);
}

function normalizePanelGridX(value, width, fallback = 0) {
  const maxStart = Math.max(0, PANEL_GRID_COLUMNS - normalizePanelGridWidth(width, fallback));
  const raw = Number(value);
  const safeFallback = Number.isFinite(Number(fallback)) ? Number(fallback) : 0;
  const n = Number.isFinite(raw) ? raw : safeFallback;
  return clamp(Math.round(n), 0, maxStart);
}

function normalizePanelGridY(value, fallback = 0) {
  const raw = Number(value);
  const safeFallback = Number.isFinite(Number(fallback)) ? Number(fallback) : 0;
  const n = Number.isFinite(raw) ? raw : safeFallback;
  return Math.max(0, Math.round(n));
}

function panelHeightToGridRows(height) {
  return normalizePanelGridHeight(Math.round(Number(height || 0) / PANEL_GRID_ROW_HEIGHT), 12);
}

function gridRowsToPanelHeight(rows) {
  return Math.max(96, normalizePanelGridHeight(rows, 12) * PANEL_GRID_ROW_HEIGHT);
}

function getLegacyPanelGridFrame(column = "center") {
  return PANEL_GRID_DEFAULTS[normalizePanelColumn(column, "center")] || PANEL_GRID_DEFAULTS.center;
}

function rectsOverlapInX(a, b) {
  return !(a.gridX + a.gridW <= b.gridX || b.gridX + b.gridW <= a.gridX);
}

/**
 * Resuelve un drop sobre el grid "empujando hacia abajo" los paneles que se superponen.
 * Respeta la posicion exacta donde el usuario solto el panel (gridX/gridY) en lugar de
 * relocalizarlo a un hueco vacio, evitando el efecto "se me desacomodo todo".
 *
 * @returns {{ draggedPosition, displaced: Map<string, number>, nextLayout }}
 */
function resolveDropWithPushDown(layout, draggedId, target) {
  const gridW = normalizePanelGridWidth(target?.gridW, 3);
  const gridH = normalizePanelGridHeight(target?.gridH, 12);
  const gridX = normalizePanelGridX(target?.gridX, gridW, 0);
  const gridY = Math.max(0, Math.round(Number(target?.gridY) || 0));
  const draggedRect = { gridX, gridY, gridW, gridH };

  const others = (Array.isArray(layout) ? layout : [])
    .filter((panel) => panel && panel.id && panel.id !== draggedId)
    .map((panel) => ({
      id: panel.id,
      gridX: normalizePanelGridX(panel.gridX, panel.gridW, 0),
      gridY: Math.max(0, Math.round(Number(panel.gridY) || 0)),
      gridW: normalizePanelGridWidth(panel.gridW, 3),
      gridH: normalizePanelGridHeight(panel.gridH, panelHeightToGridRows(panel.height)),
    }))
    .sort((a, b) => a.gridY - b.gridY || a.gridX - b.gridX);

  const solid = [{ id: "__dragged__", ...draggedRect }];
  const displaced = new Map();

  for (const rect of others) {
    let newY = rect.gridY;
    // cualquier rect solido que coincida en X y choque en Y empuja hacia abajo
    const colliders = solid
      .filter((s) => rectsOverlapInX(s, rect))
      .sort((a, b) => a.gridY - b.gridY);
    for (const collider of colliders) {
      if (newY < collider.gridY + collider.gridH && newY + rect.gridH > collider.gridY) {
        newY = collider.gridY + collider.gridH;
      }
    }
    if (newY !== rect.gridY) {
      displaced.set(rect.id, newY);
      solid.push({ ...rect, gridY: newY });
    } else {
      solid.push(rect);
    }
  }

  const nextLayout = (Array.isArray(layout) ? layout : []).map((panel) => {
    if (!panel || !panel.id) return panel;
    if (panel.id === draggedId) {
      return { ...panel, gridX, gridY, gridW, gridH, height: gridRowsToPanelHeight(gridH) };
    }
    if (displaced.has(panel.id)) {
      return { ...panel, gridY: displaced.get(panel.id) };
    }
    return panel;
  });

  return { draggedPosition: draggedRect, displaced, nextLayout };
}

function rectsOverlap(left, right) {
  return (
    left.gridX < right.gridX + right.gridW
    && left.gridX + left.gridW > right.gridX
    && left.gridY < right.gridY + right.gridH
    && left.gridY + left.gridH > right.gridY
  );
}

function normalizePanelTargetRect(target) {
  const gridW = normalizePanelGridWidth(target?.gridW, 3);
  const fallbackHeight = target?.height !== undefined ? target.height : "medium";
  const gridH = normalizePanelGridHeight(target?.gridH, panelHeightToGridRows(fallbackHeight));
  return {
    gridX: normalizePanelGridX(target?.gridX, gridW, 0),
    gridY: Math.max(0, Math.round(Number(target?.gridY) || 0)),
    gridW,
    gridH,
  };
}

function getPanelPlacementBlockers(layout, draggedId, target) {
  const targetRect = normalizePanelTargetRect(target);
  return (Array.isArray(layout) ? layout : [])
    .filter((panel) => panel && panel.id && panel.id !== draggedId)
    .filter((panel) => rectsOverlap(targetRect, normalizePanelTargetRect(panel)));
}

function isPanelPlacementAvailable(layout, draggedId, target) {
  return getPanelPlacementBlockers(layout, draggedId, target).length === 0;
}

function resolvePanelGridCollisions(items, preferredId = "") {
  const order = [
    ...items.filter((item) => item.id === preferredId),
    ...items
      .filter((item) => item.id !== preferredId)
      .sort((left, right) => left.gridY - right.gridY || left.gridX - right.gridX || left.id.localeCompare(right.id)),
  ];
  const placed = [];

  order.forEach((item) => {
    const candidate = {
      ...item,
      gridW: normalizePanelGridWidth(item.gridW, 3),
      gridH: normalizePanelGridHeight(item.gridH, panelHeightToGridRows(item.height)),
    };
    candidate.gridX = normalizePanelGridX(candidate.gridX, candidate.gridW, item.gridX ?? 0);
    candidate.gridY = normalizePanelGridY(candidate.gridY, item.gridY ?? 0);

    let guard = 0;
    while (placed.some((other) => rectsOverlap(candidate, other)) && guard < 400) {
      const blockers = placed.filter((other) => rectsOverlap(candidate, other));
      candidate.gridY = Math.max(...blockers.map((other) => other.gridY + other.gridH));
      guard += 1;
    }

    placed.push(candidate);
  });

  const byId = new Map(placed.map((item) => [item.id, item]));
  return items.map((item) => {
    const resolved = byId.get(item.id) || item;
    return {
      ...item,
      ...resolved,
      height: gridRowsToPanelHeight(resolved.gridH),
    };
  });
}

function findAvailablePanelGridPosition(items, width, height, preferredX = 0, preferredY = 0, excludedId = "") {
  const gridW = normalizePanelGridWidth(width, 3);
  const gridH = normalizePanelGridHeight(height, 12);
  const baseX = normalizePanelGridX(preferredX, gridW, 0);
  const baseY = normalizePanelGridY(preferredY, 0);
  const blockers = (Array.isArray(items) ? items : [])
    .filter((item) => item?.id !== excludedId)
    .map((item) => ({
      gridX: normalizePanelGridX(item?.gridX, item?.gridW, 0),
      gridY: normalizePanelGridY(item?.gridY, 0),
      gridW: normalizePanelGridWidth(item?.gridW, 3),
      gridH: normalizePanelGridHeight(item?.gridH, panelHeightToGridRows(item?.height)),
    }));
  const maxY = Math.max(baseY + 48, ...blockers.map((item) => item.gridY + item.gridH + 24));
  const xCandidates = Array.from({ length: Math.max(1, PANEL_GRID_COLUMNS - gridW + 1) }, (_, index) => index);
  const candidates = [];

  for (let gridY = 0; gridY <= maxY; gridY += 1) {
    for (const gridX of xCandidates) {
      candidates.push({ gridX, gridY, gridW, gridH });
    }
  }

  // Ponderamos la distancia X ~3x la distancia Y porque cada columna vale mas pixeles que una fila
  // (12 columnas vs filas de 24px). Esto evita que "preferir columna 0" empuje el panel muchas
  // filas hacia abajo cuando hay mejores slots solo una columna a la derecha.
  const X_WEIGHT = 3;
  candidates.sort((left, right) => {
    const leftScore = Math.hypot((left.gridX - baseX) * X_WEIGHT, left.gridY - baseY);
    const rightScore = Math.hypot((right.gridX - baseX) * X_WEIGHT, right.gridY - baseY);
    return leftScore - rightScore || left.gridY - right.gridY || left.gridX - right.gridX;
  });

  for (const candidate of candidates) {
    if (!blockers.some((item) => rectsOverlap(candidate, item))) {
      return candidate;
    }
  }

  return {
    gridX: baseX,
    gridY: maxY,
    gridW,
    gridH,
  };
}

function getPanelLayoutEndRow(items = []) {
  return (Array.isArray(items) ? items : []).reduce((endRow, item) => {
    if (!item) return endRow;
    const gridY = normalizePanelGridY(item.gridY, 0);
    const gridH = normalizePanelGridHeight(item.gridH, panelHeightToGridRows(item.height));
    return Math.max(endRow, gridY + gridH);
  }, 0);
}

/**
 * Un drop nunca debe fallar solo porque el rectangulo apuntado esta ocupado.
 * Conserva el tamano completo y busca el hueco libre mas cercano, incluyendo
 * filas nuevas debajo del contenido actual para que el dashboard pueda crecer.
 */
function resolvePanelInsertionPlacement(layout, draggedId, target) {
  const exactPlacement = normalizePanelTargetRect(target);
  if (isPanelPlacementAvailable(layout, draggedId, exactPlacement)) {
    return exactPlacement;
  }
  return findAvailablePanelGridPosition(
    layout,
    exactPlacement.gridW,
    exactPlacement.gridH,
    exactPlacement.gridX,
    exactPlacement.gridY,
    draggedId,
  );
}

// Map de migraciones de paneles legacy. Si un panel guardado tiene uno de estos tipos,
// se convierte al tipo destino en lugar de descartarse. Asi respetamos los layouts
// existentes del usuario aunque deprequemos un tipo.
const LEGACY_PANEL_TYPE_MIGRATIONS = {
  notes_blocks: "collection",
};

function normalizePanelLayout(items, options = {}) {
  const shouldResolveCollisions = options?.resolveCollisions !== false;
  const preferredId = String(options?.preferredId || "");
  const defaults = DEFAULT_PANEL_LAYOUT.map((item) => ({ ...item }));
  if (!Array.isArray(items) || !items.length) {
    return normalizePanelLayout(defaults, options);
  }

  const legacyTrackY = { left: 0, center: 0, right: 0 };
  const normalized = items
    .map((item, index) => {
      // Migracion de tipos legacy (ej. notes_blocks -> collection) antes del filtro
      // de deprecated. Preservamos el item pero cambiamos su type.
      const originalType = item?.type;
      const migratedType = LEGACY_PANEL_TYPE_MIGRATIONS[originalType];
      const effectiveItem = migratedType
        ? { ...item, type: migratedType }
        : item;
      const definition = getPanelDefinition(effectiveItem?.type);
      if (definition.deprecated) {
        return null;
      }
      // Reemplazamos `item` con `effectiveItem` para que el resto de normalizadores
      // (gridX, items, blocks, etc.) usen el tipo migrado.
      item = effectiveItem;
      const hasCustomTitle = Boolean(item && typeof item === "object" && Object.prototype.hasOwnProperty.call(item, "title"));
      const column = normalizePanelColumn(item?.column, definition.defaultColumn);
      const legacyFrame = getLegacyPanelGridFrame(column);
      const gridW = normalizePanelGridWidth(item?.gridW, legacyFrame.w);
      const gridH = normalizePanelGridHeight(item?.gridH, panelHeightToGridRows(item?.height ?? definition.defaultHeight));
      const hasExplicitGrid = [item?.gridX, item?.gridY, item?.gridW, item?.gridH].some((value) => Number.isFinite(Number(value)));
      const fallbackY = legacyTrackY[column] || 0;
      const gridX = hasExplicitGrid
        ? normalizePanelGridX(item?.gridX, gridW, legacyFrame.x)
        : legacyFrame.x;
      const gridY = hasExplicitGrid
        ? normalizePanelGridY(item?.gridY, fallbackY)
        : fallbackY;
      if (!hasExplicitGrid) {
        legacyTrackY[column] = gridY + gridH;
      }
      return {
        id: String(item?.id || createEntityId(`panel-${index + 1}`)),
        type: definition.type,
        column,
        height: gridRowsToPanelHeight(gridH),
        gridX,
        gridY,
        gridW,
        gridH,
        title: hasCustomTitle ? normalizePanelTitleValue(item?.title, "", true) : definition.label,
        titleFont: normalizePanelTitleFont(item?.titleFont),
        titleColor: normalizeOptionalColorHex(item?.titleColor),
        panelColor: normalizeOptionalColorHex(item?.panelColor),
        panelOpacity: normalizeOptionalPanelOpacityPercent(item?.panelOpacity),
        viewMode: definition.type === "recent" ? normalizeRecentPanelMode(item?.viewMode) : "",
        items: panelTypeSupportsItems(definition.type) ? normalizePanelItems(item?.items) : [],
        blocks: panelTypeSupportsBlocks(definition.type) ? (Array.isArray(item?.blocks) ? item.blocks : []) : undefined,
        filePath: panelTypeSupportsFilePath(definition.type) ? String(item?.filePath || "") : undefined,
        folderPath: panelTypeSupportsFolderPath(definition.type) ? String(item?.folderPath || "") : undefined,
        webUrl: panelTypeSupportsWebUrl(definition.type) ? normalizeBrowserUrl(item?.webUrl) : undefined,
        quickDraftTitle: panelTypeSupportsQuickDraft(definition.type) ? normalizeQuickDraftTitle(item?.quickDraftTitle) : undefined,
        quickDraftText: panelTypeSupportsQuickDraft(definition.type) ? normalizeQuickDraftText(item?.quickDraftText) : undefined,
        quickDraftUpdatedAt: panelTypeSupportsQuickDraft(definition.type) ? Math.max(0, Number(item?.quickDraftUpdatedAt || 0)) : undefined,
        timerTaskPath: definition.type === "timer" && String(item?.timerTaskPath || "").trim()
          ? normalizePath(String(item.timerTaskPath).trim())
          : undefined,
        timerTaskTitle: definition.type === "timer" ? normalizeTimerTaskTitle(item?.timerTaskTitle) : undefined,
        timerMode: definition.type === "timer" ? normalizeTimerMode(item?.timerMode) : undefined,
        timerDurationMinutes: definition.type === "timer" ? normalizeTimerDurationMinutes(item?.timerDurationMinutes) : undefined,
        timerStyle: definition.type === "timer" ? normalizeTimerStyle(item?.timerStyle) : undefined,
        timerAccent: definition.type === "timer" ? normalizeOptionalColorHex(item?.timerAccent) : undefined,
        timerStatus: definition.type === "timer" ? normalizeTimerStatus(item?.timerStatus) : undefined,
        timerStartedAt: definition.type === "timer" && Number(item?.timerStartedAt) > 0
          ? Number(item.timerStartedAt)
          : 0,
        timerElapsedSeconds: definition.type === "timer" ? normalizeTimerElapsedSeconds(item?.timerElapsedSeconds) : undefined,
        imageAspectRatio: definition.type === "image_frame"
          ? (Number.isFinite(Number(item?.imageAspectRatio)) && Number(item.imageAspectRatio) > 0
              ? Number(item.imageAspectRatio)
              : 1.7778)
          : undefined,
      };
    })
    .filter((item) => item?.id && item?.type);

  if (!normalized.length) {
    return normalizePanelLayout(defaults, options);
  }
  return shouldResolveCollisions ? resolvePanelGridCollisions(normalized, preferredId) : normalized;
}

function normalizeNoteKindColors(rawColors) {
  const colors = { ...DEFAULT_NOTE_KIND_COLORS, ...(rawColors || {}) };
  return {
    note: normalizeColorHex(colors.note, DEFAULT_NOTE_KIND_COLORS.note),
    canvas: normalizeColorHex(colors.canvas, DEFAULT_NOTE_KIND_COLORS.canvas),
    excalidraw: normalizeColorHex(colors.excalidraw, DEFAULT_NOTE_KIND_COLORS.excalidraw),
  };
}

function hexToRgb(hexColor) {
  const normalized = normalizeColorHex(hexColor, "#000000").slice(1);
  const expanded = normalized.length === 3
    ? normalized.split("").map((char) => `${char}${char}`).join("")
    : normalized;
  return {
    r: Number.parseInt(expanded.slice(0, 2), 16),
    g: Number.parseInt(expanded.slice(2, 4), 16),
    b: Number.parseInt(expanded.slice(4, 6), 16),
  };
}

function rgbToHex({ r, g, b }) {
  const clampChannel = (value) => clamp(Math.round(Number(value) || 0), 0, 255);
  const toHex = (value) => clampChannel(value).toString(16).padStart(2, "0");
  return `#${toHex(r)}${toHex(g)}${toHex(b)}`;
}

function mixHex(hexA, hexB, amount = 0.5) {
  const left = hexToRgb(hexA);
  const right = hexToRgb(hexB);
  const ratio = Math.max(0, Math.min(1, Number(amount) || 0));
  return rgbToHex({
    r: left.r + ((right.r - left.r) * ratio),
    g: left.g + ((right.g - left.g) * ratio),
    b: left.b + ((right.b - left.b) * ratio),
  });
}

function getHexLuminance(hexColor) {
  const { r, g, b } = hexToRgb(hexColor);
  return ((0.2126 * r) + (0.7152 * g) + (0.0722 * b)) / 255;
}

function getReadableInk(hexColor) {
  return getHexLuminance(hexColor) > 0.58 ? "#2f2117" : "#fff8ea";
}

function rgba(hexColor, alpha) {
  const { r, g, b } = hexToRgb(hexColor);
  return `rgba(${r}, ${g}, ${b}, ${alpha})`;
}

function createEntityId(prefix) {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function getDecorationDefinition(type) {
  return DECORATION_LIBRARY.find((item) => item.id === type) || DECORATION_LIBRARY[0];
}

function parseBooleanLike(value) {
  if (typeof value === "boolean") {
    return value;
  }

  const rawValue = String(value ?? "").trim().toLowerCase();
  return rawValue === "true" || rawValue === "yes" || rawValue === "si" || rawValue === "1";
}

function normalizeTaskStatus(value, fallback = "open") {
  const rawValue = String(value || "").trim().toLowerCase();
  if (["open", "todo", "doing", "in-progress", "active", "pending"].includes(rawValue)) {
    return "open";
  }
  if (["done", "closed", "complete", "completed", "archived"].includes(rawValue)) {
    return "done";
  }
  return fallback;
}

function parseDateValue(value) {
  if (!value) {
    return null;
  }

  const parsed = new Date(String(value));
  return Number.isNaN(parsed.getTime()) ? null : parsed;
}

function formatTaskDueLabel(value) {
  const parsed = parseDateValue(value);
  if (!parsed) {
    return "";
  }
  return new Intl.DateTimeFormat(LOCALE, { day: "numeric", month: "short" }).format(parsed);
}

function isImageExtension(extension) {
  return ["png", "jpg", "jpeg", "webp", "gif", "svg", "bmp", "avif"].includes(String(extension || "").toLowerCase());
}

function normalizeLanguage(value, fallback = "es") {
  const normalized = String(value || "").trim().toLowerCase();
  return LANGUAGE_OPTIONS.some((option) => option.id === normalized)
    ? normalized
    : fallback;
}

function normalizeSettings(rawData) {
  const defaults = cloneDefaultSettings();
  const settings = { ...defaults, ...(rawData || {}) };
  settings.language = normalizeLanguage(settings.language, defaults.language);
  settings.safeMode = settings.safeMode !== false;
  settings.vaultExplorerCollapsed = Boolean(settings.vaultExplorerCollapsed);
  settings.dashboardTitle = sanitizeTitle(settings.dashboardTitle, defaults.dashboardTitle);
  settings.subtitle = String(settings.subtitle || defaults.subtitle).trim() || defaults.subtitle;
  settings.heroImagePath = String(settings.heroImagePath || "").trim() ? normalizePath(String(settings.heroImagePath).trim()) : "";
  settings.heroImagePositionX = clamp(Number(settings.heroImagePositionX ?? defaults.heroImagePositionX), 0, 100);
  settings.heroImagePositionY = clamp(Number(settings.heroImagePositionY ?? defaults.heroImagePositionY), 0, 100);
  settings.boardBackgroundImagePath = String(settings.boardBackgroundImagePath || "").trim()
    ? normalizePath(String(settings.boardBackgroundImagePath).trim())
    : "";
  settings.boardBackgroundPositionX = clamp(Number(settings.boardBackgroundPositionX ?? defaults.boardBackgroundPositionX), 0, 100);
  settings.boardBackgroundPositionY = clamp(Number(settings.boardBackgroundPositionY ?? defaults.boardBackgroundPositionY), 0, 100);
  settings.boardBackgroundMode = ["auto", "image", "color", "gradient"].includes(settings.boardBackgroundMode)
    ? settings.boardBackgroundMode
    : defaults.boardBackgroundMode;
  settings.boardBackgroundColor1 = normalizeColorHex(settings.boardBackgroundColor1, defaults.boardBackgroundColor1);
  settings.boardBackgroundColor2 = normalizeColorHex(settings.boardBackgroundColor2, defaults.boardBackgroundColor2);
  settings.boardBackgroundGradientAngle = clamp(
    Number(settings.boardBackgroundGradientAngle ?? defaults.boardBackgroundGradientAngle),
    0,
    360,
  );
  settings.notesFolder = normalizeFolderPath(settings.notesFolder, defaults.notesFolder);
  settings.journalFolder = normalizeFolderPath(settings.journalFolder, defaults.journalFolder);
  settings.taskFolder = normalizeFolderPath(settings.taskFolder, defaults.taskFolder);
  settings.groupRootFolder = normalizeFolderPath(settings.groupRootFolder, defaults.groupRootFolder);
  settings.noteTemplate = String(settings.noteTemplate || defaults.noteTemplate);
  settings.journalTemplate = String(settings.journalTemplate || defaults.journalTemplate);
  settings.taskTemplate = String(settings.taskTemplate || defaults.taskTemplate);
  settings.calendarStartsMonday = Boolean(settings.calendarStartsMonday);
  settings.themePackId = normalizeVisibleThemePackId(settings.themePackId, defaults.themePackId);
  settings.themePreset = isThemePreset(settings.themePreset) ? settings.themePreset : defaults.themePreset;
  settings.uiScalePreset = "compact";
  settings.panelSpacingPreset = "tight";
  settings.globalPanelColor = normalizeOptionalColorHex(settings.globalPanelColor);
  settings.globalPanelOpacity = normalizePanelOpacityPercent(settings.globalPanelOpacity, defaults.globalPanelOpacity);
  settings.notebookSizePreset = "compact";
  settings.stickyNoteSizePreset = "compact";
  settings.notebookBrowserViewMode = normalizeNotebookBrowserViewMode(settings.notebookBrowserViewMode, defaults.notebookBrowserViewMode);
  settings.notebookShelfView = normalizeNotebookShelfView(settings.notebookShelfView, defaults.notebookShelfView);
  settings.notebookCoverVariant = "a2";
  settings.embeddedNoteBackground = ["panel", "default"].includes(settings.embeddedNoteBackground)
    ? settings.embeddedNoteBackground
    : defaults.embeddedNoteBackground;
  delete settings.showAmbientLights;
  settings.leftPanelWidth = clamp(Number(settings.leftPanelWidth ?? defaults.leftPanelWidth), 220, 460);
  settings.rightPanelWidth = clamp(Number(settings.rightPanelWidth ?? defaults.rightPanelWidth), 240, 460);
  settings.panelLayout = normalizePanelLayout(settings.panelLayout);
  settings.panelColumns = normalizePanelColumns(
    settings.panelColumns,
    settings.panelLayout,
    [
      { id: "left", width: settings.leftPanelWidth },
      { id: "center", width: DEFAULT_PANEL_COLUMNS.find((item) => item.id === "center")?.width || 760 },
      { id: "right", width: settings.rightPanelWidth },
    ],
  );
  const validColumns = new Set(settings.panelColumns.map((column) => column.id));
  settings.panelLayout = settings.panelLayout.map((panel) => (
    validColumns.has(panel.column)
      ? panel
      : {
          ...panel,
          column: settings.panelColumns[0]?.id || "center",
        }
  ));
  settings.notebookOrder = normalizeOrderedPaths(settings.notebookOrder);
  settings.notebookShelves = normalizeNotebookShelves(settings.notebookShelves);
  settings.notebookStyles = normalizeNotebookStyles(settings.notebookStyles);
  settings.dashboardProfiles = normalizeDashboardProfiles(settings.dashboardProfiles);
  settings.activeDashboardProfileId = String(settings.activeDashboardProfileId || "").trim();
  if (!settings.dashboardProfiles.some((profile) => profile.id === settings.activeDashboardProfileId)) {
    settings.activeDashboardProfileId = "";
  }
  settings.customLinks = normalizeCustomLinks(settings.customLinks);
  settings.pinnedNotes = normalizePinnedNotes(settings.pinnedNotes);
  settings.noteKindColors = normalizeNoteKindColors(settings.noteKindColors);
  settings.petName = sanitizeTitle(settings.petName, defaults.petName);
  delete settings.petState;
  delete settings.petFoodFolder;
  delete settings.petLastFedAt;
  delete settings.petCurrentFoodPromptId;
  delete settings.petFoodPrompts;
  settings.decorations = normalizeDecorations(settings.decorations);
  settings.groups = normalizeGroups(settings.groups);
  return settings;
}

function getWeekHeaders(startsMonday, locale = "es-AR") {
  const sundayStart = String(locale).toLowerCase().startsWith("en")
    ? ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"]
    : ["Dom", "Lun", "Mar", "Mie", "Jue", "Vie", "Sab"];
  return startsMonday ? [...sundayStart.slice(1), sundayStart[0]] : sundayStart;
}

function getCalendarDays(monthDate, startsMonday) {
  const firstDay = startOfMonth(monthDate);
  const offset = startsMonday ? (firstDay.getDay() + 6) % 7 : firstDay.getDay();
  const gridStart = new Date(firstDay);
  gridStart.setDate(firstDay.getDate() - offset);

  return Array.from({ length: 42 }, (_, index) => {
    const date = new Date(gridStart);
    date.setDate(gridStart.getDate() + index);
    return date;
  });
}

function pathIsInsideFolder(targetPath, folderPath) {
  if (!folderPath) {
    return true;
  }

  return targetPath === folderPath || targetPath.startsWith(`${folderPath}/`);
}

function getFolderName(folderPath) {
  const parts = String(folderPath || "").split("/").filter(Boolean);
  return parts.length ? parts[parts.length - 1] : "";
}

class TextPromptModal extends Modal {
  constructor(app, options) {
    super(app);
    this.options = options;
    this.plugin = getActiveNestBoardPlugin(app);
    this.resolved = false;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("cozy-nest-modal");
    contentEl.createEl("h2", { text: this.options.title });

    if (this.options.description) {
      contentEl.createEl("p", {
        cls: "cozy-nest-modal-copy",
        text: this.options.description,
      });
    }

    const field = contentEl.createDiv({ cls: "cozy-nest-modal-field" });
    this.input = new TextComponent(field);
    this.input.setPlaceholder(this.options.placeholder || "");
    this.input.setValue(this.options.value || "");
    this.input.inputEl.focus();
    this.input.inputEl.select();
    this.input.inputEl.addEventListener("keydown", (event) => {
      if (event.key === "Enter" && !event.shiftKey) {
        event.preventDefault();
        this.submit();
      }

      if (event.key === "Escape") {
        event.preventDefault();
        this.close();
      }
    });

    const actions = contentEl.createDiv({ cls: "cozy-nest-modal-actions" });
    const cancelButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Cancelar",
    });
    cancelButton.addEventListener("click", () => this.close());

    const confirmButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button mod-cta",
      text: this.options.confirmLabel || "Guardar",
    });
    confirmButton.addEventListener("click", () => this.submit());
    this.plugin?.translateElement(contentEl);
  }

  submit() {
    if (this.resolved) {
      return;
    }

    this.resolved = true;
    this.options.resolve(this.input.getValue().trim());
    this.close();
  }

  onClose() {
    this.contentEl.empty();
    if (!this.resolved) {
      this.options.resolve(null);
    }
  }
}

class CustomLinkModal extends Modal {
  constructor(app, plugin, link = null) {
    super(app);
    this.plugin = plugin;
    this.link = link;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("cozy-nest-modal", "cozy-nest-link-modal");

    contentEl.createEl("h2", { text: this.link ? "Editar boton" : "Nuevo boton" });
    contentEl.createEl("p", {
      cls: "cozy-nest-modal-copy",
      text: "Elegí el nombre, la forma del botón y qué acción querés que ejecute.",
    });

    const form = contentEl.createDiv({ cls: "cozy-nest-link-form" });

    const nameField = form.createDiv({ cls: "cozy-nest-link-field" });
    nameField.createEl("label", { cls: "cozy-nest-link-label", text: "Nombre" });
    const nameInput = nameField.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "text",
        placeholder: "Mi atajo",
        value: this.link?.label || "",
      },
    });

    const typeField = form.createDiv({ cls: "cozy-nest-link-field" });
    typeField.createEl("label", { cls: "cozy-nest-link-label", text: "Tipo" });
    const typeSelect = typeField.createEl("select", { cls: "cozy-nest-link-select" });
    CUSTOM_LINK_TYPES.forEach((item) => {
      const option = typeSelect.createEl("option", { text: item.label });
      option.value = item.id;
    });
    typeSelect.value = normalizeCustomLinkType(this.link?.type, inferCustomLinkType(this.link?.target));

    const variantField = form.createDiv({ cls: "cozy-nest-link-field" });
    variantField.createEl("label", { cls: "cozy-nest-link-label", text: "Forma" });
    const variantSelect = variantField.createEl("select", { cls: "cozy-nest-link-select" });
    CUSTOM_LINK_VARIANTS.forEach((item) => {
      const option = variantSelect.createEl("option", { text: item.label });
      option.value = item.id;
    });
    variantSelect.value = normalizeCustomLinkVariant(this.link?.variant);

    const colorField = form.createDiv({ cls: "cozy-nest-link-field" });
    colorField.createEl("label", { cls: "cozy-nest-link-label", text: "Color del texto" });
    const colorInput = colorField.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "color",
        value: normalizeCustomLinkTextColor(this.link?.textColor, "#3d291b"),
      },
    });

    const targetField = form.createDiv({ cls: "cozy-nest-link-field" });
    targetField.createEl("label", { cls: "cozy-nest-link-label", text: "Destino" });
    const targetInput = targetField.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "text",
        value: this.link?.target || "",
      },
    });
    const helper = targetField.createEl("p", {
      cls: "cozy-nest-settings-hint",
      text: "",
    });

    const updateHelper = () => {
      const type = typeSelect.value;
      if (type === "link") {
        targetInput.placeholder = "https://..., mailto:... u obsidian://...";
        helper.setText(this.plugin.t("Abre un link externo o un URI de Obsidian."));
        return;
      }
      if (type === "command") {
        targetInput.placeholder = "workspace:toggle-left-sidebar";
        helper.setText(this.plugin.t("Usa el command id de Obsidian o de otro plugin."));
        return;
      }
      if (type === "note") {
        targetInput.placeholder = "Notas/Ideas/mi-nota.md";
        helper.setText(this.plugin.t("Abre una nota concreta por ruta."));
        return;
      }
      if (type === "folder") {
        targetInput.placeholder = "Notas/Ideas";
        helper.setText(this.plugin.t("Abre el cuaderno o carpeta como navegador de notas."));
        return;
      }
      targetInput.placeholder = this.plugin.t("Destino libre");
      helper.setText(this.plugin.t("Modo avanzado. Si no coincide con otro tipo, intenta abrirlo igual."));
    };
    updateHelper();
    typeSelect.addEventListener("change", updateHelper);

    const actions = contentEl.createDiv({ cls: "cozy-nest-modal-actions" });
    if (this.link) {
      const deleteButton = actions.createEl("button", {
        cls: "cozy-nest-inline-button",
        text: "Eliminar",
      });
      deleteButton.addEventListener("click", async () => {
        await this.plugin.removeCustomLink(this.link.id);
        this.close();
      });
    }

    const cancelButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Cancelar",
    });
    cancelButton.addEventListener("click", () => this.close());

    const saveButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button mod-cta",
      text: this.link ? "Guardar" : "Crear boton",
    });
    saveButton.addEventListener("click", async () => {
      const label = sanitizeTitle(nameInput.value, "Atajo");
      const target = String(targetInput.value || "").trim();
      if (!target) {
        helper.setText(this.plugin.t("Necesito un destino o acción para este botón."));
        helper.addClass("is-error");
        return;
      }

      helper.removeClass("is-error");
      await this.plugin.upsertCustomLink({
        id: this.link?.id || `${slugify(label)}-${Date.now()}`,
        label,
        type: normalizeCustomLinkType(typeSelect.value, "raw"),
        variant: normalizeCustomLinkVariant(variantSelect.value, "pill"),
        textColor: normalizeCustomLinkTextColor(colorInput.value, "#3d291b"),
        target,
      });
      this.close();
    });

    window.setTimeout(() => nameInput.focus(), 30);
    this.plugin.translateElement(contentEl);
  }

  onClose() {
    this.contentEl.empty();
  }
}

class PanelTitleModal extends Modal {
  constructor(app, plugin, panel) {
    super(app);
    this.plugin = plugin;
    this.panel = panel;
    this.previewCommitted = false;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("cozy-nest-modal", "cozy-nest-link-modal");

    contentEl.createEl("h2", { text: "Editar ventana" });
    contentEl.createEl("p", {
      cls: "cozy-nest-modal-copy",
      text: "Puedes cambiar el nombre, la fuente y el look de esta ventana. Si dejas color u opacidad sin personalizar, siguen el ajuste general.",
    });

    const form = contentEl.createDiv({ cls: "cozy-nest-link-form" });

    const titleField = form.createDiv({ cls: "cozy-nest-link-field" });
    titleField.createEl("label", { cls: "cozy-nest-link-label", text: "Titulo" });
    const titleInput = new TextComponent(titleField);
    titleInput.setPlaceholder(getPanelDefinition(this.panel?.type).label);
    titleInput.setValue(String(this.panel?.title ?? ""));
    titleInput.inputEl.addClass("cozy-nest-link-input");

    const fontField = form.createDiv({ cls: "cozy-nest-link-field" });
    fontField.createEl("label", { cls: "cozy-nest-link-label", text: "Fuente" });
    const fontSelect = fontField.createEl("select", { cls: "cozy-nest-link-input" });
    const selectedFont = String(this.panel?.titleFont || "");
    PANEL_TITLE_FONT_PRESETS.forEach((preset) => {
      const option = fontSelect.createEl("option", { text: preset.label });
      option.value = preset.family;
      if (preset.family === selectedFont) {
        option.selected = true;
      }
    });
    if (!PANEL_TITLE_FONT_PRESETS.some((preset) => preset.family === selectedFont)) {
      fontSelect.value = "";
    }

    const colorField = form.createDiv({ cls: "cozy-nest-link-field" });
    colorField.createEl("label", { cls: "cozy-nest-link-label", text: "Color del titulo" });
    const colorRow = colorField.createDiv({ cls: "cozy-nest-link-field-inline" });
    const colorInput = new TextComponent(colorRow);
    colorInput.setPlaceholder("#4b3a21");
    colorInput.setValue(String(this.panel?.titleColor || ""));
    colorInput.inputEl.addClass("cozy-nest-link-input");

    const colorPicker = colorRow.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "color",
        value: normalizeColorHex(this.panel?.titleColor, "#4b3a21"),
        "aria-label": "Elegir color del titulo",
      },
    });
    colorPicker.addEventListener("input", () => {
      colorInput.setValue(colorPicker.value);
    });
    colorInput.onChange((value) => {
      const normalized = normalizeOptionalColorHex(value);
      if (normalized) {
        colorPicker.value = normalizeColorHex(normalized, "#4b3a21");
      }
    });

    // -- Color de la ventana (fondo del panel) --
    const panelColorField = form.createDiv({ cls: "cozy-nest-link-field" });
    panelColorField.createEl("label", { cls: "cozy-nest-link-label", text: "Color de la ventana" });
    const panelColorRow = panelColorField.createDiv({ cls: "cozy-nest-link-field-inline" });
    const panelColorInput = new TextComponent(panelColorRow);
    panelColorInput.setPlaceholder("seguir general");
    panelColorInput.setValue(String(this.panel?.panelColor || ""));
    panelColorInput.inputEl.addClass("cozy-nest-link-input");

    const panelColorPicker = panelColorRow.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "color",
        value: normalizeColorHex(this.panel?.panelColor || this.plugin.settings.globalPanelColor, "#ffffff"),
        "aria-label": "Elegir color de la ventana",
      },
    });
    panelColorPicker.addEventListener("input", () => {
      panelColorInput.setValue(panelColorPicker.value);
    });
    panelColorInput.onChange((value) => {
      const normalized = normalizeOptionalColorHex(value);
      if (normalized) {
        panelColorPicker.value = normalizeColorHex(normalized, "#ffffff");
      }
    });

    const panelColorClear = panelColorRow.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Seguir general",
      attr: { "aria-label": "Usar color general de ventanas" },
    });
    panelColorClear.addEventListener("click", () => {
      panelColorInput.setValue("");
      panelColorPicker.value = normalizeColorHex(this.plugin.settings.globalPanelColor, "#ffffff");
    });

    const panelOpacityField = form.createDiv({ cls: "cozy-nest-link-field" });
    panelOpacityField.createEl("label", { cls: "cozy-nest-link-label", text: "Transparencia de la ventana" });
    const panelOpacityRow = panelOpacityField.createDiv({ cls: "cozy-nest-link-field-inline cozy-nest-opacity-row" });
    let panelOpacityOverride = normalizeOptionalPanelOpacityPercent(this.panel?.panelOpacity);
    const globalOpacity = normalizePanelOpacityPercent(this.plugin.settings.globalPanelOpacity, DEFAULT_SETTINGS.globalPanelOpacity);
    const panelOpacitySlider = panelOpacityRow.createEl("input", {
      cls: "cozy-nest-link-input cozy-nest-opacity-slider",
      attr: {
        type: "range",
        min: "15",
        max: "100",
        step: "5",
        value: String(panelOpacityOverride === "" ? globalOpacity : panelOpacityOverride),
        "aria-label": "Ajustar transparencia de la ventana",
      },
    });
    const panelOpacityLabel = panelOpacityRow.createEl("span", {
      cls: "cozy-nest-opacity-value",
      text: "",
    });
    const updatePanelOpacityLabel = () => {
      panelOpacityLabel.setText(panelOpacityOverride === ""
        ? `General (${globalOpacity}%)`
        : `${panelOpacityOverride}%`);
    };
    const previewPanelStyle = () => {
      this.plugin.previewPanelBackground(this.panel.id, {
        panelColor: panelColorInput.getValue(),
        panelOpacity: panelOpacityOverride,
      });
    };
    updatePanelOpacityLabel();
    panelColorPicker.addEventListener("input", previewPanelStyle);
    panelColorInput.inputEl.addEventListener("input", previewPanelStyle);
    panelColorClear.addEventListener("click", previewPanelStyle);
    panelOpacitySlider.addEventListener("input", () => {
      panelOpacityOverride = normalizePanelOpacityPercent(panelOpacitySlider.value, globalOpacity);
      updatePanelOpacityLabel();
      previewPanelStyle();
    });
    const panelOpacityClear = panelOpacityRow.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Seguir general",
      attr: { "aria-label": "Usar transparencia general de ventanas" },
    });
    panelOpacityClear.addEventListener("click", () => {
      panelOpacityOverride = "";
      panelOpacitySlider.value = String(globalOpacity);
      updatePanelOpacityLabel();
      previewPanelStyle();
    });

    const actions = contentEl.createDiv({ cls: "cozy-nest-modal-actions" });

    const clearButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Ocultar titulo",
    });
    clearButton.addEventListener("click", () => {
      titleInput.setValue("");
      titleInput.inputEl.focus();
    });

    const cancelButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Cancelar",
    });
    cancelButton.addEventListener("click", () => {
      this.plugin.previewPanelBackground(this.panel.id);
      this.close();
    });

    const saveButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button mod-cta",
      text: "Guardar",
    });
    saveButton.addEventListener("click", async () => {
      this.previewCommitted = true;
      await this.plugin.updatePanel(this.panel.id, {
        title: titleInput.getValue(),
        titleFont: fontSelect.value,
        titleColor: colorInput.getValue(),
        panelColor: panelColorInput.getValue(),
        panelOpacity: panelOpacityOverride,
      });
      this.close();
    });
    this.plugin.translateElement(contentEl);

    window.setTimeout(() => titleInput.inputEl.focus(), 30);
  }

  onClose() {
    if (!this.previewCommitted) {
      this.plugin.previewPanelBackground(this.panel.id);
    }
    this.contentEl.empty();
  }
}

class DecorationPickerModal extends Modal {
  constructor(app, plugin, onPick) {
    super(app);
    this.plugin = plugin;
    this.onPick = onPick;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("cozy-nest-modal");
    contentEl.createEl("h2", { text: "Agregar decoracion" });
    contentEl.createEl("p", {
      cls: "cozy-nest-modal-copy",
      text: "Elige una pieza cozy. Despues la podras mover por el tablero mientras el modo edicion este activo.",
    });

    const grid = contentEl.createDiv({ cls: "cozy-nest-decoration-picker" });
    DECORATION_LIBRARY.forEach((item) => {
      const option = grid.createEl("button", { cls: "cozy-nest-decoration-option" });
      option.addEventListener("click", async () => {
        await this.onPick(item.id);
        this.close();
      });
      const image = option.createEl("img", {
        cls: "cozy-nest-decoration-option-image",
        attr: { alt: item.label },
      });
      image.src = this.plugin.getDecorationAssetUrl(item.id);
      option.createEl("strong", { text: item.label });
    });
    this.plugin.translateElement(contentEl);
  }

  onClose() {
    this.contentEl.empty();
  }
}

class TimerPanelModal extends Modal {
  constructor(app, plugin, panel) {
    super(app);
    this.plugin = plugin;
    this.panel = panel;
    this.tasks = [];
  }

  async onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("cozy-nest-modal", "cozy-nest-link-modal", "cozy-nest-timer-modal");
    contentEl.createEl("h2", { text: "Configurar temporizador" });
    contentEl.createEl("p", {
      cls: "cozy-nest-modal-copy",
      text: "El reloj puede funcionar solo o registrar cada sesion dentro de una tarea de TaskNotes.",
    });

    const form = contentEl.createDiv({ cls: "cozy-nest-link-form" });
    const titleField = form.createDiv({ cls: "cozy-nest-link-field" });
    titleField.createEl("label", { cls: "cozy-nest-link-label", text: "Nombre del reloj local" });
    const titleInput = titleField.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "text",
        value: String(this.panel?.title || ""),
        placeholder: "Ejercicio, meditar, lectura...",
      },
    });
    const titleHint = titleField.createEl("span", {
      cls: "cozy-nest-link-hint",
      text: "Si vinculas una tarea, el titulo usara exactamente el nombre de TaskNotes.",
    });

    const taskField = form.createDiv({ cls: "cozy-nest-link-field" });
    taskField.createEl("label", { cls: "cozy-nest-link-label", text: "Tarea de TaskNotes" });
    const taskSelect = taskField.createEl("select", { cls: "cozy-nest-link-input" });
    taskSelect.createEl("option", { value: "", text: "Sin tarea vinculada" });
    const loadingOption = taskSelect.createEl("option", { value: "__loading__", text: "Cargando tareas..." });
    loadingOption.disabled = true;
    taskSelect.value = "__loading__";
    const syncTaskTitleControl = () => {
      const selectedTask = this.tasks.find((task) => task.path === taskSelect.value);
      const linkedTitle = selectedTask?.title
        || (taskSelect.value && taskSelect.value !== "__loading__"
          ? normalizeTimerTaskTitle(this.panel?.timerTaskTitle) || sanitizeTitle(taskSelect.value.split("/").pop()?.replace(/\.md$/iu, ""), "Tarea")
          : "");
      const isLinked = Boolean(taskSelect.value && taskSelect.value !== "__loading__");
      titleInput.disabled = isLinked;
      titleField.toggleClass("is-task-linked", isLinked);
      if (isLinked) {
        titleInput.value = linkedTitle;
        titleHint.setText("El titulo sera exactamente el nombre de esta tarea.");
      } else {
        if (!titleInput.value || titleInput.value === normalizeTimerTaskTitle(this.panel?.timerTaskTitle)) {
          titleInput.value = sanitizeTitle(this.panel?.title, "Temporizador");
        }
        titleHint.setText("Si vinculas una tarea, el titulo usara exactamente el nombre de TaskNotes.");
      }
    };
    taskSelect.addEventListener("change", syncTaskTitleControl);

    const modeField = form.createDiv({ cls: "cozy-nest-link-field" });
    modeField.createEl("label", { cls: "cozy-nest-link-label", text: "Tipo de reloj" });
    const modeSelect = modeField.createEl("select", { cls: "cozy-nest-link-input" });
    [
      { value: "countdown", label: "Cuenta regresiva" },
      { value: "stopwatch", label: "Cronometro" },
    ].forEach(({ value, label }) => modeSelect.createEl("option", { value, text: label }));
    modeSelect.value = normalizeTimerMode(this.panel?.timerMode);

    const durationField = form.createDiv({ cls: "cozy-nest-link-field" });
    durationField.createEl("label", { cls: "cozy-nest-link-label", text: "Duracion (minutos)" });
    const durationInput = durationField.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "number",
        min: "1",
        max: "1440",
        step: "1",
        value: String(normalizeTimerDurationMinutes(this.panel?.timerDurationMinutes)),
      },
    });
    const syncDurationField = () => {
      const isCountdown = normalizeTimerMode(modeSelect.value) === "countdown";
      durationField.toggleClass("is-hidden", !isCountdown);
      durationInput.disabled = !isCountdown;
    };
    modeSelect.addEventListener("change", syncDurationField);
    syncDurationField();

    const styleField = form.createDiv({ cls: "cozy-nest-link-field" });
    styleField.createEl("label", { cls: "cozy-nest-link-label", text: "Estilo visual" });
    const styleSelect = styleField.createEl("select", { cls: "cozy-nest-link-input" });
    [
      { value: "ring", label: "Circular" },
      { value: "digital", label: "Digital" },
      { value: "bar", label: "Barra" },
    ].forEach(({ value, label }) => styleSelect.createEl("option", { value, text: label }));
    styleSelect.value = normalizeTimerStyle(this.panel?.timerStyle);

    const colorField = form.createDiv({ cls: "cozy-nest-link-field" });
    colorField.createEl("label", { cls: "cozy-nest-link-label", text: "Color del reloj" });
    const colorRow = colorField.createDiv({ cls: "cozy-nest-link-field-inline" });
    const colorInput = colorRow.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "text",
        value: String(this.panel?.timerAccent || ""),
        placeholder: "usar color del tema",
      },
    });
    const colorPicker = colorRow.createEl("input", {
      cls: "cozy-nest-link-input",
      attr: {
        type: "color",
        value: normalizeColorHex(this.panel?.timerAccent, "#7f9e73"),
        "aria-label": "Elegir color del reloj",
      },
    });
    colorPicker.addEventListener("input", () => {
      colorInput.value = colorPicker.value;
    });
    colorInput.addEventListener("input", () => {
      const normalized = normalizeOptionalColorHex(colorInput.value);
      if (normalized) colorPicker.value = normalized;
    });
    const clearColorButton = colorRow.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Usar tema",
    });
    clearColorButton.addEventListener("click", () => {
      colorInput.value = "";
    });

    const actions = contentEl.createDiv({ cls: "cozy-nest-modal-actions" });
    const cancelButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Cancelar",
    });
    cancelButton.addEventListener("click", () => this.close());
    const saveButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button mod-cta",
      text: "Guardar",
    });
    saveButton.addEventListener("click", async () => {
      const nextTaskPath = taskSelect.value === "__loading__" ? String(this.panel?.timerTaskPath || "") : taskSelect.value;
      const selectedTask = this.tasks.find((task) => task.path === nextTaskPath);
      const selectedTaskTitle = selectedTask?.title
        || (nextTaskPath
          ? normalizeTimerTaskTitle(this.panel?.timerTaskTitle) || sanitizeTitle(nextTaskPath.split("/").pop()?.replace(/\.md$/iu, ""), "Tarea")
          : "");
      const nextMode = normalizeTimerMode(modeSelect.value);
      const nextDuration = normalizeTimerDurationMinutes(durationInput.value);
      const changesRunningClock = this.panel?.timerStatus === "running" && (
        nextTaskPath !== String(this.panel?.timerTaskPath || "")
        || nextMode !== normalizeTimerMode(this.panel?.timerMode)
        || nextDuration !== normalizeTimerDurationMinutes(this.panel?.timerDurationMinutes)
      );
      if (changesRunningClock) {
        await this.plugin.pauseTimerPanel(this.panel.id, { silentRefresh: true });
      }
      await this.plugin.updatePanel(this.panel.id, {
        title: selectedTaskTitle || String(titleInput.value || "").trim() || "Temporizador",
        timerTaskPath: nextTaskPath,
        timerTaskTitle: selectedTaskTitle,
        timerMode: nextMode,
        timerDurationMinutes: nextDuration,
        timerStyle: normalizeTimerStyle(styleSelect.value),
        timerAccent: colorInput.value,
      });
      this.close();
    });

    try {
      this.tasks = await this.plugin.getTaskNotesTasks();
    } catch (_) {
      this.tasks = [];
    }
    loadingOption.remove();
    this.tasks.forEach((task) => {
      const option = taskSelect.createEl("option", {
        value: task.path,
        text: task.title || task.path,
      });
      if (task.completed) option.text += " - completada";
    });
    const currentTaskPath = String(this.panel?.timerTaskPath || "");
    if (currentTaskPath && !this.tasks.some((task) => task.path === currentTaskPath)) {
      taskSelect.createEl("option", {
        value: currentTaskPath,
        text: normalizeTimerTaskTitle(this.panel?.timerTaskTitle) || currentTaskPath,
      });
    }
    taskSelect.value = currentTaskPath;
    syncTaskTitleControl();
    this.plugin.translateElement(contentEl);
    if (!currentTaskPath) window.setTimeout(() => titleInput.focus(), 30);
  }

  onClose() {
    this.contentEl.empty();
  }
}

class AddWindowModal extends Modal {
  constructor(app, plugin) {
    super(app);
    this.plugin = plugin;
  }

  onOpen() {
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("cozy-nest-modal");
    contentEl.createEl("h2", { text: "Agregar ventana" });
    contentEl.createEl("p", {
      cls: "cozy-nest-modal-copy",
      text: "Suma ventanas de contenido, herramientas o un navegador web al dashboard.",
    });

    const availablePanels = this.plugin.getAddablePanelDefinitions();
    const typeField = contentEl.createDiv({ cls: "cozy-nest-link-field" });
    typeField.createEl("label", { cls: "cozy-nest-link-label", text: "Contenido" });
    const typeSelect = typeField.createEl("select", { cls: "cozy-nest-link-select" });
    availablePanels.forEach((item) => {
      typeSelect.createEl("option", {
        value: item.type,
        text: item.label,
      });
    });

    // Descripcion contextual debajo del select
    const typeHint = typeField.createEl("p", {
      cls: "cozy-nest-modal-copy",
      text: "",
      attr: { style: "margin-top: 4px; font-size: 0.78rem; opacity: 0.78;" },
    });

    const PANEL_HINTS = {
      collection: "Ventana libre para soltar notas/carpetas del vault y verlas embebidas.",
      browser: "Navega sitios web desde una ventana del dashboard. Algunos sitios pueden impedir la vista integrada; en ese caso puedes abrirlos aparte.",
      vault_note: "Muestra una nota real del vault con renderizado Obsidian. Editala inline o abrila en el editor completo. Tip: arrastrar una nota al dashboard crea una ventana asi.",
      tasknotes: "Monta una vista real de TaskNotes. Tambien puedes arrastrar cualquiera de sus archivos .base al tablero.",
      timer: "Reloj visual independiente. Puede funcionar solo o registrar el tiempo directamente en una tarea de TaskNotes.",
      notion_bases: "Monta una base real de Notion Bases. Tambien puedes arrastrar su archivo _database.md al tablero.",
      graph: "Vista compacta del graph con las conexiones de tu vault.",
      quick_note_draft: "Un borrador seguro para escribir ideas rapidas y convertirlas en nota cuando quieras.",
      image_gallery: "Galeria de imagenes de una carpeta del vault. Click en una imagen abre su nota.",
      vault_map: "Resumen seguro del vault con estadisticas, recientes y cuadernos activos.",
      calendar: "Calendario mensual con tus journals.",
      shortcuts: "Botones personalizados para abrir notas, links o comandos.",
      quick_actions: "Atajos rapidos para crear notas y journals.",
      control_center: "Switches, sliders, acciones tactiles y estado de plugins populares.",
      notebooks: "Tus cuadernos como portadas tipo libro.",
      recent: "Notas recientemente abiertas.",
      pinned: "Notas fijas embebidas.",
      tasks: "Tablero kanban de tasks.",
      pet: "Mascota cozy que muestra consejos para usar mejor el dashboard.",
      customization: "Panel de personalizacion del dashboard.",
    };

    const updateHint = () => {
      typeHint.setText(this.plugin.t(PANEL_HINTS[typeSelect.value] || ""));
    };

    typeSelect.addEventListener("change", updateHint);
    // Por defecto vault_note primero, luego collection
    typeSelect.value = availablePanels.find((item) => item.type === "vault_note")?.type
      || availablePanels.find((item) => item.type === "collection")?.type
      || availablePanels[0]?.type
      || "collection";
    updateHint();

    const actions = contentEl.createDiv({ cls: "cozy-nest-modal-actions" });
    const cancelButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Cancelar",
    });
    cancelButton.addEventListener("click", () => this.close());

    const addButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button mod-cta",
      text: "Agregar",
    });
    addButton.addEventListener("click", async () => {
      // La ventana se ubica sola en el primer slot libre del grid.
      await this.plugin.addPanel(typeSelect.value);
      this.close();
    });
    this.plugin.translateElement(contentEl);
  }

  onClose() {
    this.contentEl.empty();
  }
}

class NotebookBrowserModal extends Modal {
  constructor(app, plugin, notebook) {
    super(app);
    this.plugin = plugin;
    this.notebook = notebook;
    this.items = [];
    this.query = "";
    this.viewMode = normalizeNotebookBrowserViewMode(this.plugin.settings.notebookBrowserViewMode, "cards");
  }

  createButton(parent, label, onClick, isPrimary = false) {
    const button = parent.createEl("button", {
      cls: `cozy-nest-inline-button${isPrimary ? " mod-cta" : ""}`,
      text: label,
    });
    this.plugin.applyThemeFrameAsset(button, "buttonFrame", { defaultRadius: 999 });
    button.addEventListener("click", onClick);
    return button;
  }

  async onOpen() {
    this.modalEl.addClass("cozy-nest-notebook-browser-modal");
    this.modalEl.style.setProperty("width", "min(1280px, 96vw)");
    this.modalEl.style.setProperty("max-width", "1280px");
    const { contentEl } = this;
    contentEl.empty();
    contentEl.addClass("cozy-nest-modal", "cozy-nest-notebook-browser");
    const activeThemePack = this.plugin.getActiveThemePack();
    contentEl.setAttr("data-theme-pack", activeThemePack.id);
    contentEl.setAttr("data-theme-preset", this.plugin.settings.themePreset);
    contentEl.setAttr("data-language", this.plugin.getLanguage());
    contentEl.setAttr("data-ui-scale", this.plugin.settings.uiScalePreset);
    contentEl.setAttr("data-notebook-size", this.plugin.settings.notebookSizePreset);
    this.plugin.applyThemePackTokens(contentEl);
    this.plugin.applyThemeFrameAsset(contentEl, "panelMain", { defaultRadius: 18 });

    const header = contentEl.createDiv({ cls: "cozy-nest-browser-header" });
    const copy = header.createDiv({ cls: "cozy-nest-browser-copy" });
    copy.createEl("div", { cls: "cozy-nest-kicker", text: "Cuaderno" });
    copy.createEl("h2", { text: this.notebook.label });
    copy.createEl("p", {
      cls: "cozy-nest-modal-copy",
      text: this.plugin.getNotebookDisplayPath(this.notebook.folder),
    });

    const actions = header.createDiv({ cls: "cozy-nest-browser-actions" });
    this.createButton(actions, "Abrir hub", async () => {
      await this.plugin.openGroupHub(this.notebook);
      this.close();
    }, true);
    const viewActions = actions.createDiv({ cls: "cozy-nest-browser-view-toggle" });
    this.cardsViewButton = this.createButton(viewActions, "Notas", () => {
      this.setViewMode("cards");
    }, this.viewMode === "cards");
    this.listViewButton = this.createButton(viewActions, "Lista", () => {
      this.setViewMode("list");
    }, this.viewMode === "list");

    const searchRow = contentEl.createDiv({ cls: "cozy-nest-browser-search-row" });
    searchRow.createEl("span", {
      cls: "cozy-nest-browser-search-caption",
      text: "Buscar nota",
    });
    this.searchInput = searchRow.createEl("input", {
      cls: "cozy-nest-browser-search",
      attr: {
        type: "search",
        placeholder: "Buscar por nombre, carpeta o texto...",
      },
    });
    this.searchInput.addEventListener("input", () => {
      this.query = this.searchInput.value.trim().toLowerCase();
      this.renderItems();
    });

    this.summaryEl = contentEl.createEl("p", {
      cls: "cozy-nest-browser-summary cozy-nest-modal-copy",
      text: "Cargando notas del cuaderno...",
    });

    this.listEl = contentEl.createDiv({ cls: "cozy-nest-paper-list" });
    this.listEl.createEl("p", {
      cls: "cozy-nest-empty-state",
      text: "Leyendo notas...",
    });

    this.items = await this.plugin.getNotebookBrowserItems(this.notebook);
    this.renderItems();
    this.updateViewButtons();
    this.plugin.translateElement(contentEl);
    window.setTimeout(() => this.searchInput?.focus(), 30);
  }

  updateViewButtons() {
    if (this.cardsViewButton instanceof HTMLElement) {
      this.cardsViewButton.toggleClass("is-current", this.viewMode === "cards");
      this.cardsViewButton.classList.toggle("mod-cta", this.viewMode === "cards");
    }
    if (this.listViewButton instanceof HTMLElement) {
      this.listViewButton.toggleClass("is-current", this.viewMode === "list");
      this.listViewButton.classList.toggle("mod-cta", this.viewMode === "list");
    }
  }

  setViewMode(mode) {
    const nextMode = normalizeNotebookBrowserViewMode(mode, "cards");
    if (nextMode === this.viewMode) {
      return;
    }
    this.viewMode = nextMode;
    this.plugin.settings.notebookBrowserViewMode = nextMode;
    void this.plugin.savePluginSettings();
    this.updateViewButtons();
    this.renderItems();
  }

  renderItems() {
    if (!this.listEl || !this.summaryEl) {
      return;
    }

    const query = this.query;
    const items = !query
      ? this.items
      : this.items.filter((item) => {
          const haystack = [item.file.basename, item.file.path, item.preview].join(" ").toLowerCase();
          return haystack.includes(query);
        });

    this.summaryEl.setText(
      query
        ? `${items.length} resultado${items.length === 1 ? "" : "s"} para "${this.searchInput.value.trim()}".`
         : `${items.length} elemento${items.length === 1 ? "" : "s"} dentro del cuaderno.`,
    );

    this.listEl.empty();
    this.listEl.toggleClass("is-list-view", this.viewMode === "list");

    if (!items.length) {
      this.listEl.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: query
          ? "No encontré notas que coincidan con esa búsqueda."
          : "Este cuaderno todavía está vacío. Crea la primera nota desde el Centro de controles o arrástrala desde el lateral.",
      });
      this.plugin.translateElement(this.contentEl);
      return;
    }

    items.forEach((item) => {
      const paper = this.listEl.createEl("button", {
        cls: "cozy-nest-paper-note",
        attr: {
          type: "button",
          title: item.file.path,
          "aria-label": `Abrir ${item.file.basename}`,
        },
      });
      paper.style.setProperty("--paper-tilt", "0deg");
      paper.setAttr("data-kind", item.kind || "note");
      paper.style.setProperty("--paper-accent", item.palette?.accent || DEFAULT_NOTE_KIND_COLORS.note);
      paper.style.setProperty("--paper-top", item.palette?.top || rgba(DEFAULT_NOTE_KIND_COLORS.note, 0.2));
      paper.style.setProperty("--paper-bottom", item.palette?.bottom || rgba(DEFAULT_NOTE_KIND_COLORS.note, 0.12));
      paper.style.setProperty("--paper-border", item.palette?.border || rgba(DEFAULT_NOTE_KIND_COLORS.note, 0.22));
      paper.style.setProperty("--paper-line", item.palette?.line || rgba(DEFAULT_NOTE_KIND_COLORS.note, 0.14));
      paper.style.setProperty("--paper-corner-a", item.palette?.cornerA || rgba(DEFAULT_NOTE_KIND_COLORS.note, 0.28));
      paper.style.setProperty("--paper-corner-b", item.palette?.cornerB || rgba(DEFAULT_NOTE_KIND_COLORS.note, 0.12));
      if (item.kind === "image") {
        paper.addClass("has-image-preview");
      }
      paper.addEventListener("click", async () => {
        await this.plugin.openFile(item.file);
        this.close();
      });

      if (item.kind === "image") {
        paper.createEl("img", {
          cls: "cozy-nest-paper-image-preview",
          attr: {
            src: this.app.vault.getResourcePath(item.file),
            alt: item.file.basename,
            loading: "lazy",
          },
        });
      }

      const body = paper.createDiv({ cls: "cozy-nest-paper-body" });
      const meta = body.createDiv({ cls: "cozy-nest-paper-meta" });
      meta.createSpan({ cls: "cozy-nest-paper-kind", text: item.kindLabel });
      meta.createSpan({
        cls: "cozy-nest-paper-date",
        text: formatCompactDate(new Date(item.file.stat?.mtime || Date.now()), this.plugin.getLocale()),
      });
      body.createEl("strong", {
        cls: "cozy-nest-paper-title",
        text: item.file.basename,
      });
      if (item.preview) {
        body.createEl("p", {
          cls: "cozy-nest-paper-copy",
          text: item.preview,
        });
      }
      const footer = body.createDiv({ cls: "cozy-nest-paper-footer" });
      footer.createSpan({ cls: "cozy-nest-paper-path", text: item.pathLabel });
      footer.createSpan({ cls: "cozy-nest-paper-open", text: "Abrir" });
    });
    this.plugin.translateElement(this.contentEl);
  }

  onClose() {
    this.contentEl.empty();
  }
}

class FileSuggestModal extends FuzzySuggestModal {
  constructor(app, onChoose) {
    super(app);
    this.onChoose = onChoose;
    const plugin = getActiveNestBoardPlugin(app);
    this.setPlaceholder(plugin?.t("Buscar nota del vault...") || "Buscar nota del vault...");
  }

  getItems() {
    return this.app.vault.getMarkdownFiles().sort((a, b) => b.stat.mtime - a.stat.mtime);
  }

  getItemText(file) {
    return file.path;
  }

  onChooseItem(file) {
    this.onChoose(file);
  }
}

class ImageSuggestModal extends FuzzySuggestModal {
  constructor(app, onChoose) {
    super(app);
    this.onChoose = onChoose;
    const plugin = getActiveNestBoardPlugin(app);
    this.setPlaceholder(plugin?.t("Buscar imagen del vault...") || "Buscar imagen del vault...");
  }

  getItems() {
    return this.app.vault
      .getFiles()
      .filter((file) => isImageExtension(file.extension))
      .sort((a, b) => b.stat.mtime - a.stat.mtime);
  }

  getItemText(file) {
    return file.path;
  }

  onChooseItem(file) {
    this.onChoose(file);
  }
}

class FolderSuggestModal extends FuzzySuggestModal {
  constructor(app, onChoose) {
    super(app);
    this.onChoose = onChoose;
    const plugin = getActiveNestBoardPlugin(app);
    this.setPlaceholder(plugin?.t("Buscar carpeta del vault...") || "Buscar carpeta del vault...");
  }

  getItems() {
    const folders = [];
    const walk = (folder) => {
      folders.push(folder);
      if (folder.children) {
        folder.children.forEach((c) => {
          if (c instanceof TFolder) walk(c);
        });
      }
    };
    walk(this.app.vault.getRoot());
    return folders;
  }

  getItemText(folder) {
    return folder.path || "/";
  }

  onChooseItem(folder) {
    this.onChoose(folder);
  }
}

/**
 * Auto-scroll helper para cuando el usuario arrastra una ventana o un archivo
 * del panel lateral cerca de los bordes del contenedor scrollable.
 *
 * Uso:
 *   const scroller = new EdgeAutoScroller();
 *   scroller.start(hostEl);          // al iniciar el drag
 *   scroller.update(event.clientY);  // en cada pointermove/dragover
 *   scroller.stop();                 // al terminar el drag (pointerup/drop/dragend)
 *
 * Se detiene automaticamente si el host sale del DOM.
 */
class EdgeAutoScroller {
  constructor(options = {}) {
    this.host = null;
    this.lastClientX = 0;
    this.lastClientY = 0;
    this.active = false;
    this.raf = null;
    this.onFrame = null;
    this.edgeSize = options.edgeSize || 80;
    this.maxSpeed = options.maxSpeed || 16;
  }

  start(host, onFrame = null) {
    this.stop();
    this.host = host instanceof HTMLElement ? host : null;
    this.onFrame = typeof onFrame === "function" ? onFrame : null;
  }

  update(clientX, clientY) {
    if (!this.host) return;
    if (clientY === undefined && clientX && typeof clientX === "object") {
      this.lastClientX = Number.isFinite(Number(clientX.clientX)) ? Number(clientX.clientX) : this.lastClientX;
      this.lastClientY = Number.isFinite(Number(clientX.clientY)) ? Number(clientX.clientY) : this.lastClientY;
    } else if (clientY === undefined) {
      this.lastClientY = Number.isFinite(Number(clientX)) ? Number(clientX) : this.lastClientY;
    } else {
      this.lastClientX = Number.isFinite(Number(clientX)) ? Number(clientX) : this.lastClientX;
      this.lastClientY = Number.isFinite(Number(clientY)) ? Number(clientY) : this.lastClientY;
    }
    if (!this.active) {
      this.active = true;
      this.tick();
    }
  }

  tick() {
    if (!this.active) return;
    if (!this.host || !this.host.isConnected) {
      this.active = false;
      this.raf = null;
      return;
    }
    const rect = this.host.getBoundingClientRect();
    const topDist = this.lastClientY - rect.top;
    const bottomDist = rect.bottom - this.lastClientY;
    let delta = 0;
    if (topDist < this.edgeSize && topDist > -this.edgeSize) {
      const strength = Math.max(0, 1 - topDist / this.edgeSize);
      delta = -this.maxSpeed * strength;
    } else if (bottomDist < this.edgeSize && bottomDist > -this.edgeSize) {
      const strength = Math.max(0, 1 - bottomDist / this.edgeSize);
      delta = this.maxSpeed * strength;
    }
    if (Math.abs(delta) > 0.1) {
      this.host.scrollTop += delta;
      if (typeof this.onFrame === "function") {
        try {
          this.onFrame({
            clientX: this.lastClientX,
            clientY: this.lastClientY,
            delta,
            host: this.host,
          });
        } catch (_) { /* noop */ }
      }
      this.raf = window.requestAnimationFrame(() => this.tick());
    } else {
      this.active = false;
      this.raf = null;
    }
  }

  stop() {
    this.active = false;
    this.onFrame = null;
    if (this.raf != null) {
      try { window.cancelAnimationFrame(this.raf); } catch (_) {}
      this.raf = null;
    }
  }
}

class NestBoardView extends ItemView {
  constructor(leaf, plugin) {
    super(leaf);
    this.plugin = plugin;
    this.currentMonth = startOfMonth(new Date());
    this.dashboardEditMode = false;
    this.notebookEditMode = false;
    this.selectedNotebookFolders = [];
    this.lastNotebookSelectionFolder = "";
    this.activeNotebookFolder = "";
    this.pendingExternalDropEntries = [];
    this.pendingExternalDropHint = null;
    this.externalDropPreviewTransfer = null;
    this.externalDropPreviewEntries = [];
    this.customizationSectionOpenState = new Map();
    this.edgeScroller = new EdgeAutoScroller();
    this.browserSessions = new Map();
    this.canvasImageBindings = new Map();
    this.timerBindings = new Map();
    this.timerUiInterval = null;
    this.scrollRestoreCleanup = null;
  }

  getViewType() {
    return VIEW_TYPE;
  }

  getDisplayText() {
    return "NestBoard";
  }

  getIcon() {
    return "home";
  }

  /**
   * Devuelve el contenedor scrollable de la vista. Es el host del dashboard
   * (la misma referencia que render() usa como `host`). Se usa para el auto-scroll
   * durante drags cerca de los bordes.
   */
  getScrollHost() {
    return this.contentEl instanceof HTMLElement ? this.contentEl : null;
  }

  cleanupScrollRestore() {
    if (typeof this.scrollRestoreCleanup === "function") {
      try { this.scrollRestoreCleanup(); } catch (_) {}
    }
    this.scrollRestoreCleanup = null;
  }

  disconnectDashboardObservers() {
    const root = this.contentEl?.querySelector?.(".cozy-nest-dashboard-root");
    try { root?._nestBoardTranslationObserver?.disconnect?.(); } catch (_) {}
    this.contentEl?.querySelectorAll?.(".cozy-nest-notebooks-panel").forEach((panel) => {
      try { panel?._cozyNestNotebookFitObserver?.disconnect?.(); } catch (_) {}
      if (panel?._cozyNestNotebookFitFrame != null) {
        try { window.cancelAnimationFrame(panel._cozyNestNotebookFitFrame); } catch (_) {}
      }
      panel._cozyNestNotebookFitObserver = null;
      panel._cozyNestNotebookFitFrame = null;
    });
  }

  async onOpen() {
    this.dashboardEditMode = Boolean(this.dashboardEditMode);
    this.render();
  }

  async onClose() {
    this.cleanupScrollRestore();
    this.disconnectDashboardObservers();
    this.stopPetLoop();
    this.stopTimerUiLoop();
    if (this.edgeScroller) {
      this.edgeScroller.stop();
    }
    this.detachEmbeddedLeaves({ preserveBrowserSessions: false });
  }

  detachEmbeddedLeaves(options = {}) {
    if (Array.isArray(this.embeddedLeaves)) {
      const preserveBrowserSessions = options?.preserveBrowserSessions === true;
      const activeBrowserPanelIds = new Set(
        (this.plugin?.settings?.panelLayout || [])
          .filter((panel) => panel?.type === "browser")
          .map((panel) => String(panel.id || "")),
      );
      const preservedLeaves = new Set();
      if (preserveBrowserSessions && this.browserSessions instanceof Map) {
        [...this.browserSessions.entries()].forEach(([panelId, session]) => {
          if (activeBrowserPanelIds.has(panelId) && session?.leaf) {
            preservedLeaves.add(session.leaf);
            return;
          }
          this.releaseBrowserSession(panelId);
        });
      }
      // Cuando leaf.detach() transfiere el foco al panel Obsidian anterior,
      // se dispara un evento file-open para ese archivo. Si no lo suprimimos,
      // handleFileOpen → refreshViews → render → detach → file-open → loop infinito.
      // El flag _suppressFileOpenRefresh corta ese ciclo durante los ~300ms que
      // tarda Obsidian en procesar el detach + disparar el evento.
      this.plugin._suppressFileOpenRefresh = true;
      this.embeddedLeaves.forEach((leaf) => {
        if (preservedLeaves.has(leaf)) {
          return;
        }
        this.releaseCanvasImageScaling(leaf);
        try { leaf.detach && leaf.detach(); } catch (e) { /* noop */ }
      });
      window.setTimeout(() => {
        this.plugin._suppressFileOpenRefresh = false;
      }, 300);
      this.embeddedLeaves = [...preservedLeaves];
      if (!preserveBrowserSessions && this.browserSessions instanceof Map) {
        this.browserSessions.clear();
      }
      return;
    }
    this.embeddedLeaves = [];
  }

  releaseCanvasImageScaling(leaf) {
    const binding = this.canvasImageBindings instanceof Map
      ? this.canvasImageBindings.get(leaf)
      : null;
    if (!binding) {
      return;
    }
    try { binding.observer?.disconnect?.(); } catch (_) {}
    if (binding.host && binding.canvasGeometryHandler) {
      (binding.canvasGeometryEvents || []).forEach((eventName) => {
        try { binding.host.removeEventListener(eventName, binding.canvasGeometryHandler, true); } catch (_) {}
      });
    }
    if (binding.frame != null) {
      try { window.cancelAnimationFrame(binding.frame); } catch (_) {}
    }
    (binding.timers || []).forEach((timer) => {
      try { window.clearTimeout(timer); } catch (_) {}
    });
    this.canvasImageBindings.delete(leaf);
  }

  bindCanvasImageScaling(host, leaf) {
    if (!(host instanceof HTMLElement) || !leaf) {
      return;
    }
    if (!(this.canvasImageBindings instanceof Map)) {
      this.canvasImageBindings = new Map();
    }
    this.releaseCanvasImageScaling(leaf);

    const binding = {
      observer: null,
      frame: null,
      timers: [],
      host,
      canvasGeometryHandler: null,
      canvasGeometryEvents: [],
    };
    const syncCanvasGeometry = () => {
      const canvas = leaf?.view?.canvas;
      const wrapper = canvas?.wrapperEl;
      if (!(wrapper instanceof HTMLElement) || typeof canvas?.onResize !== "function") {
        return;
      }
      const liveRect = wrapper.getBoundingClientRect();
      const cachedRect = canvas.canvasRect;
      const liveCenterX = liveRect.left + liveRect.width / 2;
      const liveCenterY = liveRect.top + liveRect.height / 2;
      const geometryChanged = !cachedRect
        || Math.abs((Number(cachedRect.cx) || 0) - liveCenterX) > 0.5
        || Math.abs((Number(cachedRect.cy) || 0) - liveCenterY) > 0.5
        || Math.abs((Number(cachedRect.width) || 0) - liveRect.width) > 0.5
        || Math.abs((Number(cachedRect.height) || 0) - liveRect.height) > 0.5;
      if (geometryChanged) {
        canvas.onResize();
      }
    };
    const apply = () => {
      binding.frame = null;
      if (!host.isConnected) {
        this.releaseCanvasImageScaling(leaf);
        return;
      }
      syncCanvasGeometry();
      const canvas = leaf?.view?.canvas;
      const nodeValues = canvas?.nodes?.values?.();
      if (!nodeValues) {
        return;
      }
      Array.from(nodeValues).forEach((node) => {
        if (!this.plugin.prepareCanvasImageNode(node)) return;
        const image = node.contentEl?.querySelector?.("img") || node.nodeEl?.querySelector?.("img") || null;
        if (image && !image.dataset.cozyNestAspectRatioBound) {
          image.dataset.cozyNestAspectRatioBound = "true";
          image.addEventListener("load", () => this.plugin.prepareCanvasImageNode(node), { once: true });
        }
      });
    };
    const schedule = () => {
      if (binding.frame != null) {
        return;
      }
      binding.frame = window.requestAnimationFrame(apply);
    };

    binding.canvasGeometryHandler = () => syncCanvasGeometry();
    binding.canvasGeometryEvents = ["wheel", "dblclick", "contextmenu", "pointerdown", "dragover", "drop"];
    binding.canvasGeometryEvents.forEach((eventName) => {
      host.addEventListener(eventName, binding.canvasGeometryHandler, { capture: true });
    });

    binding.observer = new MutationObserver((records) => {
      const addedCanvasContent = records.some((record) => Array.from(record.addedNodes || []).some((node) => (
        node instanceof Element
        && (node.matches?.(".canvas-node, .canvas-node-content, img") || node.querySelector?.(".canvas-node, .canvas-node-content, img"))
      )));
      if (addedCanvasContent) schedule();
    });
    binding.observer.observe(host, { childList: true, subtree: true });
    binding.timers = [0, 160].map((delay) => window.setTimeout(schedule, delay));
    this.canvasImageBindings.set(leaf, binding);
  }

  getPanelScrollTargets(slot) {
    if (!(slot instanceof HTMLElement)) {
      return [];
    }
    const selectors = [
      ".cozy-nest-panel-slot-body",
      ".cozy-nest-panel",
      ".cozy-nest-panel-body",
      ".cozy-nest-vault-note-editor",
      ".cozy-nest-native-graph-host",
      ".cozy-nest-graph-panel .view-content",
      ".cozy-nest-embedded-leaf .view-content",
      ".cozy-nest-embedded-leaf .cm-scroller",
      ".cozy-nest-embedded-leaf .markdown-preview-view",
      ".cozy-nest-folder-list",
      ".cozy-nest-folder-content",
      ".cozy-nest-folder-detail",
      ".cozy-nest-notebook-list-content",
    ];
    const targets = [];
    slot.querySelectorAll(selectors.join(",")).forEach((element) => {
      if (element instanceof HTMLElement && !targets.includes(element)) {
        targets.push(element);
      }
    });
    return targets;
  }

  getPanelScrollKey(panelId, element, index) {
    const classes = element instanceof HTMLElement
      ? [...element.classList]
          .filter((className) => (
            className.startsWith("cozy-nest-") ||
            className === "cm-scroller" ||
            className === "markdown-preview-view" ||
            className === "view-content"
          ))
          .slice(0, 4)
          .join(".")
      : "";
    return `${panelId}:${index}:${classes || "scroll"}`;
  }

  capturePanelScrollPositions() {
    const positions = new Map();
    this.contentEl?.querySelectorAll?.(".cozy-nest-panel-slot[data-panel-id]").forEach((slot) => {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const panelId = slot.getAttribute("data-panel-id");
      if (!panelId) {
        return;
      }
      this.getPanelScrollTargets(slot).forEach((element, index) => {
        const top = Math.round(element.scrollTop || 0);
        const left = Math.round(element.scrollLeft || 0);
        if (top > 0 || left > 0) {
          positions.set(this.getPanelScrollKey(panelId, element, index), { top, left });
        }
      });
    });
    return positions;
  }

  restorePanelScrollPositions(positions) {
    if (!(positions instanceof Map) || !positions.size) {
      return;
    }
    this.contentEl?.querySelectorAll?.(".cozy-nest-panel-slot[data-panel-id]").forEach((slot) => {
      if (!(slot instanceof HTMLElement)) {
        return;
      }
      const panelId = slot.getAttribute("data-panel-id");
      if (!panelId) {
        return;
      }
      this.getPanelScrollTargets(slot).forEach((element, index) => {
        const target = positions.get(this.getPanelScrollKey(panelId, element, index));
        if (!target) {
          return;
        }
        try {
          element.scrollTop = target.top;
          element.scrollLeft = target.left;
        } catch (_) {
          /* noop */
        }
      });
    });
  }

  schedulePanelScrollRestore(positions) {
    if (!(positions instanceof Map) || !positions.size || typeof window === "undefined") {
      return;
    }
    const restore = () => this.restorePanelScrollPositions(positions);
    if (window.requestAnimationFrame) {
      window.requestAnimationFrame(() => window.requestAnimationFrame(restore));
    }
    [40, 140, 320, 700, 1200].forEach((delay) => {
      window.setTimeout(restore, delay);
    });
  }

  consumeCollectionAutoFitRequest(panelId) {
    const id = String(panelId || "");
    const pending = this.plugin?.pendingCollectionAutoFitPanelIds;
    if (!id || !(pending instanceof Set) || !pending.has(id)) {
      return false;
    }
    pending.delete(id);
    return true;
  }

  async isKanbanBoardFile(file) {
    if (!(file instanceof TFile) || file.extension !== "md") {
      return false;
    }
    try {
      const cache = this.plugin.app.metadataCache?.getFileCache?.(file);
      const frontmatter = cache?.frontmatter;
      if (frontmatter && String(frontmatter["kanban-plugin"] || "").trim().toLowerCase() === "board") {
        return true;
      }
    } catch (_) {
      /* noop */
    }
    try {
      const content = await this.plugin.app.vault.cachedRead(file);
      return /(?:^|\n)kanban-plugin:\s*board(?:\s|$)/iu.test(String(content || ""));
    } catch (_) {
      return false;
    }
  }

  async getNativeFileViewStateCandidates(file) {
    const candidates = [];
    if (await this.isKanbanBoardFile(file)) {
      candidates.push({ type: "kanban", state: { file: file.path } });
    }
    if (file instanceof TFile && file.extension === "md") {
      const defaultMode =
        this.plugin.app?.vault?.getConfig?.("defaultViewMode") === "preview"
          ? "preview"
          : "source";
      const livePreview = this.plugin.app?.vault?.getConfig?.("livePreview") !== false;
      candidates.push({
        type: "markdown",
        state: {
          file: file.path,
          mode: defaultMode,
          source: !livePreview && defaultMode === "source",
        },
      });
    }
    if (file instanceof TFile && file.extension !== "md") {
      try {
        const registeredType = this.plugin.app?.viewRegistry?.getViewTypeByExtension?.(file.extension);
        if (typeof registeredType === "string" && registeredType.trim()) {
          candidates.push({ type: registeredType, state: { file: file.path } });
        }
      } catch (_) {}
    }
    if (file instanceof TFile && file.extension === "base") {
      ["bases", "base"].forEach((type) => {
        if (!candidates.some((candidate) => candidate.type === type)) {
          candidates.push({ type, state: { file: file.path } });
        }
      });
    }
    return candidates;
  }

  async mountNativeFileView(host, file, options = {}) {
    if (!(host instanceof HTMLElement) || !(file instanceof TFile) || typeof WorkspaceLeaf !== "function") {
      return false;
    }
    if (!Array.isArray(this.embeddedLeaves)) {
      this.embeddedLeaves = [];
    }

    const leaf = new WorkspaceLeaf(this.plugin.app);
    leaf.containerEl.addClass("cozy-nest-embedded-leaf");
    if (options.leafClass) {
      String(options.leafClass).split(/\s+/u).filter(Boolean).forEach((className) => {
        leaf.containerEl.addClass(className);
      });
    }
    host.appendChild(leaf.containerEl);
    this.embeddedLeaves.push(leaf);

    const candidates = Array.isArray(options.viewStates) && options.viewStates.length
      ? options.viewStates
      : await this.getNativeFileViewStateCandidates(file);
    let loaded = false;
    let lastError = null;
    for (const candidate of candidates) {
      try {
        await leaf.setViewState({ ...candidate, active: false });
        loaded = true;
        break;
      } catch (error) {
        lastError = error;
      }
    }

    if (!loaded && typeof leaf.openFile === "function") {
      try {
        await leaf.openFile(file, { active: false });
        loaded = true;
      } catch (error) {
        lastError = error;
      }
    }

    if (!loaded) {
      try { leaf.detach(); } catch (_) {}
      const index = this.embeddedLeaves.indexOf(leaf);
      if (index >= 0) {
        this.embeddedLeaves.splice(index, 1);
      }
      if (lastError) {
        console.warn("[cozy-nest] No se pudo montar vista nativa embebida.", lastError);
      }
      return false;
    }

    [80, 260, 700].forEach((delay) => {
      window.setTimeout(() => {
        try { this.plugin.app.workspace.trigger("resize"); } catch (_) {}
        try { leaf.view?.onResize?.(); } catch (_) {}
        try {
          const editor = leaf?.view?.editor;
          if (editor && typeof editor.refresh === "function") {
            editor.refresh();
          }
        } catch (_) {}
      }, delay);
    });
    return true;
  }

  releaseEmbeddedLeaf(leaf, options = {}) {
    if (!leaf) {
      return;
    }
    this.releaseCanvasImageScaling(leaf);
    if (options?.preserveBrowserSession !== true && this.browserSessions instanceof Map) {
      [...this.browserSessions.entries()].forEach(([panelId, session]) => {
        if (session?.leaf === leaf) {
          if (session.saveTimer) window.clearTimeout(session.saveTimer);
          this.browserSessions.delete(panelId);
        }
      });
    }
    try { leaf.detach?.(); } catch (_) {}
    const index = Array.isArray(this.embeddedLeaves) ? this.embeddedLeaves.indexOf(leaf) : -1;
    if (index >= 0) {
      this.embeddedLeaves.splice(index, 1);
    }
  }

  releaseBrowserSession(panelId) {
    const id = String(panelId || "");
    const session = this.browserSessions instanceof Map ? this.browserSessions.get(id) : null;
    if (!session) {
      return;
    }
    if (session.saveTimer) window.clearTimeout(session.saveTimer);
    this.browserSessions.delete(id);
    this.releaseEmbeddedLeaf(session.leaf, { preserveBrowserSession: true });
  }

  getWebViewerCurrentUrl(leaf, fallback = "") {
    const webview = this.getNativeWebViewElement(leaf);
    try {
      const current = typeof webview?.getURL === "function" ? webview.getURL() : "";
      return normalizeBrowserUrl(current) || normalizeBrowserUrl(fallback);
    } catch (_) {
      return normalizeBrowserUrl(fallback);
    }
  }

  bindBrowserSession(panelId, leaf, onUrlChanged = null) {
    const id = String(panelId || "");
    if (!id || !leaf || !(this.browserSessions instanceof Map)) {
      return null;
    }
    let session = this.browserSessions.get(id);
    if (!session || session.leaf !== leaf) {
      session = { leaf, currentUrl: "", onUrlChanged: null, saveTimer: null, listenersAttached: false };
      this.browserSessions.set(id, session);
    }
    session.onUrlChanged = typeof onUrlChanged === "function" ? onUrlChanged : null;
    const webview = this.getNativeWebViewElement(leaf);
    if (webview && !session.listenersAttached) {
      const handleNavigation = (event) => {
        const nextUrl = normalizeBrowserUrl(event?.url || this.getWebViewerCurrentUrl(leaf, session.currentUrl));
        if (!nextUrl) return;
        session.currentUrl = nextUrl;
        try { session.onUrlChanged?.(nextUrl); } catch (_) {}
        if (session.saveTimer) window.clearTimeout(session.saveTimer);
        session.saveTimer = window.setTimeout(() => {
          session.saveTimer = null;
          void this.plugin.savePanelWebUrl(id, nextUrl);
        }, 350);
      };
      try { webview.addEventListener?.("did-navigate", handleNavigation); } catch (_) {}
      try { webview.addEventListener?.("did-navigate-in-page", handleNavigation); } catch (_) {}
      session.listenersAttached = true;
    }
    session.currentUrl = this.getWebViewerCurrentUrl(leaf, session.currentUrl);
    return session;
  }

  async mountNativeWebViewer(host, url, options = {}) {
    if (!(host instanceof HTMLElement) || typeof WorkspaceLeaf !== "function") {
      return null;
    }
    if (!Array.isArray(this.embeddedLeaves)) {
      this.embeddedLeaves = [];
    }

    const panelId = String(options?.panelId || "");
    const reuseSession = options?.reuseSession !== false;
    const existingSession = panelId && this.browserSessions instanceof Map
      ? this.browserSessions.get(panelId)
      : null;
    if (reuseSession && existingSession?.leaf) {
      host.appendChild(existingSession.leaf.containerEl);
      if (!this.embeddedLeaves.includes(existingSession.leaf)) {
        this.embeddedLeaves.push(existingSession.leaf);
      }
      this.enableWebViewerImageDragging(existingSession.leaf);
      return existingSession.leaf;
    }
    if (panelId && existingSession) {
      this.releaseBrowserSession(panelId);
    }

    const leaf = new WorkspaceLeaf(this.plugin.app);
    leaf.containerEl.addClass("cozy-nest-embedded-leaf", "cozy-nest-webviewer-leaf");
    host.appendChild(leaf.containerEl);
    this.embeddedLeaves.push(leaf);

    try {
      await leaf.setViewState({
        type: "webviewer",
        active: false,
        state: {
          url,
          navigate: true,
        },
      });
      if (leaf.view?.getViewType?.() !== "webviewer") {
        throw new Error("Web viewer is unavailable");
      }
      this.enableWebViewerImageDragging(leaf);
      if (panelId) {
        const session = this.bindBrowserSession(panelId, leaf);
        if (session) session.currentUrl = normalizeBrowserUrl(url);
      }
    } catch (error) {
      this.releaseEmbeddedLeaf(leaf);
      console.warn("[cozy-nest] No se pudo montar Web viewer.", error);
      return null;
    }

    [80, 260, 700].forEach((delay) => {
      window.setTimeout(() => {
        try { this.plugin.app.workspace.trigger("resize"); } catch (_) {}
        try { leaf.view?.onResize?.(); } catch (_) {}
      }, delay);
    });
    return leaf;
  }

  enableWebViewerImageDragging(leaf) {
    const webview = this.getNativeWebViewElement(leaf);
    if (!webview || typeof webview.executeJavaScript !== "function") {
      return;
    }
    const installBridge = () => {
      try {
        const execution = webview.executeJavaScript(`(() => {
        if (window.__nestBoardImageDragBridge) return true;
        if (/^(accounts\\.google\\.|login\\.microsoftonline\\.|appleid\\.apple\\.)/iu.test(location.hostname)) return false;
        window.__nestBoardImageDragBridge = true;
        const imageUrl = (image) => String(
          image?.currentSrc
          || image?.src
          || image?.getAttribute?.('data-src')
          || image?.getAttribute?.('data-original')
          || ''
        ).trim();
        const prepare = (root = document) => {
          root.querySelectorAll?.('img').forEach((image) => {
            const src = imageUrl(image);
            if (/^https?:\\/\\//iu.test(src)) image.setAttribute('draggable', 'true');
          });
        };
        prepare();
        new MutationObserver((records) => {
          records.forEach((record) => record.addedNodes.forEach((node) => {
            if (node?.nodeType === 1) prepare(node);
          }));
        }).observe(document.documentElement, { childList: true, subtree: true });
        document.addEventListener('dragstart', (event) => {
          const path = typeof event.composedPath === 'function' ? event.composedPath() : [event.target];
          let image = path.find((node) => node?.tagName === 'IMG') || null;
          if (!image && event.target?.querySelector) image = event.target.querySelector('img');
          const src = imageUrl(image);
          if (!/^https?:\\/\\//iu.test(src) || !event.dataTransfer) return;
          event.dataTransfer.effectAllowed = 'copy';
          event.dataTransfer.setData('text/uri-list', src);
          event.dataTransfer.setData('text/plain', src);
          event.dataTransfer.setData('text/html', '<img src="' + src.replace(/"/gu, '&quot;') + '">');
          event.stopImmediatePropagation();
        }, true);
        return true;
        })()`, true);
        Promise.resolve(execution).catch((error) => {
          console.warn("[cozy-nest] No se pudo preparar el arrastre de imagenes web.", error);
        });
      } catch (error) {
        console.warn("[cozy-nest] El visor web todavia no esta listo para preparar el arrastre.", error);
      }
    };
    try { webview.addEventListener?.("dom-ready", installBridge); } catch (_) {}
    window.setTimeout(installBridge, 180);
  }

  getNativeWebViewElement(leaf) {
    return leaf?.view?.webview
      || leaf?.view?.webviewEl
      || leaf?.containerEl?.querySelector?.("webview")
      || null;
  }

  async collectVisibleWebViewerImages(leaf) {
    const webview = this.getNativeWebViewElement(leaf);
    if (!webview || typeof webview.executeJavaScript !== "function") {
      return [];
    }
    const images = await webview.executeJavaScript(`(() => {
      const seen = new Set();
      return Array.from(document.images)
        .map((image) => {
          const src = String(image.currentSrc || image.src || image.getAttribute('data-src') || '').trim();
          const rect = image.getBoundingClientRect();
          return {
            src,
            alt: String(image.alt || '').trim().slice(0, 160),
            width: Math.max(Number(image.naturalWidth || 0), Math.round(rect.width || 0)),
            height: Math.max(Number(image.naturalHeight || 0), Math.round(rect.height || 0)),
            visible: rect.bottom >= 0 && rect.right >= 0 && rect.top <= innerHeight && rect.left <= innerWidth,
          };
        })
        .filter((item) => {
          if (!item.visible || !/^https?:\\/\\//iu.test(item.src) || item.width < 120 || item.height < 120 || seen.has(item.src)) return false;
          seen.add(item.src);
          return true;
        })
        .sort((left, right) => (right.width * right.height) - (left.width * left.height))
        .slice(0, 48);
    })()`, true);
    return Array.isArray(images) ? images : [];
  }

  async openNativeWebViewerTab(url) {
    const normalizedUrl = normalizeBrowserUrl(url);
    if (!normalizedUrl) {
      return false;
    }
    const leaf = this.plugin.app.workspace.getLeaf("tab");
    try {
      await leaf.setViewState({
        type: "webviewer",
        active: true,
        state: {
          url: normalizedUrl,
          navigate: true,
        },
      });
      this.enableWebViewerImageDragging(leaf);
      this.plugin.app.workspace.revealLeaf?.(leaf);
      return true;
    } catch (error) {
      try { leaf.detach?.(); } catch (_) {}
      console.warn("[cozy-nest] No se pudo abrir Web viewer.", error);
      new Notice("No pude abrir el visor web de Obsidian. Activa Web viewer en Ajustes > Plugins principales.");
      return false;
    }
  }

  scheduleCollectionAutoFit(panelItem, panel) {
    if (!panelItem || panelItem.type !== "collection" || !(panel instanceof HTMLElement) || typeof window === "undefined") {
      return;
    }
    const panelId = String(panelItem.id || "");
    if (!panelId) {
      return;
    }
    if (!this.collectionAutoFitTimers) {
      this.collectionAutoFitTimers = new Map();
    }
    const previousTimers = this.collectionAutoFitTimers.get(panelId) || [];
    previousTimers.forEach((timer) => window.clearTimeout(timer));
    if (!this.collectionAutoFitUpdatingIds) {
      this.collectionAutoFitUpdatingIds = new Set();
    }

    const fit = () => {
      if (!panel.isConnected) {
        return;
      }
      if (this.collectionAutoFitUpdatingIds.has(panelId)) {
        return;
      }
      const metrics = this.getBoardGridMetrics(this.boardEl);
      if (!metrics) {
        return;
      }
      const currentRows = normalizePanelGridHeight(panelItem.gridH, panelHeightToGridRows(panelItem.height));
      const desiredHeight = Math.ceil(panel.scrollHeight + 12);
      const viewportCap = Math.max(18, Math.round(((window.innerHeight || 900) * 1.15) / Math.max(metrics.rowHeight + metrics.gap, 1)));
      const maxRows = Math.min(42, viewportCap);
      const targetRows = clamp(
        Math.ceil((desiredHeight + metrics.gap) / Math.max(metrics.rowHeight + metrics.gap, 1)),
        currentRows,
        maxRows,
      );
      if (targetRows <= currentRows + 1) {
        return;
      }
      this.collectionAutoFitUpdatingIds.add(panelId);
      void this.plugin.updatePanel(panelItem.id, { gridH: targetRows }, { usePushDown: true })
        .finally(() => {
          window.setTimeout(() => {
            this.collectionAutoFitUpdatingIds?.delete(panelId);
          }, 500);
        });
    };
    const timers = [
      window.setTimeout(fit, 220),
      window.setTimeout(fit, 760),
    ];
    this.collectionAutoFitTimers.set(panelId, timers);
  }

  render() {
    const { contentEl } = this;
    const { settings } = this.plugin;
    const today = new Date();
    const notebooks = this.plugin.getNotebookGroups();
    const todayJournalPath = this.plugin.getJournalPathForDate(today);
    const todayJournalExists = Boolean(this.plugin.app.vault.getAbstractFileByPath(todayJournalPath));
    const petSummary = this.plugin.getPetSummary(todayJournalExists);

    // Preservar scroll para evitar el "salto" cada vez que algo re-renderiza.
    const host = contentEl;
    const prevScrollTop = host?.scrollTop || 0;
    const prevScrollLeft = host?.scrollLeft || 0;
    const prevPanelScrollPositions = this.capturePanelScrollPositions();
    // Tambien preservar scroll de la ventana por si el viewport se corre.
    const prevWindowScrollY = typeof window !== "undefined" ? window.scrollY || 0 : 0;

    this.cleanupScrollRestore();
    this.disconnectDashboardObservers();
    this.stopPetLoop();
    if (this.timerBindings instanceof Map) this.timerBindings.clear();
    this.detachEmbeddedLeaves({ preserveBrowserSessions: true });
    contentEl.empty();
    contentEl.addClass("cozy-nest-dashboard-host");

    const root = contentEl.createDiv({ cls: "cozy-nest-dashboard-root" });
    const activeThemePack = this.plugin.getActiveThemePack();
    root.setAttr("lang", this.plugin.getLanguage());
    root.setAttr("data-language", this.plugin.getLanguage());
    root.setAttr("data-theme-preset", settings.themePreset);
    root.setAttr("data-theme-pack", activeThemePack.id);
    root.setAttr("data-safe-mode", settings.safeMode ? "on" : "off");
    root.setAttr("data-ui-scale", settings.uiScalePreset);
    root.setAttr("data-panel-spacing", settings.panelSpacingPreset);
    root.setAttr("data-notebook-size", settings.notebookSizePreset);
    root.setAttr("data-sticky-size", settings.stickyNoteSizePreset);
    root.setAttr("data-embedded-bg", settings.embeddedNoteBackground);
    root.style.setProperty("--cozy-left-width", `${settings.leftPanelWidth}px`);
    root.style.setProperty("--cozy-right-width", `${settings.rightPanelWidth}px`);
    const globalPanelColor = normalizeOptionalColorHex(settings.globalPanelColor);
    const globalPanelOpacity = normalizePanelOpacityPercent(settings.globalPanelOpacity, DEFAULT_SETTINGS.globalPanelOpacity);
    if (globalPanelColor) {
      root.style.setProperty("--cozy-global-panel-bg", globalPanelColor);
    } else {
      root.style.removeProperty("--cozy-global-panel-bg");
    }
    root.style.setProperty("--cozy-global-panel-opacity", String(globalPanelOpacity));
    const spacingPreset = normalizePanelSpacingPreset(settings.panelSpacingPreset, DEFAULT_SETTINGS.panelSpacingPreset);
    const spacingValues = PANEL_SPACING_VALUES[spacingPreset];
    if (spacingValues) {
      root.style.setProperty("--cozy-board-gap", `${spacingValues.boardGap}px`);
      root.style.setProperty("--cozy-column-gap", `${spacingValues.columnGap}px`);
    } else {
      root.style.removeProperty("--cozy-board-gap");
      root.style.removeProperty("--cozy-column-gap");
    }
    this.plugin.applyThemePackTokens(root);
    // La animacion de entrada solo corre la primera vez que montamos el dashboard
    // en esta vista. En re-renders sucesivos (cambiar mes, mover panel, etc.) se omite
    // para no provocar el "parpadeo" molesto.
    if (!this.hasMountedOnce) {
      this.hasMountedOnce = true;
      root.addClass("is-initial-mount");
      window.setTimeout(() => { try { root.removeClass("is-initial-mount"); } catch (e) {} }, 900);
    } else {
      // En los re-renders, suprimir transiciones durante el primer frame
      // para que los paneles no "animen" a su estado final (flicker).
      root.addClass("is-rerendering");
      const clearRerender = () => { try { root.removeClass("is-rerendering"); } catch (e) {} };
      if (typeof window !== "undefined" && window.requestAnimationFrame) {
        window.requestAnimationFrame(() => window.requestAnimationFrame(clearRerender));
      } else {
        window.setTimeout(clearRerender, 16);
      }
    }

    // Restaurar el scroll sin parpadeo visible.
    // Tecnica: listener "scroll" sincrono — se ejecuta ANTES de que el browser pinte,
    // asi que cualquier scroll programatico (CodeMirror focus, Obsidian internals) queda
    // neutralizado sin que el usuario vea ni un frame incorrecto.
    // El listener vive 800ms (cubre incluso CodeMirror lento) y se cancela al primer
    // scroll intencional del usuario (wheel / touchstart).
    this._cozyScrollTarget = { top: prevScrollTop, left: prevScrollLeft };
    let restoreActive = true;
    const restoreTimers = new Set();
    const snapScrollBack = () => {
      if (!restoreActive) return;
      try {
        if (host) {
          host.scrollTop = prevScrollTop;
          host.scrollLeft = prevScrollLeft;
        }
        if (typeof window !== "undefined" && Math.abs((window.scrollY || 0) - prevWindowScrollY) > 1) {
          window.scrollTo(window.scrollX || 0, prevWindowScrollY);
        }
      } catch (_) { /* noop */ }
    };
    const cancelScrollRestore = () => {
      if (!restoreActive) return;
      restoreActive = false;
      restoreTimers.forEach((timer) => {
        try { window.clearTimeout(timer); } catch (_) {}
      });
      restoreTimers.clear();
      ["wheel", "touchstart", "pointerdown", "keydown"].forEach((eventName) => {
        try { host?.removeEventListener(eventName, cancelScrollRestore); } catch (_) {}
      });
      if (this.scrollRestoreCleanup === cancelScrollRestore) {
        this.scrollRestoreCleanup = null;
      }
    };
    if (host && host.addEventListener) {
      // "scroll" se dispara sincrono antes del repaint — clave para evitar parpadeo
      host.addEventListener("wheel", cancelScrollRestore, { once: true, passive: true });
      // El usuario hace scroll intencional: soltamos el lock inmediatamente
      host.addEventListener("touchstart", cancelScrollRestore, { once: true, passive: true });
      host.addEventListener("pointerdown", cancelScrollRestore, { once: true, passive: true });
      host.addEventListener("keydown", cancelScrollRestore, { once: true, passive: true });
    }
    // RAF como primer disparo: cubre el layout inicial antes de que llegue algun scroll event
    if (typeof window !== "undefined" && window.requestAnimationFrame) {
      window.requestAnimationFrame(snapScrollBack);
    }
    [40, 120, 240].forEach((delay) => {
      const timer = window.setTimeout(() => {
        restoreTimers.delete(timer);
        snapScrollBack();
      }, delay);
      restoreTimers.add(timer);
    });
    // Apagar el lock automaticamente despues de 800ms para no interferir con scroll posterior
    const cleanupTimer = window.setTimeout(cancelScrollRestore, 280);
    restoreTimers.add(cleanupTimer);
    this.scrollRestoreCleanup = cancelScrollRestore;

    const frame = root.createDiv({ cls: "cozy-nest-frame" });
    this.plugin.applyThemeBackdrop(frame);
    this.attachBoardBackgroundInteraction(frame);
    // Unificamos edit mode: decoraciones movibles + posicion del fondo editable cuando esta activo.
    frame.toggleClass("is-dashboard-edit-mode", this.dashboardEditMode);
    frame.toggleClass("is-board-background-edit-mode", this.dashboardEditMode && Boolean(this.plugin.getBoardBackgroundUrl()));
    if (this.dashboardEditMode) {
      frame.createSpan({
        cls: "cozy-nest-edit-chip",
        text: "Modo edicion — movi ventanas, solta imagenes para el fondo",
      });
    }
    const header = frame.createDiv({ cls: "cozy-nest-header cozy-nest-panel" });
    this.plugin.applyThemeFrameAsset(header, "headerFrame", { fallbackKind: "panelMain", defaultRadius: 30 });
    const heroUrl = this.plugin.getHeroBackgroundUrl();
    if (heroUrl) {
      header.addClass("has-hero-image");
      header.style.setProperty("--cozy-hero-image", `url("${heroUrl}")`);
      header.style.setProperty("--cozy-hero-pos-x", `${settings.heroImagePositionX}%`);
      header.style.setProperty("--cozy-hero-pos-y", `${settings.heroImagePositionY}%`);
    }
    this.attachHeaderBackgroundInteraction(header);
    const headerMain = header.createDiv({ cls: "cozy-nest-header-main" });
    headerMain.createEl("div", { cls: "cozy-nest-kicker", text: "Cozy dashboard" });
    headerMain.createEl("h1", { text: settings.dashboardTitle });
    headerMain.createEl("p", { cls: "cozy-nest-header-copy", text: settings.subtitle });

    const headerActions = header.createDiv({ cls: "cozy-nest-header-actions" });
    const dashboardProfiles = this.plugin.getDashboardProfiles();
    const activeProfile = this.plugin.getActiveDashboardProfile();
    const headerProfileRow = headerActions.createDiv({ cls: "cozy-nest-dashboard-profile-row" });
    dashboardProfiles.forEach((profile) => {
      const button = this.createInlineButton(headerProfileRow, profile.label, async () => {
        if (profile.id === this.plugin.settings.activeDashboardProfileId) {
          return;
        }
        await this.plugin.activateDashboardProfile(profile.id);
      }, profile.id === this.plugin.settings.activeDashboardProfileId);
      if (profile.id === this.plugin.settings.activeDashboardProfileId) {
        button.addClass("is-current");
      }
      button.setAttr("title", `Abrir dashboard ${profile.label}. Click derecho para renombrar.`);
      button.addEventListener("contextmenu", (event) => {
        event.preventDefault();
        event.stopPropagation();
        const menu = new Menu();
        menu.addItem((item) => {
          item.setTitle(this.plugin.t("Renombrar tablero"));
          item.setIcon("pencil");
          item.onClick(() => { void this.plugin.promptAndRenameDashboardProfile(profile.id); });
        });
        menu.showAtMouseEvent(event);
      });
    });
    if (this.dashboardEditMode) {
      this.createInlineButton(headerActions, "Listo", () => {
        this.dashboardEditMode = false;
        this.render();
      }, true);
    }
    const headerMenuActions = [
      {
        title: "Agregar ventana",
        icon: "plus",
        onClick: () => {
          new AddWindowModal(this.app, this.plugin).open();
        },
      },
      this.dashboardEditMode ? {
        title: "Salir de edicion",
        icon: "check",
        onClick: () => {
          this.dashboardEditMode = false;
          this.render();
        },
      } : {
        title: "Editar dashboard",
        icon: "layout-dashboard",
        onClick: () => {
          this.dashboardEditMode = true;
          this.render();
        },
      },
      {
        title: "Guardar tablero",
        icon: "save",
        onClick: () => { void this.plugin.promptAndSaveDashboardProfile(); },
      },
      activeProfile ? {
        title: "Renombrar tablero",
        icon: "pencil",
        onClick: () => { void this.plugin.promptAndRenameDashboardProfile(activeProfile.id); },
      } : null,
      this.dashboardEditMode ? {
        title: "Agregar deco",
        icon: "sparkles",
        onClick: () => {
          new DecorationPickerModal(this.app, this.plugin, async (type) => {
            await this.plugin.addDecoration(type);
            this.render();
          }).open();
        },
      } : null,
      this.dashboardEditMode ? {
        title: "Fondo header",
        icon: "image",
        onClick: () => {
          new ImageSuggestModal(this.app, async (imageFile) => {
            await this.plugin.setHeroBackground(imageFile);
          }).open();
        },
      } : null,
      this.dashboardEditMode && heroUrl ? {
        title: "Quitar fondo header",
        icon: "x",
        onClick: () => { void this.plugin.clearHeroBackground(); },
      } : null,
      this.dashboardEditMode && this.plugin.getBoardBackgroundUrl() ? {
        title: "Quitar fondo base",
        icon: "x",
        onClick: () => { void this.plugin.clearBoardBackground(); },
      } : null,
      {
        title: "Ajustes",
        icon: "settings",
        onClick: () => this.plugin.openSettings(),
      },
    ].filter(Boolean);
    this.createHeaderMenuButton(headerActions, headerMenuActions);

    this.renderVaultExplorer(frame, notebooks);

    const board = frame.createDiv({ cls: "cozy-nest-board" });
    this.renderBoardLayout(board, root, {
      today,
      notebooks,
      todayJournalExists,
      petSummary,
    });
    this.renderDecorationLayer(board);
    this.plugin.translateElement(root);
    this.schedulePanelScrollRestore(prevPanelScrollPositions);
  }

  getDashboardRenderContext() {
    const today = new Date();
    const notebooks = this.plugin.getNotebookGroups();
    const todayJournalPath = this.plugin.getJournalPathForDate(today);
    const todayJournalExists = Boolean(this.plugin.app.vault.getAbstractFileByPath(todayJournalPath));
    return {
      today,
      notebooks,
      todayJournalExists,
      petSummary: this.plugin.getPetSummary(todayJournalExists),
    };
  }

  syncPanelSlotLayout(slot, panelItem) {
    if (!(slot instanceof HTMLElement) || !panelItem) return;
    slot.style.setProperty("--cozy-panel-grid-column-start", String((panelItem.gridX || 0) + 1));
    slot.style.setProperty("--cozy-panel-grid-column-span", String(panelItem.gridW || 3));
    slot.style.setProperty("--cozy-panel-grid-row-start", String((panelItem.gridY || 0) + 1));
    slot.style.setProperty("--cozy-panel-grid-row-span", String(panelItem.gridH || panelHeightToGridRows(panelItem.height)));
  }

  syncRenderedPanelLayout() {
    const panelById = new Map((this.plugin.settings.panelLayout || []).map((panel) => [panel.id, panel]));
    this.contentEl?.querySelectorAll?.(".cozy-nest-panel-slot[data-panel-id]").forEach((slot) => {
      const panelItem = panelById.get(slot.getAttribute("data-panel-id") || "");
      if (panelItem) this.syncPanelSlotLayout(slot, panelItem);
    });
    this.ensureBoardGridCapacity();
  }

  releaseEmbeddedLeavesWithin(element, options = {}) {
    if (!(element instanceof HTMLElement) || !Array.isArray(this.embeddedLeaves)) return;
    [...this.embeddedLeaves].forEach((leaf) => {
      if (!leaf?.containerEl || !element.contains(leaf.containerEl)) return;
      const isBrowserSession = [...(this.browserSessions?.values?.() || [])].some((session) => session?.leaf === leaf);
      if (isBrowserSession && options?.preserveBrowserSessions === true) return;
      this.releaseEmbeddedLeaf(leaf);
    });
  }

  refreshPanelInstance(panelId, options = {}) {
    const id = String(panelId || "");
    const panelItem = this.plugin.settings.panelLayout.find((panel) => panel.id === id);
    if (!panelItem || !(this.boardEl instanceof HTMLElement)) return false;
    const host = this.getScrollHost();
    const scrollTop = host?.scrollTop || 0;
    const scrollLeft = host?.scrollLeft || 0;
    const context = this.getDashboardRenderContext();
    const index = this.plugin.settings.panelLayout.findIndex((panel) => panel.id === id);
    let slot = this.boardEl.querySelector(`.cozy-nest-panel-slot[data-panel-id="${CSS.escape(id)}"]`);

    if (!(slot instanceof HTMLElement)) {
      if (options?.addIfMissing !== true) return false;
      this.renderPanelInstance(this.boardEl, panelItem, context, Math.max(0, index));
      slot = this.boardEl.querySelector(`.cozy-nest-panel-slot[data-panel-id="${CSS.escape(id)}"]`);
      this.ensureBoardGridCapacity();
      if (slot instanceof HTMLElement) this.plugin.translateElement(slot);
    } else {
      this.syncPanelSlotLayout(slot, panelItem);
      if (options?.contentChanged !== false) {
        const body = slot.querySelector(":scope > .cozy-nest-panel-slot-body");
        if (body instanceof HTMLElement) {
          const panelScrollPositions = this.capturePanelScrollPositions();
          this.releaseEmbeddedLeavesWithin(body, { preserveBrowserSessions: panelItem.type === "browser" });
          body.empty();
          const rendered = this.renderPanelByType(body, panelItem, context, Math.max(0, index));
          const panel = rendered instanceof HTMLElement ? rendered : body.firstElementChild;
          if (panel instanceof HTMLElement) {
            panel.addClass("cozy-nest-panel-instance");
            const frameKind = Number(panelItem.gridW || 0) >= 5 ? "panelMain" : "panelSide";
            this.plugin.applyThemeFrameAsset(panel, frameKind, { defaultRadius: 24 });
            this.applyPanelTitlePresentation(panel, panelItem);
          }
          this.plugin.translateElement(body);
          this.schedulePanelScrollRestore(panelScrollPositions);
        }
      }
      this.ensureBoardGridCapacity();
    }

    const restoreHostScroll = () => {
      if (!host) return;
      host.scrollTop = scrollTop;
      host.scrollLeft = scrollLeft;
    };
    restoreHostScroll();
    if (typeof window !== "undefined") {
      window.requestAnimationFrame?.(restoreHostScroll);
      [40, 140, 320].forEach((delay) => window.setTimeout(restoreHostScroll, delay));
    }
    return slot instanceof HTMLElement;
  }

  refreshVaultDataPanels(file = null) {
    const dynamicTypes = new Set([
      "calendar",
      "notebooks",
      "vault_map",
      "recent",
      "pinned",
      "tasks",
      "pet",
    ]);
    const filePath = String(file?.path || "");
    (this.plugin.settings.panelLayout || []).forEach((panel) => {
      if (!dynamicTypes.has(panel.type)) return;
      if (panel.type === "pinned" && filePath && Array.isArray(this.plugin.settings.pinnedNotes)) {
        if (!this.plugin.settings.pinnedNotes.includes(filePath)) return;
      }
      this.refreshPanelInstance(panel.id, { contentChanged: true });
    });
  }

  removePanelInstance(panelId) {
    const id = String(panelId || "");
    if (!id) return false;
    const host = this.getScrollHost();
    const scrollTop = host?.scrollTop || 0;
    const scrollLeft = host?.scrollLeft || 0;
    const slot = this.boardEl instanceof HTMLElement
      ? this.boardEl.querySelector(`.cozy-nest-panel-slot[data-panel-id="${CSS.escape(id)}"]`)
      : null;

    if (slot instanceof HTMLElement) {
      this.releaseEmbeddedLeavesWithin(slot);
      slot.remove();
    }
    // Cubre tambien una sesion de navegador que se hubiera desacoplado
    // temporalmente del slot durante una actualizacion localizada.
    this.releaseBrowserSession(id);
    if (this.pendingPanelMove?.id === id) {
      this.pendingPanelMove = null;
      this.clearPanelGridPreview();
    }
    this.ensureBoardGridCapacity();

    const restoreHostScroll = () => {
      if (!host) return;
      host.scrollTop = scrollTop;
      host.scrollLeft = scrollLeft;
    };
    restoreHostScroll();
    if (typeof window !== "undefined") {
      window.requestAnimationFrame?.(restoreHostScroll);
      [40, 140, 320].forEach((delay) => window.setTimeout(restoreHostScroll, delay));
    }
    return slot instanceof HTMLElement;
  }

  attachBoardSplitter(board, splitter, leftColumnId, rightColumnId) {
    splitter.addEventListener("pointerdown", (event) => {
      if (window.matchMedia("(max-width: 840px)").matches) {
        return;
      }

      event.preventDefault();
      const leftColumn = this.plugin.settings.panelColumns.find((column) => column.id === leftColumnId);
      const rightColumn = this.plugin.settings.panelColumns.find((column) => column.id === rightColumnId);
      const leftElement = board.querySelector(`.cozy-nest-column[data-column="${leftColumnId}"]`);
      const rightElement = board.querySelector(`.cozy-nest-column[data-column="${rightColumnId}"]`);
      if (!leftColumn || !rightColumn || !(leftElement instanceof HTMLElement) || !(rightElement instanceof HTMLElement)) {
        return;
      }

      const startX = event.clientX;
      const startLeft = Math.round(leftElement.getBoundingClientRect().width) || leftColumn.width;
      const startRight = Math.round(rightElement.getBoundingClientRect().width) || rightColumn.width;
      const totalWidth = startLeft + startRight;

      document.body.style.cursor = "col-resize";
      board.addClass("is-resizing");

      const update = (clientX) => {
        const delta = clientX - startX;
        const nextLeft = clamp(Math.round(startLeft + delta), 220, totalWidth - 220);
        const nextRight = clamp(totalWidth - nextLeft, 220, totalWidth - 220);
        leftElement.style.setProperty("--cozy-column-width", `${nextLeft}px`);
        rightElement.style.setProperty("--cozy-column-width", `${nextRight}px`);
        this.pendingColumnResize = {
          leftColumnId,
          rightColumnId,
          leftWidth: nextLeft,
          rightWidth: nextRight,
        };
      };

      const handleMove = (moveEvent) => update(moveEvent.clientX);
      const handleUp = async () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        document.body.style.cursor = "";
        board.removeClass("is-resizing");
        if (this.pendingColumnResize?.leftColumnId === leftColumnId && this.pendingColumnResize?.rightColumnId === rightColumnId) {
          await this.plugin.resizePanelColumns(
            leftColumnId,
            rightColumnId,
            this.pendingColumnResize.leftWidth,
            this.pendingColumnResize.rightWidth,
          );
          this.pendingColumnResize = null;
        }
      };

      update(event.clientX);
      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp, { once: true });
    });
  }

  renderBoardLayout(board, root, context) {
    this.boardEl = board;
    board.style.setProperty("--cozy-board-grid-columns", String(PANEL_GRID_COLUMNS));
    board.style.setProperty("--cozy-board-row-height", `${PANEL_GRID_ROW_HEIGHT}px`);
    this.ensureBoardGridCapacity();
    this.panelGridPreviewEl = board.createDiv({ cls: "cozy-nest-panel-grid-preview" });
    this.plugin.settings.panelLayout.forEach((panelItem, index) => {
      this.renderPanelInstance(board, panelItem, context, index);
    });
  }

  renderPanelInstance(parent, panelItem, context, index) {
    const slot = parent.createDiv({ cls: "cozy-nest-panel-slot" });
    slot.setAttr("data-panel-id", panelItem.id);
    slot.setAttr("data-panel-type", panelItem.type);
    slot.style.setProperty("--cozy-panel-grid-column-start", String((panelItem.gridX || 0) + 1));
    slot.style.setProperty("--cozy-panel-grid-column-span", String(panelItem.gridW || 3));
    slot.style.setProperty("--cozy-panel-grid-row-start", String((panelItem.gridY || 0) + 1));
    slot.style.setProperty("--cozy-panel-grid-row-span", String(panelItem.gridH || panelHeightToGridRows(panelItem.height)));

    // Zona de arrastre: barra invisible en el borde superior de la ventana.
    const dragZone = slot.createDiv({
      cls: "cozy-nest-panel-drag-zone",
      attr: { "aria-label": `Arrastrar ${panelItem.type}` },
    });
    dragZone.setAttr("draggable", "false");
    this.attachPanelReorder(dragZone, slot, panelItem);

    // Menu ⋮ en la esquina superior derecha del panel.
    const menuBtn = slot.createEl("button", {
      cls: "cozy-nest-panel-menu-btn",
      text: "\u22EE",
      attr: { "aria-label": "Opciones del panel" },
    });
    menuBtn.addEventListener("click", (event) => {
      event.stopPropagation();
      const menu = new Menu();
      // Acciones especificas por tipo (Agregar X, Elegir carpeta, Cambiar nota, etc).
      const typeActions = this.getPanelMenuActions(panelItem) || [];
      typeActions.forEach(({ title, icon, onClick }) => {
        menu.addItem((item) => {
          item.setTitle(this.plugin.t(title));
          if (icon) item.setIcon(icon);
          item.onClick(onClick);
        });
      });
      if (typeActions.length) menu.addSeparator();
      menu.addItem((item) => {
        item.setTitle(this.plugin.t("Personalizar"));
        item.setIcon("palette");
        item.onClick(() => this.plugin.openPanelTitleModal(panelItem.id));
      });
      menu.addItem((item) => {
        item.setTitle(this.plugin.t("Quitar panel"));
        item.setIcon("trash-2");
        item.onClick(async () => await this.plugin.removePanel(panelItem.id));
      });
      menu.showAtMouseEvent(event);
    });

    const body = slot.createDiv({ cls: "cozy-nest-panel-slot-body" });
    const rendered = this.renderPanelByType(body, panelItem, context, index);
    const panel = rendered instanceof HTMLElement ? rendered : body.firstElementChild;
    if (panel instanceof HTMLElement) {
      panel.addClass("cozy-nest-panel-instance");
      const frameKind = Number(panelItem.gridW || 0) >= 5 ? "panelMain" : "panelSide";
      this.plugin.applyThemeFrameAsset(panel, frameKind, { defaultRadius: 24 });
      this.applyPanelTitlePresentation(panel, panelItem);
    }

    const resizeHandle = slot.createDiv({
      cls: "cozy-nest-panel-resize",
      attr: { "aria-label": "Cambiar tamano de la ventana" },
    });
    resizeHandle.addEventListener("pointerdown", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const board = this.boardEl;
      if (!(board instanceof HTMLElement)) {
        return;
      }
      const metrics = this.getBoardGridMetrics(board);
      const activePanelItem = this.plugin.settings.panelLayout.find((item) => item.id === panelItem.id) || panelItem;
      if (!metrics) {
        return;
      }
      const startX = event.clientX;
      const startY = event.clientY;
      const startGridW = activePanelItem.gridW || 3;
      const startGridH = activePanelItem.gridH || panelHeightToGridRows(activePanelItem.height);
      const scrollHost = this.getScrollHost();
      const startScrollTop = scrollHost?.scrollTop || 0;
      slot.addClass("is-resizing");

      const updateResize = (pointerLike) => {
        const clientX = Number(pointerLike?.clientX) || startX;
        const clientY = Number(pointerLike?.clientY) || startY;
        const scrollDeltaY = (scrollHost?.scrollTop || 0) - startScrollTop;
        const nextGridW = clamp(
          Math.round(startGridW + ((clientX - startX) / Math.max(metrics.colWidth + metrics.gap, 1))),
          PANEL_GRID_MIN_W,
          PANEL_GRID_COLUMNS - (activePanelItem.gridX || 0),
        );
        const nextGridH = clamp(
          Math.round(startGridH + ((clientY - startY + scrollDeltaY) / Math.max(metrics.rowHeight + metrics.gap, 1))),
          PANEL_GRID_MIN_H,
          PANEL_GRID_MAX_H,
        );
        slot.style.setProperty("--cozy-panel-grid-column-span", String(nextGridW));
        slot.style.setProperty("--cozy-panel-grid-row-span", String(nextGridH));
        this.showPanelGridPreview(activePanelItem.gridX || 0, activePanelItem.gridY || 0, nextGridW, nextGridH);
        this.pendingPanelResize = { id: activePanelItem.id, gridW: nextGridW, gridH: nextGridH };
      };

      if (scrollHost && this.edgeScroller) {
        this.edgeScroller.start(scrollHost, ({ clientX, clientY }) => {
          updateResize({ clientX, clientY });
        });
      }

      const handleMove = (moveEvent) => {
        if (this.edgeScroller) {
          this.edgeScroller.update(moveEvent.clientX, moveEvent.clientY);
        }
        updateResize(moveEvent);
      };

      const handleUp = async () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        if (this.edgeScroller) {
          this.edgeScroller.stop();
        }
        slot.removeClass("is-resizing");
        this.clearPanelGridPreview();
        if (this.pendingPanelResize?.id === activePanelItem.id) {
          await this.plugin.updatePanel(activePanelItem.id, {
            gridW: this.pendingPanelResize.gridW,
            gridH: this.pendingPanelResize.gridH,
          });
          this.pendingPanelResize = null;
        }
      };

      updateResize(event);
      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp, { once: true });
    });
  }

  getBoardGridMetrics(board = this.boardEl) {
    const safeBoard = board instanceof HTMLElement ? board : null;
    if (!safeBoard) {
      return null;
    }
    const rect = safeBoard.getBoundingClientRect();
    const computed = typeof window !== "undefined" && window.getComputedStyle
      ? window.getComputedStyle(safeBoard)
      : null;
    const computedGap = Number.parseFloat(computed?.columnGap || computed?.gap || "");
    const gap = Number.isFinite(computedGap) ? computedGap : PANEL_GRID_GAP;
    const colWidth = (Math.max(rect.width, 1) - (gap * (PANEL_GRID_COLUMNS - 1))) / PANEL_GRID_COLUMNS;
    return {
      board: safeBoard,
      rect,
      gap,
      colWidth,
      rowHeight: PANEL_GRID_ROW_HEIGHT,
    };
  }

  ensureBoardGridCapacity(requiredEndRow = 0) {
    const board = this.boardEl;
    if (!(board instanceof HTMLElement)) {
      return;
    }
    const layoutEndRow = getPanelLayoutEndRow(this.plugin.settings.panelLayout);
    const contentEndRow = Math.max(layoutEndRow, normalizePanelGridY(requiredEndRow, 0));
    const totalRows = Math.max(PANEL_GRID_BOTTOM_RESERVE_ROWS, contentEndRow + PANEL_GRID_BOTTOM_RESERVE_ROWS);
    const stride = PANEL_GRID_ROW_HEIGHT + PANEL_GRID_GAP;
    board.style.minHeight = `${Math.max(240, totalRows * stride - PANEL_GRID_GAP)}px`;
  }

  getPanelGridPointerTarget(event, panelItem, metrics, slotRect = null) {
    const panelWidth = panelItem.gridW || 3;
    const panelHeight = panelItem.gridH || panelHeightToGridRows(panelItem.height);
    const panelWidthPx = ((metrics.colWidth * panelWidth) + (metrics.gap * Math.max(0, panelWidth - 1)));
    const panelHeightPx = ((metrics.rowHeight * panelHeight) + (metrics.gap * Math.max(0, panelHeight - 1)));
    // Usar el offset real de agarre (guardado en pointerdown) para que el target coincida
    // con el punto donde el usuario agarro el panel, no con su centro. Esto permite soltar
    // correctamente cerca del borde izquierdo sin que el rawLeft se vuelva negativo.
    const grab = this.activePanelDrag;
    const rawGrabX = grab && Number.isFinite(Number(grab.offsetX)) ? Number(grab.offsetX) : panelWidthPx / 2;
    const rawGrabY = grab && Number.isFinite(Number(grab.offsetY)) ? Number(grab.offsetY) : Math.min(panelHeightPx * 0.12, 42);
    const offsetX = clamp(rawGrabX, 0, Math.max(panelWidthPx - 1, 0));
    const offsetY = clamp(rawGrabY, 0, Math.max(panelHeightPx - 1, 0));
    const rawLeft = event.clientX - metrics.rect.left - offsetX;
    const rawTop = event.clientY - metrics.rect.top - offsetY;
    const columnStride = Math.max(metrics.colWidth + metrics.gap, 1);
    const rowStride = Math.max(metrics.rowHeight + metrics.gap, 1);
    const nextX = normalizePanelGridX(
      Math.round(rawLeft / columnStride),
      panelWidth,
      panelItem.gridX || 0,
    );
    const nextY = normalizePanelGridY(
      Math.round(rawTop / rowStride),
      panelItem.gridY || 0,
    );
    return {
      gridX: nextX,
      gridY: nextY,
      gridW: panelWidth,
      gridH: panelHeight,
    };
  }

  /**
   * Traduce la posicion del cursor durante un drop externo (archivo desde el
   * sidebar) a una coordenada de grid (gridX, gridY). Se usa para que la ventana
   * nueva caiga "donde el usuario apunto" en vez de en el slot por defecto.
   * Siempre devuelve un hint proyectando X al board y dejando que Y avance por
   * el espacio inferior expansible. Devuelve null solo si el board no existe.
   */
  computeGridDropHint(event, sizeHint = {}) {
    const board = this.boardEl;
    if (!(board instanceof HTMLElement)) {
      return null;
    }
    const metrics = this.getBoardGridMetrics(board);
    if (!metrics) return null;
    const rect = metrics.rect;
    const clientX = Number.isFinite(Number(event.clientX)) ? Number(event.clientX) : null;
    const clientY = Number.isFinite(Number(event.clientY)) ? Number(event.clientY) : null;
    if (clientX == null || clientY == null) return null;
    const width = Math.max(1, Number(sizeHint.gridW) || 4);
    const height = Math.max(1, Number(sizeHint.gridH) || 6);
    const columnStride = Math.max(metrics.colWidth + metrics.gap, 1);
    const rowStride = Math.max(metrics.rowHeight + metrics.gap, 1);
    // Centramos la ventana entrante sobre el cursor (mas intuitivo que anclar al
    // top-left, porque el usuario no ve un "slot previsualizando" todavia).
    const panelWidthPx = width * metrics.colWidth + (width - 1) * metrics.gap;
    const panelHeightPx = height * metrics.rowHeight + (height - 1) * metrics.gap;
    // Clampeamos el cursor al rectangulo del board para que dropeos en zonas
    // aledanas (borde derecho, abajo del ultimo panel, etc.) sigan produciendo
    // un hint util en vez de caer al default (0, 0) → abajo de todo.
    const cx = clamp(clientX, rect.left, Math.max(rect.left, rect.right));
    const cy = Math.max(rect.top, clientY);
    const rawLeft = cx - rect.left - panelWidthPx / 2;
    const rawTop = cy - rect.top - panelHeightPx / 2;
    const nextX = normalizePanelGridX(Math.round(rawLeft / columnStride), width, 0);
    const nextY = Math.max(0, Math.round(rawTop / rowStride));
    return { gridX: nextX, gridY: nextY, gridW: width, gridH: height };
  }

  updateActivePanelDragPreview(pointerLike, panelItem) {
    const metrics = this.getBoardGridMetrics(this.boardEl);
    if (!metrics || !panelItem) {
      this.pendingPanelMove = null;
      this.clearPanelGridPreview();
      return false;
    }
    const target = this.getPanelGridPointerTarget(pointerLike, panelItem, metrics);
    const isValid = isPanelPlacementAvailable(this.plugin.settings.panelLayout, panelItem.id, target);
    if (!isValid) {
      this.pendingPanelMove = null;
      this.showPanelGridPreview(target.gridX, target.gridY, target.gridW, target.gridH, { invalid: true });
      return false;
    }
    this.pendingPanelMove = { id: panelItem.id, ...target };
    this.showPanelGridPreview(target.gridX, target.gridY, target.gridW, target.gridH);
    return true;
  }

  getExternalBoardDropDescriptor(entries = []) {
    const safeEntries = Array.isArray(entries) ? entries : [];
    const defaultSizeHint = {
      gridW: 4,
      gridH: panelHeightToGridRows("medium"),
      minGridW: PANEL_GRID_MIN_W,
      minGridH: PANEL_GRID_MIN_H,
    };

    const integrationEntry = safeEntries.find((entry) => (
      entry && entry.kind === "integration" && ["tasknotes", "notion_bases"].includes(entry.integrationType)
    ));
    if (integrationEntry) {
      return {
        kind: "integration",
        panelType: integrationEntry.integrationType,
        filePath: "",
        sizeHint: {
          gridW: 6,
          gridH: panelHeightToGridRows(560),
          minGridW: 4,
          minGridH: 12,
        },
      };
    }

    const remoteImage = safeEntries.find((entry) => entry?.kind === "remote-image");
    if (remoteImage) {
      return { kind: "image", entry: remoteImage, sizeHint: defaultSizeHint };
    }

    const notionDatabase = safeEntries.find((entry) => this.isNotionBasesDatabaseFile(entry));
    if (notionDatabase) {
      return {
        kind: "integration",
        panelType: "notion_bases",
        filePath: notionDatabase.path,
        entry: notionDatabase,
        sizeHint: { gridW: 6, gridH: panelHeightToGridRows(560), minGridW: 4, minGridH: 12 },
      };
    }

    const taskNotesBase = safeEntries.find((entry) => this.isTaskNotesBaseFile(entry));
    if (taskNotesBase) {
      return {
        kind: "integration",
        panelType: "tasknotes",
        filePath: taskNotesBase.path,
        entry: taskNotesBase,
        sizeHint: { gridW: 6, gridH: panelHeightToGridRows(560), minGridW: 4, minGridH: 12 },
      };
    }

    const canvasFile = safeEntries.find((entry) => (
      entry instanceof TFile && String(entry.extension || "").toLowerCase() === "canvas"
    ));
    if (canvasFile) {
      return {
        kind: "canvas",
        panelType: "canvas_board",
        entry: canvasFile,
        sizeHint: {
          gridW: 6,
          gridH: panelHeightToGridRows(520),
          minGridW: 4,
          minGridH: 10,
        },
      };
    }

    const markdownFile = safeEntries.find((entry) =>
      entry instanceof TFile && (entry.extension === "md" || /\.md$/i.test(entry.path || ""))
    );
    if (markdownFile) {
      return { kind: "markdown", entry: markdownFile, sizeHint: defaultSizeHint };
    }

    const folderEntry = safeEntries.find((entry) => entry instanceof TFolder);
    if (folderEntry) {
      return { kind: "folder", entry: folderEntry, sizeHint: defaultSizeHint };
    }

    const imageFile = safeEntries.find((entry) => this.plugin.isSupportedImageFile(entry));
    if (imageFile) {
      if (this.dashboardEditMode) {
        return { kind: "board-background", entry: imageFile, sizeHint: null };
      }
      return { kind: "image", entry: imageFile, sizeHint: defaultSizeHint };
    }

    return null;
  }

  resolveAdaptiveGridDropHint(pointerLike, sizeHint = {}) {
    const desiredW = normalizePanelGridWidth(sizeHint.gridW, 4);
    const desiredH = normalizePanelGridHeight(sizeHint.gridH, panelHeightToGridRows("medium"));
    const desiredHint = this.computeGridDropHint(pointerLike, { gridW: desiredW, gridH: desiredH });
    if (!desiredHint) return null;
    const hint = resolvePanelInsertionPlacement(this.plugin.settings.panelLayout, "", desiredHint);
    this.ensureBoardGridCapacity(hint.gridY + hint.gridH);
    return {
      hint,
      isValid: true,
      fitted: false,
      expanded: hint.gridY + hint.gridH > getPanelLayoutEndRow(this.plugin.settings.panelLayout),
    };
  }

  updateExternalDropPreview(pointerLike, entries = []) {
    this.pendingExternalDropEntries = Array.isArray(entries) ? [...entries] : [];
    const descriptor = this.getExternalBoardDropDescriptor(entries);
    if (!descriptor || !descriptor.sizeHint) {
      this.pendingExternalDropHint = null;
      this.clearPanelGridPreview();
      return null;
    }
    const resolved = this.resolveAdaptiveGridDropHint(pointerLike, descriptor.sizeHint);
    if (!resolved?.hint) {
      this.pendingExternalDropHint = null;
      this.clearPanelGridPreview();
      return null;
    }
    this.pendingExternalDropHint = resolved.isValid ? resolved.hint : null;
    this.showPanelGridPreview(
      resolved.hint.gridX,
      resolved.hint.gridY,
      resolved.hint.gridW,
      resolved.hint.gridH,
      { invalid: !resolved.isValid },
    );
    return { descriptor, hint: resolved.hint, isValid: resolved.isValid, fitted: resolved.fitted };
  }

  clearExternalDropPreview() {
    this.pendingExternalDropEntries = [];
    this.pendingExternalDropHint = null;
    this.externalDropPreviewTransfer = null;
    this.externalDropPreviewEntries = [];
    this.clearPanelGridPreview();
  }

  findSwapCandidate(panelItem, target) {
    if (!panelItem || !target) {
      return null;
    }
    const layout = Array.isArray(this.plugin.settings.panelLayout) ? this.plugin.settings.panelLayout : [];
    const targetRect = {
      gridX: target.gridX,
      gridY: target.gridY,
      gridW: target.gridW,
      gridH: target.gridH,
    };
    const blockers = layout
      .filter((panel) => panel && panel.id !== panelItem.id)
      .filter((panel) => rectsOverlap(targetRect, {
        gridX: panel.gridX || 0,
        gridY: panel.gridY || 0,
        gridW: panel.gridW || 3,
        gridH: panel.gridH || panelHeightToGridRows(panel.height),
      }));
    // Solo consideramos swap cuando hay un unico panel bloqueando y tamanos iguales,
    // para que el intercambio se vea natural y no empuje a otras ventanas.
    if (blockers.length !== 1) {
      return null;
    }
    const blocker = blockers[0];
    const blockerGridW = blocker.gridW || 3;
    const blockerGridH = blocker.gridH || panelHeightToGridRows(blocker.height);
    if (blockerGridW !== target.gridW || blockerGridH !== target.gridH) {
      return null;
    }
    const originX = panelItem.gridX || 0;
    const originY = panelItem.gridY || 0;
    // Verificamos que la posicion original del panel arrastrado este libre (salvo por el blocker).
    const originRect = {
      gridX: originX,
      gridY: originY,
      gridW: blockerGridW,
      gridH: blockerGridH,
    };
    const othersBlockOrigin = layout.some((panel) => {
      if (!panel || panel.id === panelItem.id || panel.id === blocker.id) {
        return false;
      }
      return rectsOverlap(originRect, {
        gridX: panel.gridX || 0,
        gridY: panel.gridY || 0,
        gridW: panel.gridW || 3,
        gridH: panel.gridH || panelHeightToGridRows(panel.height),
      });
    });
    if (othersBlockOrigin) {
      return null;
    }
    return {
      panel: blocker,
      targetX: blocker.gridX || 0,
      targetY: blocker.gridY || 0,
      originX,
      originY,
    };
  }

  showPanelGridPreview(gridX, gridY, gridW, gridH, options = {}) {
    if (!(this.panelGridPreviewEl instanceof HTMLElement)) {
      return;
    }
    this.panelGridPreviewEl.addClass("is-visible");
    this.panelGridPreviewEl.toggleClass("is-invalid", options.invalid === true);
    this.panelGridPreviewEl.style.setProperty("--cozy-panel-grid-column-start", String(gridX + 1));
    this.panelGridPreviewEl.style.setProperty("--cozy-panel-grid-column-span", String(gridW));
    this.panelGridPreviewEl.style.setProperty("--cozy-panel-grid-row-start", String(gridY + 1));
    this.panelGridPreviewEl.style.setProperty("--cozy-panel-grid-row-span", String(gridH));
    this.ensureBoardGridCapacity(gridY + gridH);
  }

  clearPanelGridPreview() {
    if (!(this.panelGridPreviewEl instanceof HTMLElement)) {
      return;
    }
    this.panelGridPreviewEl.removeClass("is-visible", "is-invalid");
    this.ensureBoardGridCapacity();
  }

  applyPanelTitlePresentation(panel, panelItem) {
    if (!(panel instanceof HTMLElement) || !panelItem) {
      return;
    }

    const heading = panel.querySelector(":scope > .cozy-nest-panel-heading");
    const titleEl = heading instanceof HTMLElement ? heading.querySelector("h2") : null;
    const defaultTitle = getPanelDefinition(panelItem.type).label;
    const titleText = typeof panelItem.title === "string" ? panelItem.title.trim() : defaultTitle;

    const fontFamily = normalizePanelTitleFont(panelItem.titleFont);
    // La tipografia se aplica a todo el panel para que afecte cuerpo + titulo.
    if (fontFamily) {
      panel.style.setProperty("--cozy-panel-font-family", fontFamily);
      panel.style.fontFamily = fontFamily;
      panel.addClass("has-custom-panel-font");
    } else {
      panel.style.removeProperty("--cozy-panel-font-family");
      panel.style.removeProperty("font-family");
      panel.removeClass("has-custom-panel-font");
    }

    // Fondo efectivo de la ventana: override del panel -> ajuste general -> theme.
    applyPanelBackgroundPresentation(panel, panelItem, this.plugin.settings);

    if (!titleText) {
      if (heading instanceof HTMLElement) {
        heading.remove();
      }
      return;
    }

    if (!(titleEl instanceof HTMLElement)) {
      return;
    }

    titleEl.textContent = titleText;
    if (fontFamily) {
      titleEl.style.fontFamily = fontFamily;
    } else {
      titleEl.style.removeProperty("font-family");
    }

    const titleColor = normalizeOptionalColorHex(panelItem.titleColor);
    if (titleColor) {
      titleEl.style.color = titleColor;
    } else {
      titleEl.style.removeProperty("color");
    }
  }

  renderPanelByType(parent, panelItem, context, index = 0) {
    switch (panelItem.type) {
      case "calendar":
        return this.renderCalendar(parent, context.today);
      case "shortcuts":
        return this.renderCustomLinks(parent);
      case "quick_actions":
        return this.renderQuickActions(parent, context.today, context.todayJournalExists);
      case "control_center":
        return this.renderControlCenter(parent, context.today, context.todayJournalExists);
      case "notebooks":
        return this.renderGroups(parent, context.notebooks);
      case "vault_map":
        return this.renderVaultMapPanel(parent, context.notebooks);
      case "recent":
        return this.renderRecentNotesPanel(parent, panelItem, context.notebooks);
      case "pinned":
        return this.renderPinnedNotes(parent);
      case "collection":
        return this.renderCollectionPanel(parent, panelItem);
      case "browser":
        return this.renderBrowserPanel(parent, panelItem);
      case "quick_note_draft":
        return this.renderQuickNoteDraftPanel(parent, panelItem);
      case "canvas_board":
        return this.renderCanvasBoardPanel(parent, panelItem);
      case "graph":
        return this.renderGraphPanel(parent, panelItem);
      case "notes_blocks":
        return this.renderNotesBlocksPanel(parent, panelItem);
      case "vault_note":
        return this.renderVaultNotePanel(parent, panelItem);
      case "image_gallery":
        return this.renderImageGalleryPanel(parent, panelItem);
      case "image_frame":
        return this.renderImageFramePanel(parent, panelItem);
      case "cozy_grid":
        return this.renderCozyGridPanel(parent, panelItem);
      case "tasks":
        return this.renderTaskNotesPanel(parent, context.todayJournalExists, context.petSummary);
      case "tasknotes":
      case "notion_bases":
        return this.renderPluginIntegrationPanel(parent, panelItem);
      case "timer":
        return this.renderTimerPanel(parent, panelItem);
      case "pet":
        return this.renderPet(parent, context.petSummary);
      case "customization":
        return this.renderCustomization(parent);
      default:
        return this.renderCustomLinks(parent);
    }
  }

  renderTimerPanel(parent, panelItem) {
    const taskTitle = getTimerTaskTitle(panelItem);
    const panel = this.createPanel(parent, taskTitle);
    panel.addClass("cozy-nest-timer-panel");
    panel.setAttr("data-timer-style", normalizeTimerStyle(panelItem.timerStyle));
    panel.setAttr("data-timer-mode", normalizeTimerMode(panelItem.timerMode));
    if (panelItem.timerAccent) {
      panel.style.setProperty("--cozy-timer-accent", panelItem.timerAccent);
    }

    const body = panel.createDiv({ cls: "cozy-nest-timer-body" });
    const titleBlock = body.createDiv({ cls: "cozy-nest-timer-title-block" });
    const taskTitleEl = titleBlock.createEl("h3", {
      cls: "cozy-nest-timer-task-title",
      text: taskTitle,
    });
    taskTitleEl.setAttr("title", taskTitle);

    const styleSwitch = body.createDiv({
      cls: "cozy-nest-timer-style-switch",
      attr: {
        role: "radiogroup",
        "aria-label": "Estilo del reloj",
      },
    });
    [
      { id: "ring", label: "Circular", icon: "circle" },
      { id: "digital", label: "Digital", icon: "clock-3" },
      { id: "bar", label: "Barra", icon: "minus" },
    ].forEach((option) => {
      const active = normalizeTimerStyle(panelItem.timerStyle) === option.id;
      const button = styleSwitch.createEl("button", {
        cls: `cozy-nest-timer-style-button${active ? " is-active" : ""}`,
        attr: {
          type: "button",
          title: option.label,
          "aria-label": option.label,
          "aria-pressed": String(active),
          role: "radio",
          "aria-checked": String(active),
        },
      });
      button.setAttr("data-style", option.id);
      setIcon(button, option.icon);
      button.addEventListener("click", () => {
        void this.plugin.setTimerPanelStyle(panelItem.id, option.id);
      });
    });

    const face = body.createDiv({ cls: "cozy-nest-timer-face" });
    face.createEl("img", {
      cls: "cozy-nest-timer-theme-art",
      attr: {
        src: this.plugin.app.vault.adapter.getResourcePath(
          this.plugin.getPluginResourcePath("themes/stardew-valley-cozy/assets/timer-frame-pixel-v1.png"),
        ),
        alt: "",
        "aria-hidden": "true",
        draggable: "false",
        loading: "eager",
      },
    });
    const ring = face.createDiv({ cls: "cozy-nest-timer-ring" });
    const timeEl = ring.createEl("strong", {
      cls: "cozy-nest-timer-time",
      text: "25:00",
      attr: {
        "aria-live": "polite",
        "aria-label": "25 minutos",
      },
    });
    ring.createEl("span", {
      cls: "cozy-nest-timer-status-dot",
      attr: { "aria-hidden": "true" },
    });
    const statusEl = ring.createEl("span", {
      cls: "cozy-nest-timer-status",
      text: "Listo",
    });
    const progressTrack = body.createDiv({
      cls: "cozy-nest-timer-progress",
      attr: {
        role: "progressbar",
        "aria-label": "Progreso del temporizador",
        "aria-valuemin": "0",
        "aria-valuemax": "100",
        "aria-valuenow": "0",
      },
    });
    const progressBar = progressTrack.createDiv({ cls: "cozy-nest-timer-progress-bar" });

    const controls = body.createDiv({ cls: "cozy-nest-timer-controls" });
    const createTimerIconButton = (label, icon, className, onClick, isPrimary = false) => {
      const button = controls.createEl("button", {
        cls: `cozy-nest-timer-control${isPrimary ? " is-primary" : ""} ${className}`,
        attr: {
          type: "button",
          title: label,
          "aria-label": label,
        },
      });
      setIcon(button, icon);
      button.addEventListener("click", onClick);
      return button;
    };
    const startButton = createTimerIconButton("Iniciar", "play", "cozy-nest-timer-start", () => {
      void this.plugin.startTimerPanel(panelItem.id);
    }, true);
    const pauseButton = createTimerIconButton("Pausar", "pause", "cozy-nest-timer-pause", () => {
      void this.plugin.pauseTimerPanel(panelItem.id);
    });
    const resetButton = createTimerIconButton("Reiniciar", "rotate-ccw", "cozy-nest-timer-reset", () => {
      void this.plugin.resetTimerPanel(panelItem.id);
    });
    const initialMode = normalizeTimerMode(panelItem.timerMode);
    const modeButton = createTimerIconButton(
      initialMode === "countdown"
        ? "Cuenta regresiva. Cambiar a cronometro"
        : "Cronometro. Cambiar a cuenta regresiva",
      initialMode === "countdown" ? "hourglass" : "timer",
      "cozy-nest-timer-mode",
      () => {
        void this.plugin.toggleTimerPanelMode(panelItem.id);
      },
    );
    modeButton.setAttr("aria-pressed", String(initialMode === "stopwatch"));

    const binding = {
      panelId: panelItem.id,
      root: panel,
      ring,
      timeEl,
      statusEl,
      progressTrack,
      progressBar,
      startButton,
      pauseButton,
      resetButton,
      modeButton,
      startIcon: "play",
      modeIcon: initialMode === "countdown" ? "hourglass" : "timer",
      completing: false,
    };
    this.timerBindings.set(panelItem.id, binding);
    this.updateTimerBinding(binding);
    this.ensureTimerUiLoop();
    return panel;
  }

  updateTimerBinding(binding) {
    if (!binding?.root?.isConnected) {
      if (binding?.panelId) this.timerBindings.delete(binding.panelId);
      return;
    }
    const panelItem = this.plugin.settings.panelLayout.find((panel) => panel.id === binding.panelId && panel.type === "timer");
    if (!panelItem) {
      this.timerBindings.delete(binding.panelId);
      return;
    }
    const snapshot = this.plugin.getTimerPanelSnapshot(panelItem);
    const formattedTime = formatTimerSeconds(snapshot.displaySeconds);
    binding.timeEl.setText(formattedTime);
    binding.timeEl.setAttr("aria-label", `${formattedTime}. ${snapshot.statusLabel}`);
    binding.statusEl.setText(snapshot.statusLabel);
    binding.ring.style.setProperty("--cozy-timer-progress", `${Math.round(snapshot.progress * 360)}deg`);
    const progressPercent = Math.round(snapshot.progress * 1000) / 10;
    binding.progressBar.style.width = `${progressPercent}%`;
    binding.progressTrack?.setAttr("aria-valuenow", String(progressPercent));
    binding.root.setAttr("data-timer-status", snapshot.status);
    binding.root.setAttr("data-timer-mode", snapshot.mode);
    const startLabel = snapshot.status === "paused" ? "Continuar" : snapshot.status === "completed" ? "Repetir" : "Iniciar";
    const startIcon = snapshot.status === "completed" ? "refresh-cw" : "play";
    binding.startButton.setAttr("title", startLabel);
    binding.startButton.setAttr("aria-label", startLabel);
    if (binding.startIcon !== startIcon) {
      setIcon(binding.startButton, startIcon);
      binding.startIcon = startIcon;
    }
    binding.startButton.disabled = snapshot.status === "running";
    binding.pauseButton.disabled = snapshot.status !== "running";
    binding.resetButton.disabled = snapshot.status === "idle";
    const modeLabel = snapshot.mode === "countdown"
      ? "Cuenta regresiva. Cambiar a cronometro"
      : "Cronometro. Cambiar a cuenta regresiva";
    const modeIcon = snapshot.mode === "countdown" ? "hourglass" : "timer";
    binding.modeButton.setAttr("title", modeLabel);
    binding.modeButton.setAttr("aria-label", modeLabel);
    binding.modeButton.setAttr("aria-pressed", String(snapshot.mode === "stopwatch"));
    if (binding.modeIcon !== modeIcon) {
      setIcon(binding.modeButton, modeIcon);
      binding.modeIcon = modeIcon;
    }

    if (snapshot.completedNow && !binding.completing) {
      binding.completing = true;
      void this.plugin.completeTimerPanel(binding.panelId).finally(() => {
        binding.completing = false;
      });
    }
  }

  ensureTimerUiLoop() {
    if (this.timerUiInterval) return;
    this.timerUiInterval = window.setInterval(() => {
      if (!(this.timerBindings instanceof Map) || !this.timerBindings.size) {
        this.stopTimerUiLoop();
        return;
      }
      [...this.timerBindings.values()].forEach((binding) => this.updateTimerBinding(binding));
    }, 1000);
  }

  stopTimerUiLoop() {
    if (this.timerUiInterval) {
      window.clearInterval(this.timerUiInterval);
      this.timerUiInterval = null;
    }
    if (this.timerBindings instanceof Map) this.timerBindings.clear();
  }

  stopPetLoop() {
    if (this.petMessageTimer) {
      window.clearInterval(this.petMessageTimer);
      this.petMessageTimer = null;
    }
  }

  startPetLoop(elements, tasks, todayJournalExists) {
    this.stopPetLoop();
    let tick = 0;
    const applyMessage = () => {
      const snapshot = this.plugin.getPetDashboardSnapshot(tasks, todayJournalExists, tick);
      if (elements.bubble) {
        elements.bubble.setText(snapshot.message);
      }
      tick += 1;
    };

    applyMessage();
    this.petMessageTimer = window.setInterval(applyMessage, 45000);
  }

  getSelectedNotebookFolders() {
    return normalizeOrderedPaths(this.selectedNotebookFolders);
  }

  setSelectedNotebookFolders(folders) {
    this.selectedNotebookFolders = normalizeOrderedPaths(folders);
  }

  toggleNotebookSelection(folderPath, event, orderedFolders = []) {
    const safeFolder = normalizeFolderPath(folderPath, "");
    if (!safeFolder) {
      return;
    }

    const current = new Set(this.getSelectedNotebookFolders());
    const ordered = normalizeOrderedPaths(orderedFolders);

    if (event?.shiftKey && this.lastNotebookSelectionFolder && ordered.length) {
      const anchorIndex = ordered.indexOf(this.lastNotebookSelectionFolder);
      const targetIndex = ordered.indexOf(safeFolder);
      if (anchorIndex >= 0 && targetIndex >= 0) {
        const [from, to] = anchorIndex <= targetIndex ? [anchorIndex, targetIndex] : [targetIndex, anchorIndex];
        ordered.slice(from, to + 1).forEach((folder) => current.add(folder));
      } else if (current.has(safeFolder)) {
        current.delete(safeFolder);
      } else {
        current.add(safeFolder);
      }
    } else if (current.has(safeFolder)) {
      current.delete(safeFolder);
    } else {
      current.add(safeFolder);
    }

    this.lastNotebookSelectionFolder = safeFolder;
    this.setSelectedNotebookFolders([...current]);
    this.render();
  }

  isNotebookSelected(folderPath) {
    return this.getSelectedNotebookFolders().includes(folderPath);
  }

  clearNotebookReorderMarkers() {
    this.contentEl
      .querySelectorAll(
        ".cozy-nest-notebook-card.is-reorder-before, .cozy-nest-notebook-card.is-reorder-after, .cozy-nest-notebook-shelf.is-notebook-shelf-target, .cozy-nest-notebook-new-shelf-drop.is-create-shelf-target",
      )
      .forEach((element) => {
        element.removeClass("is-reorder-before", "is-reorder-after", "is-notebook-shelf-target", "is-create-shelf-target");
      });
  }

  getNotebookReorderPlacement(card, event) {
    const rect = card.getBoundingClientRect();
    const ratioX = (event.clientX - rect.left) / Math.max(rect.width, 1);
    return ratioX < 0.5 ? "before" : "after";
  }

  markNotebookReorderTarget(card, placement, shelf = null, createShelfZone = null) {
    this.clearNotebookReorderMarkers();
    if (createShelfZone instanceof HTMLElement) {
      createShelfZone.addClass("is-create-shelf-target");
      return;
    }
    if (shelf instanceof HTMLElement && !card) {
      shelf.addClass("is-notebook-shelf-target");
      return;
    }
    if (!card || !placement) {
      return;
    }
    card.addClass(placement === "before" ? "is-reorder-before" : "is-reorder-after");
  }

  findNotebookShelfDropTarget(shelf, shelfIndex, event) {
    const cards = [...shelf.querySelectorAll(".cozy-nest-notebook-card")].filter((card) => {
      const folder = card.getAttribute("data-folder") || "";
      return folder && folder !== this.draggedNotebookFolder;
    });
    if (!cards.length) {
      return {
        shelf,
        shelfIndex,
        card: null,
        placement: "after",
      };
    }

    const pointed = document
      .elementsFromPoint(event.clientX, event.clientY)
      .find((element) => element instanceof HTMLElement && element.closest(".cozy-nest-notebook-card"));
    const directCard = pointed instanceof HTMLElement ? pointed.closest(".cozy-nest-notebook-card") : null;
      if (directCard instanceof HTMLElement) {
      return {
        shelf,
        shelfIndex,
        card: directCard,
        placement: this.getNotebookReorderPlacement(directCard, event),
      };
    }

    let best = null;
    cards.forEach((card) => {
      const rect = card.getBoundingClientRect();
      const dx = event.clientX < rect.left ? rect.left - event.clientX : event.clientX > rect.right ? event.clientX - rect.right : 0;
      const dy = event.clientY < rect.top ? rect.top - event.clientY : event.clientY > rect.bottom ? event.clientY - rect.bottom : 0;
      const distance = Math.sqrt(dx * dx + dy * dy);
      if (!best || distance < best.distance) {
        best = {
          card,
          placement: event.clientX <= rect.left + rect.width / 2 ? "before" : "after",
          distance,
        };
      }
    });

    return best
      ? { shelf, shelfIndex, card: best.card, placement: best.placement }
      : { shelf, shelfIndex, card: null, placement: "after" };
  }

  clearPanelReorderMarkers() {
    this.contentEl
      .querySelectorAll(".cozy-nest-panel-slot.is-drop-before, .cozy-nest-panel-slot.is-drop-after, .cozy-nest-column.is-panel-drop-target, .cozy-nest-column.is-panel-drop-column-before, .cozy-nest-column.is-panel-drop-column-after")
      .forEach((element) => {
        element.removeClass("is-drop-before", "is-drop-after", "is-panel-drop-target", "is-panel-drop-column-before", "is-panel-drop-column-after");
      });
  }

  getPanelReorderPlacement(slot, event) {
    const rect = slot.getBoundingClientRect();
    const ratioY = (event.clientY - rect.top) / Math.max(rect.height, 1);
    return ratioY < 0.5 ? "before" : "after";
  }

  getPanelDropMode(slot, event) {
    const rect = slot.getBoundingClientRect();
    const ratioX = (event.clientX - rect.left) / Math.max(rect.width, 1);
    if (ratioX <= 0.22) {
      return "column-before";
    }
    if (ratioX >= 0.78) {
      return "column-after";
    }
    return "stack";
  }

  markPanelReorderTarget(slot, placement, column, mode = "stack") {
    this.clearPanelReorderMarkers();
    if (column) {
      column.addClass("is-panel-drop-target");
    }
    if (mode === "column-before" && column) {
      column.addClass("is-panel-drop-column-before");
      return;
    }
    if (mode === "column-after" && column) {
      column.addClass("is-panel-drop-column-after");
      return;
    }
    if (!slot || !placement) {
      return;
    }
    slot.addClass(placement === "before" ? "is-drop-before" : "is-drop-after");
  }

  findPanelColumnDropTarget(column, event) {
    const columnId = column.getAttribute("data-column") || "center";
    const slots = [...column.querySelectorAll(".cozy-nest-panel-slot")].filter((slot) => {
      const panelId = slot.getAttribute("data-panel-id") || "";
      return panelId && panelId !== this.draggedPanelId;
    });
    if (!slots.length) {
      return { slot: null, placement: "after", mode: "stack", column: columnId };
    }

    const pointed = document
      .elementsFromPoint(event.clientX, event.clientY)
      .find((element) => element instanceof HTMLElement && element.closest(".cozy-nest-panel-slot"));
    const directSlot = pointed instanceof HTMLElement ? pointed.closest(".cozy-nest-panel-slot") : null;
    if (directSlot instanceof HTMLElement && directSlot.closest(".cozy-nest-column") === column) {
      const mode = this.getPanelDropMode(directSlot, event);
      return {
        slot: directSlot,
        placement: this.getPanelReorderPlacement(directSlot, event),
        mode,
        column: columnId,
      };
    }

    let best = null;
    slots.forEach((slot) => {
      const rect = slot.getBoundingClientRect();
      const dy = event.clientY < rect.top ? rect.top - event.clientY : event.clientY > rect.bottom ? event.clientY - rect.bottom : 0;
      if (!best || dy < best.distance) {
        const mode = this.getPanelDropMode(slot, event);
        best = {
          slot,
          placement: event.clientY <= rect.top + rect.height / 2 ? "before" : "after",
          mode,
          distance: dy,
        };
      }
    });

    return best
      ? { slot: best.slot, placement: best.placement, mode: best.mode, column: columnId }
      : { slot: null, placement: "after", mode: "stack", column: columnId };
  }

  attachPanelColumnReorder(column) {
    column.addEventListener("dragover", (event) => {
      if (!this.isPanelReorderDrag(event.dataTransfer)) {
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      const columnId = column.getAttribute("data-column") || "center";
      const target = this.findPanelColumnDropTarget(column, event);
      this.panelDropTarget = {
        mode: target?.mode || "stack",
        column: columnId,
        panelId: target?.slot?.getAttribute("data-panel-id") || "",
        placement: target?.placement || "after",
      };
      this.markPanelReorderTarget(target?.slot, this.panelDropTarget.placement, column, this.panelDropTarget.mode);
    });

    column.addEventListener("drop", async (event) => {
      if (!this.isPanelReorderDrag(event.dataTransfer)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const columnId = column.getAttribute("data-column") || "center";
      const draggedPanelId = event.dataTransfer?.getData(PANEL_DRAG_TYPE) || this.draggedPanelId;
      const fallbackTarget = this.findPanelColumnDropTarget(column, event);
      const target = this.panelDropTarget?.column === columnId
        ? this.panelDropTarget
        : {
            mode: fallbackTarget?.mode || "stack",
            column: columnId,
            panelId: fallbackTarget?.slot?.getAttribute("data-panel-id") || "",
            placement: fallbackTarget?.placement || "after",
          };
      this.clearPanelReorderMarkers();
      if (!draggedPanelId) {
        return;
      }
      if (target.mode === "column-before" || target.mode === "column-after") {
        await this.plugin.movePanelToNewColumnRelative(draggedPanelId, target.column, target.mode === "column-before" ? "before" : "after");
        return;
      }
      await this.plugin.movePanelRelative(draggedPanelId, target.panelId, target.column, target.placement);
    });

    column.addEventListener("dragleave", (event) => {
      if (!(event.relatedTarget instanceof Node) || !column.contains(event.relatedTarget)) {
        this.clearPanelReorderMarkers();
        this.panelDropTarget = null;
      }
    });
  }

  attachNotebookShelfReorder(shelf, shelfIndex) {
    shelf.addEventListener("dragover", (event) => {
      if (!this.isNotebookReorderDrag(event.dataTransfer)) {
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      const target = this.findNotebookShelfDropTarget(shelf, shelfIndex, event);
      if (!target) {
        return;
      }
      const targetFolder = target.card?.getAttribute("data-folder") || "";
      this.notebookDropTarget = {
        mode: "shelf",
        shelfIndex,
        folder: targetFolder,
        placement: target.placement || "after",
      };
      this.markNotebookReorderTarget(target.card, target.placement, target.shelf);
    });

    shelf.addEventListener("drop", async (event) => {
      if (!this.isNotebookReorderDrag(event.dataTransfer)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const sourceFolder = event.dataTransfer?.getData(NOTEBOOK_DRAG_TYPE) || this.draggedNotebookFolder;
      const fallbackTarget = this.findNotebookShelfDropTarget(shelf, shelfIndex, event);
      const target = this.notebookDropTarget?.mode === "shelf" && this.notebookDropTarget.shelfIndex === shelfIndex
        ? this.notebookDropTarget
        : {
            mode: "shelf",
            shelfIndex,
            folder: fallbackTarget?.card?.getAttribute("data-folder") || "",
            placement: fallbackTarget?.placement || "after",
          };
      this.clearNotebookReorderMarkers();
      if (!sourceFolder || !target) {
        return;
      }
      const targetFolder = target.folder || "";
      const placement = target.placement || "before";
      if (targetFolder === sourceFolder) {
        return;
      }
      await this.plugin.moveNotebookToShelfPosition(sourceFolder, shelfIndex, targetFolder, placement);
    });

    shelf.addEventListener("dragleave", (event) => {
      if (!(event.relatedTarget instanceof Node) || !shelf.contains(event.relatedTarget)) {
        this.clearNotebookReorderMarkers();
        this.notebookDropTarget = null;
      }
    });
  }

  attachNotebookNewShelfDrop(zone, afterShelfIndex) {
    zone.addEventListener("dragover", (event) => {
      if (!this.isNotebookReorderDrag(event.dataTransfer)) {
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = "move";
      this.notebookDropTarget = {
        mode: "new-shelf",
        afterShelfIndex,
      };
      this.markNotebookReorderTarget(null, "", null, zone);
    });

    zone.addEventListener("drop", async (event) => {
      if (!this.isNotebookReorderDrag(event.dataTransfer)) {
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      const sourceFolder = event.dataTransfer?.getData(NOTEBOOK_DRAG_TYPE) || this.draggedNotebookFolder;
      this.clearNotebookReorderMarkers();
      this.notebookDropTarget = null;
      if (!sourceFolder) {
        return;
      }
      await this.plugin.moveNotebookToNewShelf(sourceFolder, afterShelfIndex);
    });

    zone.addEventListener("dragleave", (event) => {
      if (!(event.relatedTarget instanceof Node) || !zone.contains(event.relatedTarget)) {
        this.clearNotebookReorderMarkers();
        this.notebookDropTarget = null;
      }
    });
  }

  attachNotebookWheelScroll(shelf) {
    shelf.addEventListener("wheel", (event) => {
      if (!(shelf instanceof HTMLElement)) {
        return;
      }
      const canScrollHorizontally = shelf.scrollWidth > shelf.clientWidth + 4;
      if (!canScrollHorizontally) {
        return;
      }
      const delta = Math.abs(event.deltaX) > Math.abs(event.deltaY) ? event.deltaX : event.deltaY;
      if (!delta) {
        return;
      }
      event.preventDefault();
      shelf.scrollLeft += delta;
    }, { passive: false });
  }

  fitNotebookShelves(panel) {
    if (!(panel instanceof HTMLElement) || typeof ResizeObserver === "undefined") {
      return;
    }

    try { panel._cozyNestNotebookFitObserver?.disconnect?.(); } catch (_) {}
    if (panel._cozyNestNotebookFitFrame != null) {
      try { window.cancelAnimationFrame(panel._cozyNestNotebookFitFrame); } catch (_) {}
    }

    let lastObservedWidth = -1;
    const fit = () => {
      if (panel._cozyNestNotebookFitFrame != null) {
        window.cancelAnimationFrame(panel._cozyNestNotebookFitFrame);
      }
      panel._cozyNestNotebookFitFrame = window.requestAnimationFrame(() => {
        panel._cozyNestNotebookFitFrame = null;
        if (!panel.isConnected) {
          observer.disconnect();
          return;
        }

        panel.querySelectorAll(".cozy-nest-notebook-shelf.is-shelf-view").forEach((shelf) => {
          if (!(shelf instanceof HTMLElement)) {
            return;
          }
          const cards = Array.from(shelf.querySelectorAll(":scope > .cozy-nest-notebook-card.is-shelf-card"));
          if (!cards.length) {
            return;
          }

          const shelfStyle = window.getComputedStyle(shelf);
          const gap = Number.parseFloat(shelfStyle.columnGap) || 0;
          const padding = (Number.parseFloat(shelfStyle.paddingLeft) || 0) + (Number.parseFloat(shelfStyle.paddingRight) || 0);
          const currentScale = clamp(
            Number.parseFloat(shelfStyle.getPropertyValue("--cozy-shelf-fit")) || 1,
            0.44,
            1,
          );
          const naturalCardsWidth = cards.reduce((total, card) => (
            total + card.getBoundingClientRect().width / currentScale
          ), 0);
          const availableWidth = Math.max(1, shelf.clientWidth - padding - gap * Math.max(0, cards.length - 1));
          const scale = Math.min(1, Math.max(0.44, availableWidth / Math.max(1, naturalCardsWidth)));
          const nextScale = scale.toFixed(3);
          if (shelf.style.getPropertyValue("--cozy-shelf-fit") !== nextScale) {
            shelf.style.setProperty("--cozy-shelf-fit", nextScale);
          }
        });
      });
    };

    const observer = new ResizeObserver((entries) => {
      const width = Number(entries?.[0]?.contentRect?.width ?? panel.clientWidth);
      // El zoom modifica la altura. Solo recalcular cuando cambia el ancho evita
      // el ciclo ResizeObserver -> zoom -> altura -> ResizeObserver.
      if (Math.abs(width - lastObservedWidth) < 0.5) {
        return;
      }
      lastObservedWidth = width;
      fit();
    });
    panel._cozyNestNotebookFitObserver = observer;
    observer.observe(panel);
    fit();
  }

  createChip(parent, label) {
    const chip = parent.createEl("span", { cls: "cozy-nest-chip", text: label });
    this.plugin.applyThemeFrameAsset(chip, "chipFrame", { defaultRadius: 999 });
    return chip;
  }

  createInlineButton(parent, label, onClick, isPrimary = false) {
    const button = parent.createEl("button", {
      cls: `cozy-nest-inline-button${isPrimary ? " mod-cta" : ""}`,
      text: label,
    });
    this.plugin.applyThemeFrameAsset(button, "buttonFrame", { defaultRadius: 999 });
    button.addEventListener("click", onClick);
    return button;
  }

  createHeaderMenuButton(parent, actions = []) {
    const button = parent.createEl("button", {
      cls: "cozy-nest-inline-button cozy-nest-header-menu-btn",
      text: "\u22EE",
      attr: { "aria-label": "Opciones del dashboard" },
    });
    this.plugin.applyThemeFrameAsset(button, "buttonFrame", { defaultRadius: 999 });
    button.addEventListener("click", (event) => {
      event.preventDefault();
      event.stopPropagation();
      const menu = new Menu();
      actions.forEach(({ title, icon, onClick }) => {
        menu.addItem((item) => {
          item.setTitle(this.plugin.t(title));
          if (icon) item.setIcon(icon);
          item.onClick(onClick);
        });
      });
      menu.showAtMouseEvent(event);
    });
    return button;
  }

  renderPresetButtons(parent, options, activeId, onSelect) {
    const row = parent.createDiv({ cls: "cozy-nest-toggle-list cozy-nest-size-toggle-list" });
    options.forEach((option) => {
      const button = this.createInlineButton(row, option.label, async () => {
        if (option.id === activeId) {
          return;
        }
        await onSelect(option.id);
      }, option.id === activeId);
      if (option.id === activeId) {
        button.addClass("is-current");
      }
    });
    return row;
  }

  createCustomizationSection(parent, title, isOpen = false) {
    const sectionId = slugify(title) || String(title || "").toLowerCase().trim();
    const details = parent.createEl("details", { cls: "cozy-nest-custom-section" });
    const savedState = this.customizationSectionOpenState instanceof Map
      ? this.customizationSectionOpenState.get(sectionId)
      : undefined;
    const shouldOpen = savedState === undefined ? isOpen : Boolean(savedState);
    if (shouldOpen) {
      details.setAttr("open", "");
    }
    details.setAttr("data-section-id", sectionId);
    details.addEventListener("toggle", () => {
      if (!(this.customizationSectionOpenState instanceof Map)) {
        this.customizationSectionOpenState = new Map();
      }
      this.customizationSectionOpenState.set(sectionId, details.open);
    });
    details.createEl("summary", { cls: "cozy-nest-custom-section-summary", text: title });
    return details.createDiv({ cls: "cozy-nest-custom-section-body" });
  }

  createPanel(parent, title, description) {
    const panel = parent.createDiv({ cls: "cozy-nest-panel" });
    const heading = panel.createDiv({ cls: "cozy-nest-panel-heading" });
    heading.createEl("h2", { text: title });
    return panel;
  }

  /**
   * Acciones contextuales del panel, segun su tipo. Se inyectan en el menu ⋮
   * arriba del panel para evitar botones "+" sueltos y mantener la UI limpia.
   */
  getPanelMenuActions(panelItem) {
    if (!panelItem || !panelItem.type) return [];
    switch (panelItem.type) {
      case "shortcuts":
        return [{
          title: "Agregar atajo",
          icon: "plus",
          onClick: () => this.plugin.openCustomLinkModal(),
        }];
      case "recent":
        return [{
          title: "Agregar favorita",
          icon: "star",
          onClick: () => { void this.plugin.addPinnedNoteWithPrompt(); },
        }];
      case "pinned_notes":
        return [{
          title: "Fijar nota",
          icon: "plus",
          onClick: () => { void this.plugin.addPinnedNoteWithPrompt(); },
        }];
      case "graph":
        return [{
          title: "Refrescar graph",
          icon: "refresh-cw",
          onClick: () => this.refreshPanelInstance(panelItem.id),
        }, {
          title: "Abrir graph aparte",
          icon: "external-link",
          onClick: () => { void this.plugin.openNativeGraphView(); },
        }];
      case "vault_map":
        return [{
          title: "Recargar",
          icon: "refresh-cw",
          onClick: () => this.refreshPanelInstance(panelItem.id),
        }];
      case "vault_note":
        return [{
          title: "Cambiar nota",
          icon: "refresh-cw",
          onClick: () => {
            new FileSuggestModal(this.plugin.app, async (chosenFile) => {
              await this.plugin.updatePanel(panelItem.id, { filePath: chosenFile.path });
            }).open();
          },
        }, {
          title: "Abrir en editor",
          icon: "external-link",
          onClick: () => {
            const path = String(panelItem.filePath || "");
            if (path) void this.plugin.app.workspace.openLinkText(path, "", false);
          },
        }];
      case "tasknotes":
      case "notion_bases":
        return [{
          title: "Abrir aparte",
          icon: "external-link",
          onClick: () => {
            const file = this.resolvePluginIntegrationFile(panelItem);
            if (file) void this.openPluginIntegrationFile(panelItem.type, file);
          },
        }, {
          title: "Recargar vista",
          icon: "refresh-cw",
          onClick: () => this.refreshPanelInstance(panelItem.id),
        }];
      case "timer": {
        const actions = [{
          title: "Configurar reloj",
          icon: "settings",
          onClick: () => this.plugin.openTimerPanelModal(panelItem.id),
        }];
        if (panelItem.timerTaskPath) {
          actions.push({
            title: "Abrir tarea",
            icon: "external-link",
            onClick: () => {
              void this.plugin.app.workspace.openLinkText(panelItem.timerTaskPath, "", false);
            },
          });
        }
        return actions;
      }
      case "image_gallery":
        return [{
          title: "Elegir carpeta",
          icon: "folder-open",
          onClick: () => {
            new FolderSuggestModal(this.plugin.app, async (folder) => {
              await this.plugin.updatePanel(panelItem.id, { folderPath: folder.path });
            }).open();
          },
        }];
      case "canvas_board": {
        const canvasItems = (panelItem.items || [])
          .map((entry) => ({
            item: entry,
            file: this.plugin.app.vault.getAbstractFileByPath(entry.path),
          }))
          .filter(({ file }) => file instanceof TFile && file.extension === "canvas");
        const actions = [{
          title: "Agregar Canvas activo",
          icon: "plus",
          onClick: () => { void this.plugin.addActiveFileToPanel(panelItem.id); },
        }];
        if (canvasItems.length === 1) {
          const [{ item, file }] = canvasItems;
          actions.unshift({
            title: "Abrir Canvas aparte",
            icon: "external-link",
            onClick: () => { void this.plugin.openFile(file); },
          });
          actions.push({
            title: "Quitar Canvas de la ventana",
            icon: "x",
            onClick: () => { void this.plugin.removePanelItem(panelItem.id, item.id); },
          });
        }
        return actions;
      }
      case "image_frame":
        return [{
          title: "Cambiar imagen",
          icon: "image",
          onClick: () => {
            new ImageSuggestModal(this.plugin.app, async (imageFile) => {
              const updates = {
                filePath: imageFile.path,
                title: imageFile.name || imageFile.basename || "Imagen",
              };
              try {
                const url = this.plugin.app.vault.getResourcePath(imageFile);
                const ratio = await this.plugin.readImageAspectRatio(url);
                if (Number.isFinite(ratio) && ratio > 0.1 && ratio < 10) {
                  updates.imageAspectRatio = ratio;
                }
              } catch (_) {}
              await this.plugin.updatePanel(panelItem.id, updates, { usePushDown: false });
            }).open();
          },
        }, {
          title: "Abrir imagen",
          icon: "external-link",
          onClick: () => {
            const path = String(panelItem.filePath || "");
            if (path) void this.plugin.app.workspace.openLinkText(path, "", false);
          },
        }];
      case "collection":
      case "notes_blocks":
        return [];
      case "quick_note_draft":
        return [{
          title: "Guardar y limpiar",
          icon: "save",
          onClick: () => { void this.plugin.saveQuickDraftPanelAsNote(panelItem.id, { clearDraft: true }); },
        }, {
          title: "Guardar copia",
          icon: "copy",
          onClick: () => { void this.plugin.saveQuickDraftPanelAsNote(panelItem.id, { clearDraft: false }); },
        }, {
          title: "Limpiar borrador",
          icon: "eraser",
          onClick: () => { void this.plugin.clearQuickDraftPanel(panelItem.id); },
        }];
      case "tasks":
        return [{
          title: "Crear task",
          icon: "plus",
          onClick: () => { void this.plugin.createTaskNoteWithPrompt(); },
        }];
      default:
        return [];
    }
  }

  /** Crea un boton ⋮ que al hacer click abre un Menu nativo de Obsidian con las acciones pasadas. */
  createItemMenu(parent, actions) {
    const btn = parent.createEl("button", {
      cls: "cozy-nest-item-menu-btn",
      text: "\u22EE",
      attr: { "aria-label": "Opciones" },
    });
    btn.addEventListener("click", (event) => {
      event.stopPropagation();
      event.preventDefault();
      const menu = new Menu();
      actions.forEach(({ title, icon, onClick }) => {
        menu.addItem((item) => {
          item.setTitle(this.plugin.t(title));
          if (icon) item.setIcon(icon);
          item.onClick(onClick);
        });
      });
      menu.showAtMouseEvent(event);
    });
    return btn;
  }

  renderQuickActions(parent, today, todayJournalExists) {
    const panel = this.createPanel(parent, "Arranque", "Botones rápidos para capturar y ordenar el día.");
    const actionGrid = panel.createDiv({ cls: "cozy-nest-action-grid" });

    this.createActionCard(actionGrid, "Nueva nota", "Crea una nota con título manual.", "📝", async () => {
      await this.plugin.createNoteWithPrompt();
    });
    this.createActionCard(actionGrid, "Quick note", "Guarda una nota con fecha y hora para capturar algo al vuelo.", "⚡", async () => {
      await this.plugin.createQuickNote();
    });
    this.createActionCard(actionGrid, "Journal de hoy", todayJournalExists ? "Abrí tu entrada de hoy." : "Crea la entrada del día en un click.", "📔", async () => {
      await this.plugin.openOrCreateJournal(today);
    });

    const stats = panel.createDiv({ cls: "cozy-nest-stat-list" });
    this.createStatLine(stats, "Ruta del journal", `${this.plugin.settings.journalFolder}/${today.getFullYear()}/${toDateKey(today)}.md`);
    this.createStatLine(stats, "Mes visible", formatMonthLabel(this.currentMonth, this.plugin.getLocale()));
    this.createStatLine(stats, "Template activo", this.plugin.getThemePackLabel(this.plugin.settings.themePackId));
    this.createStatLine(stats, "Paleta activa", this.plugin.getThemeLabel(this.plugin.settings.themePreset));
    return panel;
  }

  createActionCard(parent, title, description, icon, onClick) {
    const card = parent.createEl("button", { cls: "cozy-nest-action-card" });
    card.addEventListener("click", onClick);
    card.createEl("span", { cls: "cozy-nest-action-icon", text: icon });
    card.createEl("strong", { text: title });
    card.createEl("span", { cls: "cozy-nest-action-copy", text: description });
    return card;
  }

  createStatLine(parent, label, value) {
    const line = parent.createDiv({ cls: "cozy-nest-stat-line" });
    line.createEl("span", { cls: "cozy-nest-stat-label", text: label });
    line.createEl("span", { cls: "cozy-nest-stat-value", text: value });
  }

  createControlSection(parent, title, description = "", isOpen = false) {
    const sectionId = `control-${slugify(title) || String(title || "").toLowerCase().trim()}`;
    const details = parent.createEl("details", { cls: "cozy-nest-control-section" });
    const savedState = this.customizationSectionOpenState instanceof Map
      ? this.customizationSectionOpenState.get(sectionId)
      : undefined;
    if (savedState === undefined ? isOpen : Boolean(savedState)) {
      details.setAttr("open", "");
    }
    const summary = details.createEl("summary", { cls: "cozy-nest-control-section-summary" });
    const copy = summary.createDiv({ cls: "cozy-nest-control-section-copy" });
    copy.createEl("strong", { text: title });
    if (description) copy.createEl("span", { text: description });
    details.addEventListener("toggle", () => {
      if (!(this.customizationSectionOpenState instanceof Map)) {
        this.customizationSectionOpenState = new Map();
      }
      this.customizationSectionOpenState.set(sectionId, details.open);
    });
    return details.createDiv({ cls: "cozy-nest-control-section-body" });
  }

  renderControlThemePicker(parent) {
    const themeList = parent.createDiv({ cls: "cozy-nest-theme-list cozy-nest-control-theme-list" });
    this.plugin.getAvailableThemePacks().forEach((pack) => {
      const button = themeList.createEl("button", {
        cls: `cozy-nest-theme-button cozy-nest-control-theme-button${this.plugin.settings.themePackId === pack.id ? " is-active" : ""}`,
        attr: { type: "button", title: pack.description || pack.label },
      });
      button.addEventListener("click", async () => {
        if (this.plugin.settings.themePackId === pack.id) return;
        this.plugin.settings.themePackId = pack.id;
        await this.plugin.savePluginSettings();
      });
      const swatches = button.createDiv({ cls: "cozy-nest-theme-swatches" });
      (pack.previewSwatches || []).slice(0, 4).forEach((swatch) => {
        const dot = swatches.createSpan({ cls: "cozy-nest-theme-dot" });
        dot.style.backgroundColor = swatch;
      });
      const copy = button.createDiv({ cls: "cozy-nest-theme-copy" });
      copy.createEl("strong", { text: pack.label });
    });
  }

  renderControlAppearance(parent) {
    const colorRow = parent.createDiv({ cls: "cozy-nest-control-color-row" });
    const colorCopy = colorRow.createDiv({ cls: "cozy-nest-control-color-copy" });
    colorCopy.createEl("strong", { text: "Color de ventanas" });
    colorCopy.createEl("span", { text: "Puedes elegir uno o dejar que cada tema use el suyo." });
    const globalColor = normalizeOptionalColorHex(this.plugin.settings.globalPanelColor);
    const picker = colorRow.createEl("input", {
      cls: "cozy-nest-control-color-input",
      attr: { type: "color", value: globalColor || "#ffffff", "aria-label": "Color de ventanas" },
    });
    picker.addEventListener("change", async () => {
      this.plugin.settings.globalPanelColor = normalizeOptionalColorHex(picker.value);
      await this.plugin.savePluginSettings();
    });
    const followTheme = colorRow.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Usar color del tema",
      attr: { type: "button" },
    });
    followTheme.addEventListener("click", async () => {
      this.plugin.settings.globalPanelColor = "";
      await this.plugin.savePluginSettings();
    });

    this.createControlSlider(
      parent,
      "Solidez de ventanas",
      normalizePanelOpacityPercent(this.plugin.settings.globalPanelOpacity, DEFAULT_SETTINGS.globalPanelOpacity),
      15,
      100,
      5,
      async (value, commit) => {
        const next = normalizePanelOpacityPercent(value, DEFAULT_SETTINGS.globalPanelOpacity);
        this.plugin.settings.globalPanelOpacity = next;
        this.plugin.previewPanelBackgrounds({ globalPanelOpacity: next });
        if (commit) await this.plugin.savePluginSettings({ silent: true });
      },
    );
    parent.createEl("p", {
      cls: "cozy-nest-control-hint",
      text: "100% es completamente solido; los valores bajos dejan ver el fondo.",
    });
  }

  renderControlBackground(parent) {
    const modes = [
      { id: "auto", label: "Tema" },
      { id: "image", label: "Imagen" },
      { id: "color", label: "Color" },
      { id: "gradient", label: "Gradiente" },
    ];
    const currentMode = ["auto", "image", "color", "gradient"].includes(this.plugin.settings.boardBackgroundMode)
      ? this.plugin.settings.boardBackgroundMode
      : "auto";
    const modeGrid = parent.createDiv({ cls: "cozy-nest-control-mode-grid" });
    modes.forEach((mode) => {
      const button = modeGrid.createEl("button", {
        cls: `cozy-nest-control-mode${currentMode === mode.id ? " is-active" : ""}`,
        text: mode.label,
        attr: { type: "button" },
      });
      button.addEventListener("click", async () => {
        if (this.plugin.settings.boardBackgroundMode === mode.id) return;
        this.plugin.settings.boardBackgroundMode = mode.id;
        await this.plugin.savePluginSettings();
      });
    });

    const preview = parent.createDiv({ cls: "cozy-nest-control-background-preview" });
    const backdrop = this.plugin.resolveBoardBackground();
    if (backdrop?.backgroundImage) {
      preview.style.backgroundImage = backdrop.backgroundImage;
      preview.style.backgroundPosition = `${backdrop.posX || "50%"} ${backdrop.posY || "50%"}`;
    }
    const previewCopy = preview.createDiv({ cls: "cozy-nest-control-background-preview-copy" });
    previewCopy.createEl("strong", { text: currentMode === "auto" ? "Fondo del tema" : currentMode === "image" ? "Imagen del vault" : currentMode === "gradient" ? "Gradiente" : "Color" });
    previewCopy.createEl("span", {
      text: this.plugin.settings.boardBackgroundImagePath || "Arrastra una imagen aqui para usarla como fondo.",
    });
    this.attachDropZone(preview, async (files) => {
      const imageFile = files.find((file) => this.plugin.isSupportedImageFile(file));
      if (!imageFile) {
        new Notice("Necesito una imagen del vault para usarla como fondo general.");
        return;
      }
      await this.plugin.setBoardBackground(imageFile);
    }, {
      hoverClass: "is-drop-target",
      enableAutoScroll: false,
      onDragOver: (event) => event.stopPropagation(),
    });
    preview.addEventListener("dragenter", (event) => event.stopPropagation());

    const imageActions = parent.createDiv({ cls: "cozy-nest-control-background-actions" });
    const chooseImage = imageActions.createEl("button", {
      cls: "cozy-nest-inline-button mod-cta",
      text: "Elegir imagen",
      attr: { type: "button" },
    });
    chooseImage.addEventListener("click", () => {
      new ImageSuggestModal(this.plugin.app, async (imageFile) => {
        await this.plugin.setBoardBackground(imageFile);
      }).open();
    });
    if (this.plugin.settings.boardBackgroundImagePath || currentMode !== "auto") {
      const useTheme = imageActions.createEl("button", {
        cls: "cozy-nest-inline-button",
        text: "Volver al tema",
        attr: { type: "button" },
      });
      useTheme.addEventListener("click", async () => {
        await this.plugin.clearBoardBackground();
      });
    }

    if (currentMode === "color" || currentMode === "gradient") {
      const colors = parent.createDiv({ cls: "cozy-nest-control-background-colors" });
      const first = colors.createEl("label", { cls: "cozy-nest-control-color-field" });
      first.createSpan({ text: currentMode === "gradient" ? "Color inicial" : "Color" });
      const firstInput = first.createEl("input", {
        attr: { type: "color", value: this.plugin.settings.boardBackgroundColor1 || "#f5e8cf" },
      });
      firstInput.addEventListener("change", async () => {
        this.plugin.settings.boardBackgroundColor1 = normalizeColorHex(firstInput.value, "#f5e8cf");
        await this.plugin.savePluginSettings();
      });
      if (currentMode === "gradient") {
        const second = colors.createEl("label", { cls: "cozy-nest-control-color-field" });
        second.createSpan({ text: "Color final" });
        const secondInput = second.createEl("input", {
          attr: { type: "color", value: this.plugin.settings.boardBackgroundColor2 || "#d78a55" },
        });
        secondInput.addEventListener("change", async () => {
          this.plugin.settings.boardBackgroundColor2 = normalizeColorHex(secondInput.value, "#d78a55");
          await this.plugin.savePluginSettings();
        });
      }
    }
  }

  renderControlCenter(parent, today, todayJournalExists) {
    const panel = this.createPanel(parent, "Centro de controles", "Idioma, temas, fondo y controles esenciales en un solo lugar.");
    panel.addClass("cozy-nest-control-center-panel");

    const now = new Date();
    const hero = panel.createDiv({ cls: "cozy-nest-control-hero" });
    hero.createEl("div", { cls: "cozy-nest-control-time", text: `${pad(now.getHours())}:${pad(now.getMinutes())}` });
    const heroMeta = hero.createDiv({ cls: "cozy-nest-control-hero-meta" });
    heroMeta.createEl("span", { text: now.toLocaleDateString(this.plugin.getLocale(), { weekday: "long" }) });
    heroMeta.createEl("strong", { text: now.toLocaleDateString(this.plugin.getLocale(), { day: "2-digit", month: "short" }) });

    const languageControl = panel.createDiv({ cls: "cozy-nest-control-language" });
    const languageCopy = languageControl.createDiv({ cls: "cozy-nest-control-language-copy" });
    languageCopy.createEl("strong", { text: "Idioma del dashboard" });
    languageCopy.createEl("span", { text: "Cambia toda la interfaz de NestBoard." });
    const languageSelect = languageControl.createEl("select", {
      cls: "cozy-nest-control-language-select",
      attr: { "aria-label": "Idioma del dashboard" },
    });
    LANGUAGE_OPTIONS.forEach((option) => {
      languageSelect.createEl("option", { value: option.id, text: option.label });
    });
    languageSelect.value = this.plugin.getLanguage();
    languageSelect.addEventListener("change", async () => {
      await this.plugin.setLanguage(languageSelect.value);
      this.plugin.refreshViews();
    });

    const commandGrid = panel.createDiv({ cls: "cozy-nest-control-command-grid" });
    this.createControlButton(commandGrid, "Panel", "Agregar ventana", async () => {
      new AddWindowModal(this.app, this.plugin).open();
    }, true);
    this.createControlButton(commandGrid, "Cuaderno", "Nuevo grupo", async () => {
      await this.plugin.createGroupWithPrompt();
    });
    this.createControlButton(commandGrid, "Nota", "Nueva nota", async () => {
      await this.plugin.createNoteWithPrompt();
    });
    this.createControlButton(commandGrid, "Captura", "Quick note", async () => {
      await this.plugin.createQuickNote();
    });
    this.createControlButton(commandGrid, todayJournalExists ? "Journal" : "Crear", todayJournalExists ? "Abrir hoy" : "Journal hoy", async () => {
      await this.plugin.openOrCreateJournal(today);
    });
    this.createControlButton(commandGrid, this.dashboardEditMode ? "Listo" : "Mover", this.dashboardEditMode ? "Cerrar edicion" : "Editar tablero", () => {
      this.dashboardEditMode = !this.dashboardEditMode;
      this.render();
    });

    const themes = this.createControlSection(
      panel,
      "Temas",
      "Elige el aspecto completo del dashboard.",
      true,
    );
    this.renderControlThemePicker(themes);

    const background = this.createControlSection(
      panel,
      "Fondo",
      "Imagen, color o fondo del tema.",
      true,
    );
    this.renderControlBackground(background);

    const appearance = this.createControlSection(
      panel,
      "Apariencia",
      "Color y solidez de las ventanas.",
      false,
    );
    this.renderControlAppearance(appearance);

    const switches = this.createControlSection(
      panel,
      "Controles esenciales",
      "Seguridad y calendario.",
      false,
    );
    this.createControlSwitch(switches, "Modo seguro", this.plugin.settings.safeMode !== false, async (value) => {
      this.plugin.settings.safeMode = Boolean(value);
      await this.plugin.savePluginSettings();
    }, "Bloquea crear, mover o editar notas desde el dashboard.");
    this.createControlSwitch(switches, "Lunes primero", Boolean(this.plugin.settings.calendarStartsMonday), async (value) => {
      this.plugin.settings.calendarStartsMonday = Boolean(value);
      await this.plugin.savePluginSettings();
    }, "Orden del calendario mensual.");

    const integrations = this.createControlSection(
      panel,
      "Plugins activos",
      "Integraciones disponibles en este vault.",
      false,
    );
    const activeIntegrations = this.getIntegrationStatusList().filter((integration) => integration.active || integration.installed);
    const integrationGrid = integrations.createDiv({ cls: "cozy-nest-integration-grid" });
    activeIntegrations.forEach((integration) => {
      const item = integrationGrid.createDiv({ cls: "cozy-nest-integration-chip" });
      item.toggleClass("is-active", integration.active);
      item.toggleClass("is-installed", integration.installed && !integration.active);
      if (integration.active && integration.panelType) {
        item.addClass("is-draggable");
        item.setAttr("draggable", "true");
        item.setAttr("role", "button");
        item.setAttr("tabindex", "0");
        item.setAttr("aria-label", `Arrastrar ${integration.name} al tablero`);
        item.addEventListener("dragstart", (event) => {
          if (!event.dataTransfer) return;
          this.draggedIntegrationType = integration.panelType;
          event.dataTransfer.effectAllowed = "copy";
          event.dataTransfer.setData(INTEGRATION_DRAG_TYPE, integration.panelType);
          event.dataTransfer.setData("text/plain", integration.name);
          item.addClass("is-dragging");
        });
        item.addEventListener("dragend", () => {
          this.draggedIntegrationType = null;
          this.integrationDragEndedAt = Date.now();
          item.removeClass("is-dragging");
        });
        const addIntegrationWindow = () => {
          if (Date.now() - Number(this.integrationDragEndedAt || 0) < 300) return;
          void this.plugin.addPanel(integration.panelType, "center");
        };
        item.addEventListener("click", addIntegrationWindow);
        item.addEventListener("keydown", (event) => {
          if (event.key !== "Enter" && event.key !== " ") return;
          event.preventDefault();
          addIntegrationWindow();
        });
      }
      item.createEl("strong", { text: integration.name });
      item.createEl("span", {
        text: integration.active && integration.panelType
          ? "Activo · arrastra al tablero"
          : integration.active
            ? "Activo"
            : integration.installed
              ? "Instalado"
              : "No activo",
      });
      item.setAttr("title", integration.note);
    });
    if (!activeIntegrations.length) {
      integrations.createEl("p", {
        cls: "cozy-nest-control-hint",
        text: "No hay integraciones activas para mostrar.",
      });
    }

    return panel;
  }

  createControlButton(parent, label, detail, onClick, isPrimary = false) {
    const button = parent.createEl("button", {
      cls: `cozy-nest-control-button${isPrimary ? " mod-primary" : ""}`,
      attr: { type: "button" },
    });
    button.createEl("strong", { text: label });
    button.createEl("span", { text: detail });
    button.addEventListener("click", onClick);
    return button;
  }

  createControlSwitch(parent, label, value, onChange, description = "") {
    const row = parent.createEl("label", { cls: "cozy-nest-control-switch" });
    const copy = row.createDiv({ cls: "cozy-nest-control-switch-copy" });
    copy.createEl("strong", { text: label });
    if (description) {
      copy.createEl("span", { text: description });
    }
    const input = row.createEl("input", {
      attr: { type: "checkbox", "aria-label": label },
    });
    input.checked = Boolean(value);
    row.createSpan({ cls: "cozy-nest-control-switch-track" });
    input.addEventListener("change", async () => {
      input.disabled = true;
      try {
        await onChange(Boolean(input.checked));
      } finally {
        input.disabled = false;
      }
    });
    return row;
  }

  createControlSlider(parent, label, value, min, max, step, onChange) {
    const row = parent.createDiv({ cls: "cozy-nest-control-slider" });
    const top = row.createDiv({ cls: "cozy-nest-control-slider-top" });
    top.createEl("strong", { text: label });
    const valueEl = top.createEl("span", { text: `${value}%` });
    const input = row.createEl("input", {
      attr: {
        type: "range",
        min: String(min),
        max: String(max),
        step: String(step),
        value: String(value),
        "aria-label": label,
      },
    });
    input.addEventListener("input", async () => {
      const next = Number(input.value);
      valueEl.setText(`${next}%`);
      await onChange(next, false);
    });
    input.addEventListener("change", async () => {
      await onChange(Number(input.value), true);
    });
    return row;
  }

  getIntegrationStatusList() {
    const plugins = this.plugin.app.plugins?.plugins || {};
    const manifests = this.plugin.app.plugins?.manifests || {};
    const integrations = [
      { id: "notion-bases", name: "Notion Bases", panelType: "notion_bases", note: "Arrastralo al tablero para montar una base como ventana nativa." },
      { id: "tasknotes", name: "TaskNotes", panelType: "tasknotes", note: "Arrastralo al tablero para montar la vista de tareas como ventana nativa." },
      { id: "dataview", name: "Dataview", note: "Ideal para paneles con queries y tablas dinamicas." },
      { id: "obsidian-tasks-plugin", name: "Tasks", note: "Compatible con tareas Markdown y queries del plugin Tasks." },
      { id: "calendar", name: "Calendar", note: "Complementa el calendario de journals de NestBoard." },
      { id: "obsidian-kanban", name: "Kanban", note: "NestBoard puede montar boards markdown en ventanas libres." },
      { id: "table-editor-obsidian", name: "Tables", note: "Las tablas Markdown renderizadas se pueden estilizar dentro del dashboard." },
      { id: "templater-obsidian", name: "Templater", note: "Usable desde botones de comando y flujos de creacion." },
      { id: "quickadd", name: "QuickAdd", note: "Buen candidato para botones de captura personalizados." },
      { id: "obsidian-excalidraw-plugin", name: "Excalidraw", note: "NestBoard detecta notas Excalidraw como material visual." },
      { id: "obsidian-style-settings", name: "Style Settings", note: "Puede convivir con los tokens visuales del dashboard." },
    ];

    return integrations.map((integration) => ({
      ...integration,
      active: Boolean(plugins[integration.id]),
      installed: Boolean(plugins[integration.id] || manifests[integration.id]),
    }));
  }

  createVaultStat(parent, label, value) {
    const stat = parent.createDiv({ cls: "cozy-nest-vault-stat" });
    stat.createEl("strong", { text: String(value) });
    stat.createEl("span", { text: label });
    return stat;
  }

  createVaultFileButton(parent, file, options = {}) {
    if (!(file instanceof TFile)) {
      return null;
    }
    const kind = this.plugin.getNotebookItemKind(file);
    const kindLabel = this.plugin.getNotebookItemKindLabel(kind);
    const folderPath = normalizeFolderPath(file.parent?.path, "");
    const folderLabel = folderPath ? this.plugin.getNotebookDisplayPath(folderPath) : "Raiz del vault";
    const extensionLabel = file.extension ? `.${file.extension}` : "archivo";
    const button = parent.createEl("button", {
      cls: `cozy-nest-vault-file${options.compact ? " is-compact" : ""}`,
      attr: { title: file.path },
    });
    button.setAttr("data-kind", kind);
    button.addEventListener("click", async () => {
      await this.plugin.openFile(file);
    });

    const badge = button.createSpan({
      cls: "cozy-nest-vault-file-badge",
      text: kind === "image" ? "IMG" : kind === "canvas" ? "CV" : kind === "excalidraw" ? "EX" : (file.extension || "md").slice(0, 3).toUpperCase(),
    });
    if (kind === "image") {
      badge.empty();
      badge.createEl("img", {
        cls: "cozy-nest-vault-file-thumb",
        attr: {
          src: this.plugin.app.vault.getResourcePath(file),
          alt: file.basename,
          loading: "lazy",
        },
      });
    }
    const copy = button.createSpan({ cls: "cozy-nest-vault-file-copy" });
    copy.createEl("strong", { text: file.basename || file.name });
    if (!options.compact) {
      const meta = copy.createSpan({ cls: "cozy-nest-vault-file-meta" });
      meta.createSpan({ text: kindLabel });
      meta.createSpan({ text: folderLabel });
      meta.createSpan({ text: extensionLabel });
      button.createSpan({
        cls: "cozy-nest-vault-file-date",
        text: formatCompactDate(new Date(file.stat?.mtime || Date.now()), this.plugin.getLocale()),
      });
    }
    return button;
  }

  renderVaultExplorer(parent, notebooks) {
    const overview = this.plugin.getVaultOverview(notebooks);
    const explorer = parent.createDiv({ cls: "cozy-nest-vault-explorer cozy-nest-panel" });
    const isCollapsed = Boolean(this.plugin.settings.vaultExplorerCollapsed);
    explorer.toggleClass("is-collapsed", isCollapsed);
    this.plugin.applyThemeFrameAsset(explorer, "panelSide", { defaultRadius: 22 });

    const top = explorer.createDiv({ cls: "cozy-nest-vault-explorer-top" });
    const searchWrap = top.createDiv({ cls: "cozy-nest-vault-search-wrap" });
    searchWrap.createSpan({ cls: "cozy-nest-vault-search-icon", text: "/" });
    const search = searchWrap.createEl("input", {
      cls: "cozy-nest-vault-search-input",
      attr: {
        type: "search",
        placeholder: "Buscar en todo el vault...",
        "aria-label": "Buscar en todo el vault",
      },
    });
    const safeChip = top.createEl("button", {
      cls: `cozy-nest-safe-chip${this.plugin.isSafeMode() ? " is-on" : " is-off"}`,
      text: this.plugin.isSafeMode() ? "Solo lectura" : "Permite escribir",
      attr: {
        type: "button",
        title: "Abrir ajustes del modo seguro",
      },
    });
    safeChip.addEventListener("click", () => this.plugin.openSettings());
    const collapseButton = top.createEl("button", {
      cls: "cozy-nest-vault-collapse-button",
      text: isCollapsed ? "Mostrar" : "Ocultar",
      attr: {
        type: "button",
        "aria-expanded": isCollapsed ? "false" : "true",
        title: isCollapsed ? "Expandir buscador del vault" : "Colapsar buscador del vault",
      },
    });
    collapseButton.addEventListener("click", async () => {
      this.plugin.settings.vaultExplorerCollapsed = !this.plugin.settings.vaultExplorerCollapsed;
      await this.plugin.savePluginSettings();
    });

    const body = explorer.createDiv({ cls: "cozy-nest-vault-explorer-body" });
    const stats = body.createDiv({ cls: "cozy-nest-vault-stats" });
    this.createVaultStat(stats, "Notas", overview.markdownCount);
    this.createVaultStat(stats, "Cuadernos", overview.notebookCount);
    this.createVaultStat(stats, "Imágenes", overview.imageCount);
    this.createVaultStat(stats, "Archivos", overview.fileCount);

    const resultsHeader = body.createDiv({ cls: "cozy-nest-vault-results-header" });
    const resultsTitle = resultsHeader.createEl("strong", { text: "Recientes del vault" });
    const resultsHint = resultsHeader.createSpan({ text: "Explora todo el vault sin modificar archivos." });
    const results = body.createDiv({ cls: "cozy-nest-vault-results" });

    const renderResults = () => {
      const query = String(search.value || "").trim();
      const files = this.plugin.searchVaultFiles(query, query ? 12 : 6);
      resultsTitle.setText(query ? "Resultados del vault" : "Recientes del vault");
      resultsHint.setText(query
        ? `${files.length} resultado${files.length === 1 ? "" : "s"} para "${query}".`
        : "Explora todo el vault sin modificar archivos.");
      results.empty();
      if (!files.length) {
        results.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: query ? "No encontre archivos con esa busqueda." : "Todavia no hay archivos para mostrar.",
        });
        return;
      }
      files.forEach((file) => this.createVaultFileButton(results, file, { compact: true }));
    };

    search.addEventListener("input", renderResults);
    renderResults();
  }

  renderVaultMapPanel(parent, notebooks) {
    const overview = this.plugin.getVaultOverview(notebooks);
    const panel = this.createPanel(parent, "Mapa del vault", "Resumen visual de notas, archivos y cuadernos del vault. Solo lectura.");
    panel.addClass("cozy-nest-vault-map-panel");

    const stats = panel.createDiv({ cls: "cozy-nest-vault-map-stats" });
    this.createVaultStat(stats, "Notas", overview.markdownCount);
    this.createVaultStat(stats, "Canvas", overview.canvasCount);
    this.createVaultStat(stats, "Imágenes", overview.imageCount);
    this.createVaultStat(stats, "Carpetas", overview.folderCount);

    const sections = panel.createDiv({ cls: "cozy-nest-vault-map-sections" });
    const recentSection = sections.createDiv({ cls: "cozy-nest-vault-map-section" });
    recentSection.createEl("h3", { text: "Recientes del vault" });
    const recentList = recentSection.createDiv({ cls: "cozy-nest-vault-map-list" });
    overview.recentFiles.slice(0, 6).forEach((file) => this.createVaultFileButton(recentList, file, { compact: true }));
    if (!recentList.children.length) {
      recentList.createEl("p", { cls: "cozy-nest-empty-state", text: "No encontre archivos recientes." });
    }

    const notebookSection = sections.createDiv({ cls: "cozy-nest-vault-map-section" });
    notebookSection.createEl("h3", { text: "Cuadernos activos" });
    const notebookList = notebookSection.createDiv({ cls: "cozy-nest-vault-notebook-list" });
    overview.activeNotebooks.slice(0, 6).forEach((notebook) => {
      const button = notebookList.createEl("button", { cls: "cozy-nest-vault-notebook-row", attr: { title: notebook.folder } });
      button.addEventListener("click", () => this.plugin.openNotebookBrowser(notebook));
      button.createSpan({
        cls: "cozy-nest-vault-notebook-emoji",
        text: this.plugin.getNotebookEmoji(notebook.folder) || notebook.icon || "N",
      });
      const copy = button.createSpan({ cls: "cozy-nest-vault-file-copy" });
      copy.createEl("strong", { text: notebook.label });
      copy.createEl("span", { text: notebook.folder });
      button.createSpan({ cls: "cozy-nest-vault-file-date", text: `${notebook.noteCount} archivo${notebook.noteCount === 1 ? "" : "s"}` });
    });
    if (!notebookList.children.length) {
      notebookList.createEl("p", { cls: "cozy-nest-empty-state", text: "Todavia no hay cuadernos activos." });
    }
    return panel;
  }

  attachDropZone(element, onDrop, options = {}) {
    const hoverClass = options.hoverClass || "is-drop-target";
    const dropEffect = options.dropEffect || "copy";
    const shouldHandle = typeof options.shouldHandle === "function" ? options.shouldHandle : () => true;
    const resolveEntries = typeof options.resolveEntries === "function"
      ? options.resolveEntries
      : (dataTransfer) => this.plugin.resolveDroppedVaultFiles(dataTransfer);
    const onDragOver = typeof options.onDragOver === "function" ? options.onDragOver : null;
    const onReset = typeof options.onReset === "function" ? options.onReset : null;
    const onAutoScroll = typeof options.onAutoScroll === "function" ? options.onAutoScroll : null;
    const emptyNotice = options.emptyNotice || "No pude leer ese contenido arrastrado.";
    const enableAutoScroll = options.enableAutoScroll !== false;
    const resetOnReject = options.resetOnReject === true;
    let depth = 0;

    const activate = () => element.addClass(hoverClass);
    const reset = (notify = true) => {
      depth = 0;
      element.removeClass(hoverClass);
      if (enableAutoScroll && this.edgeScroller) {
        this.edgeScroller.stop();
      }
      if (notify && onReset) {
        try { onReset(); } catch (_) { /* noop */ }
      }
    };

    element.addEventListener("dragenter", (event) => {
      if (!event.dataTransfer || !shouldHandle(event)) {
        if (resetOnReject) reset();
        return;
      }
      depth += 1;
      activate();
      if (enableAutoScroll && this.edgeScroller) {
        const host = this.getScrollHost();
        if (host) {
          this.edgeScroller.start(host, onAutoScroll ? (state) => {
            try { onAutoScroll(state); } catch (_) { /* noop */ }
          } : null);
        }
      }
    });

    element.addEventListener("dragover", (event) => {
      if (!event.dataTransfer || !shouldHandle(event)) {
        if (resetOnReject) reset();
        return;
      }
      event.preventDefault();
      event.dataTransfer.dropEffect = dropEffect;
      activate();
      if (enableAutoScroll && this.edgeScroller) {
        this.edgeScroller.update(event.clientX, event.clientY);
      }
      if (onDragOver) {
        try { onDragOver(event); } catch (_) { /* noop */ }
      }
    });

    element.addEventListener("dragleave", () => {
      depth = Math.max(0, depth - 1);
      if (!depth) {
        reset();
      }
    });

    element.addEventListener("drop", async (event) => {
      if (!shouldHandle(event)) {
        if (resetOnReject) reset();
        return;
      }
      event.preventDefault();
      event.stopPropagation();
      // Conservamos el preview/hint hasta completar el drop. Si lo limpiaramos
      // antes, el board podria achicarse y cambiar la fila elegida justo al soltar.
      reset(false);
      let entries = [];
      try {
        entries = await Promise.resolve(resolveEntries(event.dataTransfer, event));
      } catch (error) {
        console.warn("[cozy-nest] No se pudo resolver el contenido arrastrado.", error);
      }
      if (!entries.length) {
        if (onReset) {
          try { onReset(); } catch (_) { /* noop */ }
        }
        new Notice(emptyNotice);
        return;
      }
      // Pasamos el event como segundo arg. Los callers antiguos lo ignoran (one-arg).
      try {
        await onDrop(entries, event);
      } finally {
        if (onReset) {
          try { onReset(); } catch (_) { /* noop */ }
        }
      }
    });
    return { reset };
  }

  isNotebookReorderDrag(dataTransfer) {
    if (!dataTransfer) {
      return false;
    }
    return Array.from(dataTransfer.types || []).includes(NOTEBOOK_DRAG_TYPE);
  }

  isPanelReorderDrag(dataTransfer) {
    if (!dataTransfer) {
      return false;
    }
    return Array.from(dataTransfer.types || []).includes(PANEL_DRAG_TYPE);
  }

  attachPanelReorder(handle, slot, panelItem) {
    handle.addEventListener("pointerdown", (event) => {
      if (event.button !== 0) {
        return;
      }
      const board = this.boardEl;
      const activePanelItem = this.plugin.settings.panelLayout.find((item) => item.id === panelItem.id) || panelItem;
      const metrics = this.getBoardGridMetrics(board);
      const slotRect = slot.getBoundingClientRect();
      if (!metrics) {
        return;
      }

      event.preventDefault();
      event.stopPropagation();
      this.draggedPanelId = activePanelItem.id;
      this.pendingPanelMove = null;
      this.activePanelDrag = {
        id: activePanelItem.id,
        offsetX: event.clientX - slotRect.left,
        offsetY: event.clientY - slotRect.top,
      };
      slot.addClass("is-dragging");
      this.showPanelGridPreview(activePanelItem.gridX || 0, activePanelItem.gridY || 0, activePanelItem.gridW || 3, activePanelItem.gridH || panelHeightToGridRows(activePanelItem.height));

      // Auto-scroll cuando el usuario mueve la ventana cerca de los bordes del host.
      const scrollHost = this.getScrollHost();
      if (scrollHost && this.edgeScroller) {
        this.edgeScroller.start(scrollHost, ({ clientX, clientY }) => {
          if (this.activePanelDrag?.id === activePanelItem.id) {
            this.updateActivePanelDragPreview({ clientX, clientY }, activePanelItem);
          }
        });
      }

      const handleMove = (moveEvent) => {
        if (this.edgeScroller) this.edgeScroller.update(moveEvent.clientX, moveEvent.clientY);
        this.updateActivePanelDragPreview(moveEvent, activePanelItem);
      };

      const handleUp = async () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        if (this.edgeScroller) this.edgeScroller.stop();
        slot.removeClass("is-dragging");
        this.draggedPanelId = null;
        this.activePanelDrag = null;
        this.clearPanelGridPreview();
        const nextMove = this.pendingPanelMove?.id === activePanelItem.id ? this.pendingPanelMove : null;
        this.pendingPanelMove = null;
        if (nextMove) {
          await this.plugin.updatePanel(activePanelItem.id, {
            gridX: nextMove.gridX,
            gridY: nextMove.gridY,
          }, { preferredId: activePanelItem.id, usePushDown: false });
        }
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp, { once: true });
    });
  }

  attachNotebookReorder(card, notebook) {
    card.setAttr("draggable", "true");

    card.addEventListener("dragstart", (event) => {
      if (!event.dataTransfer) {
        return;
      }
      this.draggedNotebookFolder = notebook.folder;
      event.dataTransfer.effectAllowed = "move";
      event.dataTransfer.setData(NOTEBOOK_DRAG_TYPE, notebook.folder);
      event.dataTransfer.setData("text/plain", notebook.folder);
      window.setTimeout(() => {
        card.addClass("is-dragging");
        this.contentEl.querySelectorAll(".cozy-nest-notebooks-panel").forEach((element) => {
          element.addClass("is-notebook-dragging");
        });
      }, 0);
    });

    card.addEventListener("dragend", () => {
      this.draggedNotebookFolder = null;
      this.notebookDropTarget = null;
      this.contentEl.querySelectorAll(".cozy-nest-notebook-card.is-dragging").forEach((element) => {
        element.removeClass("is-dragging");
      });
      this.contentEl.querySelectorAll(".cozy-nest-notebooks-panel.is-notebook-dragging").forEach((element) => {
        element.removeClass("is-notebook-dragging");
      });
      this.clearNotebookReorderMarkers();
    });
  }

  attachHeaderBackgroundInteraction(header) {
    this.attachDropZone(header, async (files) => {
      const imageFile = files.find((file) => this.plugin.isSupportedImageFile(file));
      if (!imageFile) {
        new Notice("Arrastra una imagen del vault para usarla como fondo.");
        return;
      }
      await this.plugin.setHeroBackground(imageFile);
    }, {
      hoverClass: "is-drop-target",
      resolveEntries: (dataTransfer) => this.plugin.resolveDroppedEntriesWithWebImages(dataTransfer),
      emptyNotice: "No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.",
    });

    if (!this.plugin.getHeroBackgroundUrl()) {
      return;
    }

    header.addEventListener("pointerdown", (event) => {
      const targetTag = event.target instanceof HTMLElement ? event.target.closest("button, input, textarea, select, a") : null;
      if (targetTag) {
        return;
      }

      event.preventDefault();
      const rect = header.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const startPosX = this.plugin.settings.heroImagePositionX;
      const startPosY = this.plugin.settings.heroImagePositionY;
      header.addClass("is-repositioning-hero");
      header.setPointerCapture?.(event.pointerId);

      const handleMove = (moveEvent) => {
        const nextX = clamp(startPosX - ((moveEvent.clientX - startX) / Math.max(rect.width, 1)) * 100, 0, 100);
        const nextY = clamp(startPosY - ((moveEvent.clientY - startY) / Math.max(rect.height, 1)) * 100, 0, 100);
        header.style.setProperty("--cozy-hero-pos-x", `${nextX}%`);
        header.style.setProperty("--cozy-hero-pos-y", `${nextY}%`);
        this.pendingHeroPosition = { x: nextX, y: nextY };
      };

      const handleUp = async () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        header.removeClass("is-repositioning-hero");
        if (this.pendingHeroPosition) {
          this.plugin.settings.heroImagePositionX = this.pendingHeroPosition.x;
          this.plugin.settings.heroImagePositionY = this.pendingHeroPosition.y;
          this.pendingHeroPosition = null;
          await this.plugin.savePluginSettings();
        }
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp, { once: true });
    });
  }

  attachNativeCanvasDropBridge(root) {
    const dragManager = this.plugin.app?.dragManager;
    if (!(root instanceof HTMLElement) || typeof dragManager?.handleDrop !== "function") {
      return;
    }
    dragManager.handleDrop(root, (event, draggable, checking) => {
      const candidates = [];
      if (draggable?.file) candidates.push(draggable.file);
      if (Array.isArray(draggable?.files)) candidates.push(...draggable.files);
      const canvasFile = candidates.find((entry) => (
        entry instanceof TFile && String(entry.extension || "").toLowerCase() === "canvas"
      ));
      if (!canvasFile) return null;

      const target = event?.target instanceof Element ? event.target : null;
      if (target?.closest?.(".cozy-nest-panel")) return null;
      const descriptor = this.getExternalBoardDropDescriptor([canvasFile]);
      const hint = this.pendingExternalDropHint
        || this.resolveAdaptiveGridDropHint(event, descriptor?.sizeHint || {})?.hint
        || this.computeGridDropHint(event, descriptor?.sizeHint || {});
      if (!checking) {
        // Evita que el drop generico del mismo fondo procese una segunda vez
        // este Canvas despues de que el gestor nativo de Obsidian lo acepte.
        event.cozyNestNativeCanvasDropHandled = true;
        event.preventDefault();
        this.clearExternalDropPreview();
        void this.plugin.addPanel(
          "canvas_board",
          "center",
          hint,
          { items: [{ kind: "file", path: canvasFile.path }] },
        ).then((created) => {
          if (created) {
            new Notice(`Ventana creada: ${canvasFile.basename || canvasFile.name || canvasFile.path}`);
          }
        });
      } else {
        this.updateExternalDropPreview(event, [canvasFile]);
      }
      return {
        hoverEl: root,
        hoverClass: "is-root-drop-target",
        dropEffect: "copy",
        action: "Crear ventana Canvas",
      };
    });
  }

  isDashboardBackgroundDropEvent(event, root) {
    const target = event?.target instanceof Element ? event.target : null;
    if (!target || !(root instanceof HTMLElement) || !root.contains(target)) {
      return false;
    }
    // El receptor general solo pertenece al fondo libre del tablero. Los paneles
    // (Canvas, notas, navegador, galeria, etc.) administran sus propios drops.
    if (target.closest(".cozy-nest-panel-slot, .cozy-nest-vault-explorer, .cozy-nest-header, .cozy-nest-edit-chip")) {
      return false;
    }
    return target === root || Boolean(target.closest(".cozy-nest-board"));
  }

  attachBoardBackgroundInteraction(root) {
    this.attachNativeCanvasDropBridge(root);
    this.boardRootDropController = this.attachDropZone(root, async (files, event) => {
      const descriptor = this.getExternalBoardDropDescriptor(files);
      if (!descriptor) {
        new Notice("Arrastra una nota, una vista de TaskNotes, una base de Notion, una imagen o una carpeta.");
        return;
      }

      if (descriptor.kind === "integration") {
        const hint = this.pendingExternalDropHint
          || this.resolveAdaptiveGridDropHint(event, descriptor.sizeHint)?.hint
          || this.computeGridDropHint(event, descriptor.sizeHint);
        const created = await this.plugin.addPanel(
          descriptor.panelType,
          "center",
          hint,
          { filePath: descriptor.filePath || "" },
        );
        if (created) {
          const label = descriptor.panelType === "tasknotes" ? "TaskNotes" : "Notion Bases";
          new Notice(`Ventana creada: ${descriptor.entry?.basename || label}`);
        }
        return;
      }

      if (descriptor.kind === "markdown") {
        const hint = this.pendingExternalDropHint
          || this.resolveAdaptiveGridDropHint(event, descriptor.sizeHint)?.hint
          || this.computeGridDropHint(event, descriptor.sizeHint);
        const created = await this.plugin.addPanelWithFile(descriptor.entry.path, "center", hint);
        if (created) {
          new Notice(`Ventana creada: ${descriptor.entry.basename || descriptor.entry.name || descriptor.entry.path}`);
        }
        return;
      }

      if (descriptor.kind === "canvas") {
        const hint = this.pendingExternalDropHint
          || this.resolveAdaptiveGridDropHint(event, descriptor.sizeHint)?.hint
          || this.computeGridDropHint(event, descriptor.sizeHint);
        const created = await this.plugin.addPanel(
          descriptor.panelType,
          "center",
          hint,
          { items: [{ kind: "file", path: descriptor.entry.path }] },
        );
        if (created) {
          new Notice(`Ventana creada: ${descriptor.entry.basename || descriptor.entry.name || descriptor.entry.path}`);
        }
        return;
      }

      if (descriptor.kind === "folder") {
        const hint = this.pendingExternalDropHint
          || this.resolveAdaptiveGridDropHint(event, descriptor.sizeHint)?.hint
          || this.computeGridDropHint(event, descriptor.sizeHint);
        const created = await this.plugin.addPanelWithFolder(descriptor.entry.path, "center", hint);
        if (created) {
          new Notice(`Galeria creada: ${descriptor.entry.name || descriptor.entry.path}`);
        }
        return;
      }

      if (descriptor.kind === "board-background") {
        await this.plugin.setBoardBackground(descriptor.entry);
        return;
      }

      if (descriptor.kind === "image") {
        const hint = this.pendingExternalDropHint
          || this.resolveAdaptiveGridDropHint(event, descriptor.sizeHint)?.hint
          || this.computeGridDropHint(event, descriptor.sizeHint);
        const created = await this.plugin.addPanelWithImage(descriptor.entry.path, "center", hint);
        if (created) {
          new Notice(`Imagen agregada: ${descriptor.entry.basename || descriptor.entry.name || descriptor.entry.path}`);
        }
      }
    }, {
      shouldHandle: (event) => (
        this.isDashboardBackgroundDropEvent(event, root)
        && !event.cozyNestNativeCanvasDropHandled
        && !this.isPanelReorderDrag(event.dataTransfer)
        && !this.isNotebookReorderDrag(event.dataTransfer)
      ),
      hoverClass: "is-root-drop-target",
      resetOnReject: true,
      resolveEntries: (dataTransfer) => {
        const integrationType = dataTransfer?.getData?.(INTEGRATION_DRAG_TYPE) || this.draggedIntegrationType;
        if (["tasknotes", "notion_bases"].includes(integrationType)) {
          return [{ kind: "integration", integrationType }];
        }
        return this.plugin.resolveDroppedEntriesWithWebImages(dataTransfer);
      },
      onDragOver: (event) => {
        const integrationType = event.dataTransfer?.getData?.(INTEGRATION_DRAG_TYPE) || this.draggedIntegrationType;
        if (this.externalDropPreviewTransfer !== event.dataTransfer) {
          this.externalDropPreviewTransfer = event.dataTransfer;
          this.externalDropPreviewEntries = ["tasknotes", "notion_bases"].includes(integrationType)
            ? [{ kind: "integration", integrationType }]
            : this.plugin.resolveDroppedEntriesPreview(event.dataTransfer);
        }
        const entries = this.externalDropPreviewEntries;
        this.updateExternalDropPreview(event, entries);
      },
      onAutoScroll: ({ clientX, clientY }) => {
        if (this.pendingExternalDropEntries.length) {
          this.updateExternalDropPreview({ clientX, clientY }, this.pendingExternalDropEntries);
        }
      },
      onReset: () => this.clearExternalDropPreview(),
      emptyNotice: "No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.",
    });

    if (!this.plugin.getBoardBackgroundUrl()) {
      return;
    }

    root.addEventListener("pointerdown", (event) => {
      if (!this.dashboardEditMode) {
        return;
      }
      const target = event.target instanceof HTMLElement ? event.target : null;
      if (!target) {
        return;
      }

      const interactiveTarget = target.closest(
        "button, input, textarea, select, a, .cozy-nest-panel, .cozy-nest-panel-slot, .cozy-nest-panel-drag-handle, .cozy-nest-panel-control, .cozy-nest-panel-resize, .cozy-nest-notebook-card, .cozy-nest-sticky-note, .cozy-nest-link-shell, .cozy-nest-day, .cozy-nest-board-splitter",
      );
      if (interactiveTarget) {
        return;
      }

      event.preventDefault();
      const rect = root.getBoundingClientRect();
      const startX = event.clientX;
      const startY = event.clientY;
      const startPosX = this.plugin.settings.boardBackgroundPositionX;
      const startPosY = this.plugin.settings.boardBackgroundPositionY;
      root.addClass("is-repositioning-board-background");
      root.setPointerCapture?.(event.pointerId);

      const handleMove = (moveEvent) => {
        const nextX = clamp(startPosX - ((moveEvent.clientX - startX) / Math.max(rect.width, 1)) * 100, 0, 100);
        const nextY = clamp(startPosY - ((moveEvent.clientY - startY) / Math.max(rect.height, 1)) * 100, 0, 100);
        root.style.setProperty("--cozy-board-background-pos-x", `${nextX}%`);
        root.style.setProperty("--cozy-board-background-pos-y", `${nextY}%`);
        this.pendingBoardBackgroundPosition = { x: nextX, y: nextY };
      };

      const handleUp = async () => {
        window.removeEventListener("pointermove", handleMove);
        window.removeEventListener("pointerup", handleUp);
        root.removeClass("is-repositioning-board-background");
        if (this.pendingBoardBackgroundPosition) {
          this.plugin.settings.boardBackgroundPositionX = this.pendingBoardBackgroundPosition.x;
          this.plugin.settings.boardBackgroundPositionY = this.pendingBoardBackgroundPosition.y;
          this.pendingBoardBackgroundPosition = null;
          await this.plugin.savePluginSettings();
        }
      };

      window.addEventListener("pointermove", handleMove);
      window.addEventListener("pointerup", handleUp, { once: true });
    });
  }

  createNotebookCard(parent, notebook, index, options = {}) {
    const card = parent.createDiv({ cls: "cozy-nest-notebook-card" });
    card.setAttr("data-folder", notebook.folder);
    card.setAttr("data-shelf-index", String(options.shelfIndex ?? 0));
    card.style.setProperty("--notebook-tilt", `${((index % 3) - 1) * 0.85}deg`);
    const notebookStyleVariant = this.plugin.getNotebookStyleVariant(notebook.folder, index);
    const notebookEmoji = this.plugin.getNotebookEmoji(notebook.folder);
    const usesColorableNotebookArt = this.plugin.usesColorableNotebookArt();
    card.setAttr("data-book-style", notebookStyleVariant);
    if (usesColorableNotebookArt) {
      card.addClass("has-notebook-art");
      card.setAttr("data-notebook-art", notebookStyleVariant);
    }
    if (this.isNotebookSelected(notebook.folder)) {
      card.addClass("is-selected");
    }
    if (this.notebookEditMode) {
      card.addClass("is-editing");
      if (this.isNotebookSelected(notebook.folder)) {
        card.createDiv({ cls: "cozy-nest-notebook-selection-badge", text: "Seleccionado" });
      }
    }
    this.attachNotebookReorder(card, notebook);
    this.attachDropZone(card, async (files) => {
      await this.plugin.moveDroppedFilesToNotebook(files, notebook);
    }, {
      dropEffect: "move",
      shouldHandle: (event) => !this.isNotebookReorderDrag(event.dataTransfer),
    });

    const cover = card.createEl("button", { cls: "cozy-nest-notebook-cover" });
    cover.setAttr("data-book-style", notebookStyleVariant);
    if (usesColorableNotebookArt) {
      cover.addClass("has-notebook-art");
      cover.setAttr("data-notebook-art", notebookStyleVariant);
    }
    if (notebookEmoji) {
      cover.addClass("has-emoji");
    }
    cover.addClass("cozy-notebook");
    cover.setAttr("data-cover-variant", "a2");
    const vIdx = (index % 4) + 1;
    cover.addClass(`v${vIdx}`);
    cover.setAttr("draggable", "false");
    Object.entries(this.plugin.getNotebookPalette(notebook.folder, index)).forEach(([name, value]) => {
      cover.style.setProperty(name, value);
    });
    const notebookPngUrl = usesColorableNotebookArt ? this.plugin.getNotebookArtUrl(notebook.folder, index) : "";
    if (notebookPngUrl) {
      cover.style.setProperty("--cozy-notebook-art-url", `url("${notebookPngUrl}")`);
    } else {
      cover.style.removeProperty("--cozy-notebook-art-url");
    }
    cover.addEventListener("click", (event) => {
      if (this.notebookEditMode) {
        event.preventDefault();
        this.toggleNotebookSelection(notebook.folder, event, options.orderedFolders || []);
        return;
      }
      this.activeNotebookFolder = notebook.folder;
      this.render();
    });
    const coverUrl = this.plugin.getNotebookCoverUrl();
    if (coverUrl) {
      cover.style.setProperty("--notebook-cover-image", `url("${coverUrl}")`);
    } else {
      cover.style.removeProperty("--notebook-cover-image");
    }
    if (this.plugin.settings.themePackId === "stardew-valley-cozy" && notebookStyleVariant === "field") {
      const spriteUrl = this.plugin.getStardewNotebookSpriteUrl(notebook.folder, index);
      if (spriteUrl) {
        cover.style.setProperty("--stardew-book-sprite", `url("${spriteUrl}")`);
      }
    } else {
      cover.style.removeProperty("--stardew-book-sprite");
    }

    const noteCount = Number(notebook.noteCount || (Array.isArray(notebook.notes) ? notebook.notes.length : 0) || 0);
    const createNotebookEmojiEl = (target, extraClass = "") => {
      if (!notebookEmoji || !(target instanceof HTMLElement)) {
        return null;
      }
      const className = extraClass ? `cozy-nest-notebook-emoji ${extraClass}` : "cozy-nest-notebook-emoji";
      return target.createSpan({ cls: className, text: notebookEmoji });
    };
    card.addClass("is-shelf-card");
    cover.addClass("is-shelf-cover");
    if (notebookPngUrl) {
      cover.createDiv({ cls: "cozy-nest-notebook-png-layer" });
    }
    cover.createDiv({ cls: "cozy-nest-notebook-art-page-stack" });
    cover.createDiv({ cls: "cozy-nest-notebook-art-panel" });
    cover.createDiv({ cls: "cozy-nest-notebook-art-lines" });
    cover.createDiv({ cls: "cozy-nest-notebook-art-rings" });
    cover.createDiv({ cls: "cozy-nest-notebook-art-tabs" });
    cover.createDiv({ cls: "cozy-nest-notebook-art-bookmark" });
    cover.createDiv({ cls: "cozy-nest-notebook-art-badge" });
    cover.createDiv({ cls: "cozy-nest-notebook-spine" });
    cover.createDiv({ cls: "cozy-nest-notebook-cover-shine" });
    createNotebookEmojiEl(cover, "is-badge");
    if (noteCount > 0) {
      cover.createEl("span", {
        cls: "cozy-nest-notebook-count",
        text: String(noteCount),
      });
    }

    const label = card.createDiv({ cls: "cozy-nest-notebook-label" });
    label.createEl("strong", {
      cls: "cozy-nest-notebook-label-title",
      text: notebook.label,
    });
    if (noteCount > 0) {
      label.createEl("span", {
        cls: "cozy-nest-notebook-label-count",
        text: `${noteCount} nota${noteCount === 1 ? "" : "s"}`,
      });
    }
  }

  renderNotebookFolderBrowser(parent, notebooks, orderedFolders) {
    const activeFolder = notebooks.some((entry) => entry.folder === this.activeNotebookFolder)
      ? this.activeNotebookFolder
      : notebooks[0]?.folder || "";
    this.activeNotebookFolder = activeFolder;
    const activeNotebook = notebooks.find((entry) => entry.folder === activeFolder) || notebooks[0] || null;

    const browser = parent.createDiv({ cls: "cozy-nest-folder-browser" });
    const folderList = browser.createDiv({ cls: "cozy-nest-folder-browser-list" });
    folderList.setAttr("aria-label", "Carpetas del dashboard");

    notebooks.forEach((notebook, index) => {
      const palette = this.plugin.getNotebookPalette(notebook.folder, index);
      const button = folderList.createEl("button", { cls: "cozy-nest-folder-browser-folder" });
      button.setAttr("data-folder", notebook.folder);
      button.style.setProperty("--folder-accent", palette["--notebook-cover"] || palette["--notebook-cover-2"] || "var(--cozy-accent)");
      button.style.setProperty("--folder-accent-2", palette["--notebook-cover-2"] || palette["--notebook-cover"] || "var(--cozy-accent-2)");
      button.toggleClass("is-active", notebook.folder === activeNotebook?.folder);
      button.toggleClass("is-selected", this.isNotebookSelected(notebook.folder));
      button.addEventListener("click", (event) => {
        if (this.notebookEditMode) {
          this.toggleNotebookSelection(notebook.folder, event, orderedFolders);
          return;
        }
        this.activeNotebookFolder = notebook.folder;
        this.render();
      });

      button.createSpan({ cls: "cozy-nest-folder-color" });
      button.createSpan({
        cls: "cozy-nest-folder-emoji",
        text: this.plugin.getNotebookEmoji(notebook.folder) || notebook.icon || notebook.label.slice(0, 1).toUpperCase(),
      });
      const copy = button.createSpan({ cls: "cozy-nest-folder-copy" });
      copy.createEl("strong", { cls: "cozy-nest-folder-name", text: notebook.label });
    });

    const content = browser.createDiv({ cls: "cozy-nest-folder-browser-content" });
    if (!activeNotebook) {
      content.createEl("p", { cls: "cozy-nest-empty-state", text: "Todavia no hay carpetas para mostrar." });
      return;
    }

    const files = this.plugin.getNotebookAllFiles(activeNotebook);
    const header = content.createDiv({ cls: "cozy-nest-folder-content-header" });
    const title = header.createDiv({ cls: "cozy-nest-folder-content-title" });
    title.createEl("strong", { text: activeNotebook.label });
    title.createSpan({
      text: this.plugin.getNotebookDisplayPath(activeNotebook.folder),
    });

    const fileList = content.createDiv({ cls: "cozy-nest-folder-content-list" });
    if (!files.length) {
      fileList.createEl("p", { cls: "cozy-nest-empty-state", text: "Esta carpeta todavia esta vacia." });
      return;
    }

    files.forEach((file) => {
      const kind = this.plugin.getNotebookItemKind(file);
      const row = fileList.createEl("button", { cls: "cozy-nest-folder-file-row" });
      row.setAttr("data-kind", kind);
      row.addEventListener("click", async () => {
        await this.plugin.openFile(file);
      });

      const iconLabel = kind === "image"
        ? "IMG"
        : kind === "canvas"
          ? "CV"
          : kind === "excalidraw"
            ? "EX"
            : file.extension
              ? file.extension.slice(0, 3).toUpperCase()
              : "MD";
      if (kind === "image") {
        row.createEl("img", {
          cls: "cozy-nest-folder-file-thumb",
          attr: {
            src: this.app.vault.getResourcePath(file),
            alt: file.basename,
            loading: "lazy",
          },
        });
      } else {
        row.createSpan({ cls: "cozy-nest-folder-file-icon", text: iconLabel });
      }
      const copy = row.createSpan({ cls: "cozy-nest-folder-file-copy" });
      copy.createEl("strong", { text: file.basename });
    });
  }

  renderActiveNotebookPanel(panel, notebook) {
    panel.addClass("is-notebook-detail-mode");
    const files = this.plugin.getNotebookAllFiles(notebook);

    const header = panel.createDiv({ cls: "cozy-nest-notebook-detail-header" });
    const backButton = header.createEl("button", {
      cls: "cozy-nest-inline-button cozy-nest-notebook-back",
      text: "Volver",
    });
    backButton.addEventListener("click", () => {
      this.activeNotebookFolder = "";
      this.render();
    });

    const copy = header.createDiv({ cls: "cozy-nest-notebook-detail-copy" });
    copy.createEl("strong", { text: notebook.label });
    copy.createEl("span", { text: this.plugin.getNotebookDisplayPath(notebook.folder) });

    const actions = header.createDiv({ cls: "cozy-nest-notebook-detail-actions" });
    this.createInlineButton(actions, "Abrir hub", async () => {
      await this.plugin.openGroupHub(notebook);
    }, true);

    const search = panel.createEl("input", {
      cls: "cozy-nest-browser-search cozy-nest-notebook-detail-search",
      attr: {
        type: "search",
        placeholder: "Buscar dentro del cuaderno...",
        "aria-label": `Buscar dentro de ${notebook.label}`,
      },
    });

    const dropZone = panel.createDiv({ cls: "cozy-nest-notebook-detail-dropzone" });
    this.attachDropZone(dropZone, async (droppedFiles) => {
      await this.plugin.moveDroppedFilesToNotebook(droppedFiles, notebook);
      this.render();
    }, {
      dropEffect: "move",
      shouldHandle: (event) => !this.isPanelReorderDrag(event.dataTransfer) && !this.isNotebookReorderDrag(event.dataTransfer),
    });

    const summary = dropZone.createEl("p", {
      cls: "cozy-nest-browser-summary",
      text: "",
    });
    const list = dropZone.createDiv({ cls: "cozy-nest-paper-list cozy-nest-notebook-detail-list" });

    const renderFiles = () => {
      const query = String(search.value || "").trim().toLowerCase();
      const visibleFiles = !query
        ? files
        : files.filter((file) => [file.basename, file.path, file.extension].join(" ").toLowerCase().includes(query));
      summary.setText(
        query
          ? `${visibleFiles.length} resultado${visibleFiles.length === 1 ? "" : "s"} para "${search.value.trim()}".`
          : `${files.length} elemento${files.length === 1 ? "" : "s"} dentro del cuaderno. Tambien puedes soltar notas aqui.`,
      );
      list.empty();

      if (!visibleFiles.length) {
        list.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: query
            ? "No encontre notas que coincidan con esa busqueda."
            : "Este cuaderno todavia esta vacio. Puedes crear la primera nota desde el Centro de controles o arrastrarla desde el lateral.",
        });
        return;
      }

      visibleFiles.forEach((file) => {
        const kind = this.plugin.getNotebookItemKind(file);
        const palette = this.plugin.getNotebookBrowserPalette(kind);
        const paper = list.createEl("button", {
          cls: "cozy-nest-paper-note cozy-nest-notebook-file-card",
          attr: {
            type: "button",
            title: file.path,
            "aria-label": `Abrir ${file.basename}`,
          },
        });
        paper.style.setProperty("--paper-tilt", "0deg");
        paper.setAttr("data-kind", kind);
        paper.style.setProperty("--paper-accent", palette.accent);
        paper.style.setProperty("--paper-top", palette.top);
        paper.style.setProperty("--paper-bottom", palette.bottom);
        paper.style.setProperty("--paper-border", palette.border);
        paper.style.setProperty("--paper-line", palette.line);
        paper.style.setProperty("--paper-corner-a", palette.cornerA);
        paper.style.setProperty("--paper-corner-b", palette.cornerB);
        paper.addEventListener("click", async () => {
          await this.plugin.openFile(file);
        });

        if (kind === "image") {
          paper.addClass("has-image-preview");
          paper.createEl("img", {
            cls: "cozy-nest-paper-image-preview",
            attr: {
              src: this.app.vault.getResourcePath(file),
              alt: file.basename,
              loading: "lazy",
            },
          });
        }

        const body = paper.createDiv({ cls: "cozy-nest-paper-body" });
        body.createEl("strong", { cls: "cozy-nest-paper-title", text: file.basename });
        body.createEl("span", {
          cls: "cozy-nest-paper-path",
          text: this.plugin.getNotebookDisplayPath(normalizeFolderPath(file.parent?.path, "")),
        });

        const footer = paper.createDiv({ cls: "cozy-nest-paper-footer" });
        footer.createEl("span", {
          cls: "cozy-nest-paper-date",
          text: this.plugin.getNotebookItemKindLabel(kind),
        });
        footer.createEl("span", {
          cls: "cozy-nest-paper-open",
          text: formatCompactDate(new Date(file.stat.mtime), this.plugin.getLocale()),
        });
      });
    };

    search.addEventListener("input", renderFiles);
    renderFiles();
  }

  renderGroups(parent, notebooks) {
    const panel = this.createPanel(parent, "Cuadernos", "Arrastra notas para moverlas adentro y arrastra cuadernos para reordenarlos.");
    panel.addClass("cozy-nest-notebooks-panel");
    if (this.notebookEditMode) {
      panel.addClass("is-notebook-edit-mode");
    }

    const activeNotebook = !this.notebookEditMode && this.activeNotebookFolder
      ? notebooks.find((entry) => entry.folder === this.activeNotebookFolder) || null
      : null;
    if (activeNotebook) {
      this.renderActiveNotebookPanel(panel, activeNotebook);
      return panel;
    }

    const toolbar = panel.createDiv({ cls: "cozy-nest-notebook-toolbar" });
    this.createInlineButton(toolbar, this.notebookEditMode ? "Listo" : "Editar", () => {
      this.notebookEditMode = !this.notebookEditMode;
      if (!this.notebookEditMode) {
        this.setSelectedNotebookFolders([]);
        this.lastNotebookSelectionFolder = "";
      }
      this.render();
    }, this.notebookEditMode);

    const currentShelfView = normalizeNotebookShelfView(this.plugin.settings.notebookShelfView, "shelf");
    this.plugin.settings.notebookShelfView = currentShelfView;
    const viewToggle = toolbar.createDiv({ cls: "cozy-nest-notebook-view-toggle" });
    const setShelfView = (mode) => {
      this.plugin.settings.notebookShelfView = normalizeNotebookShelfView(mode, "shelf");
      void this.plugin.savePluginSettings({ silent: true });
      this.render();
    };
    const shelfBtn = this.createInlineButton(viewToggle, "Estante", () => setShelfView("shelf"), currentShelfView === "shelf");
    shelfBtn?.setAttr?.("aria-label", "Vista estante");
    shelfBtn?.setAttr?.("title", "Vista estante");
    const listBtn = this.createInlineButton(viewToggle, "Lista", () => setShelfView("list"), currentShelfView === "list");
    listBtn?.setAttr?.("aria-label", "Vista lista");
    listBtn?.setAttr?.("title", "Vista lista");

    if (!notebooks.length) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Todavia no veo grupos. Crea una carpeta o usa Nuevo grupo desde el Centro de controles.",
      });
      return panel;
    }

    const shelves = this.plugin.getNotebookShelves(notebooks);
    const orderedFolders = shelves.flatMap((shelf) => shelf.notebooks.map((entry) => entry.folder));
    this.setSelectedNotebookFolders(this.getSelectedNotebookFolders().filter((folder) => orderedFolders.includes(folder)));

    if (this.notebookEditMode) {
      const selectedFolders = this.getSelectedNotebookFolders();
      const editToolbar = panel.createDiv({ cls: "cozy-nest-notebook-edit-toolbar" });
      editToolbar.createEl("span", {
        cls: "cozy-nest-notebook-edit-copy",
        text: selectedFolders.length
          ? `${selectedFolders.length} libro${selectedFolders.length === 1 ? "" : "s"} seleccionado${selectedFolders.length === 1 ? "" : "s"}`
          : "Haz click en uno o varios libros. Con Shift puedes seleccionar varios seguidos.",
      });
      const selectedStyle = selectedFolders[0] ? normalizeNotebookStyleEntry(this.plugin.getNotebookStyle(selectedFolders[0])) : normalizeNotebookStyleEntry(null);
      const selectedPalette = selectedFolders[0] ? this.plugin.getNotebookPalette(selectedFolders[0], 0) : null;
      const selectedNotebook = selectedFolders[0]
        ? notebooks.find((entry) => entry.folder === selectedFolders[0]) || null
        : null;
      const getSharedNotebookStyleValue = (key) => {
        if (!selectedFolders.length) {
          return "";
        }
        const values = selectedFolders.map((folderPath) => normalizeNotebookStyleEntry(this.plugin.getNotebookStyle(folderPath))[key] || "");
        return values.every((value) => value === values[0]) ? values[0] : "";
      };
      const isStardewCozyBooks = this.plugin.settings.themePackId === "stardew-valley-cozy";
      const themeNotebookStyles = NOTEBOOK_ART_THEME_STYLES[this.plugin.settings.themePackId] || [];
      const hasLockedThemeNotebookIdentity = themeNotebookStyles.length === 1;
      const sharedVariantValue = getSharedNotebookStyleValue("variant");
      const effectiveVariantValue = hasLockedThemeNotebookIdentity
        ? themeNotebookStyles[0]
        : sharedVariantValue || getThemeNotebookStyleVariant(this.plugin.settings.themePackId);
      const applyNotebookStyleUpdates = async (updates) => {
        const targets = this.getSelectedNotebookFolders();
        if (!targets.length) {
          new Notice("Selecciona al menos un libro.");
          return;
        }
        await this.plugin.updateNotebookStyles(targets, updates);
      };
      let colorInput = null;
      if (!hasLockedThemeNotebookIdentity) {
        const variantSelect = editToolbar.createEl("select", {
          cls: "cozy-nest-link-select cozy-nest-notebook-variant-select",
        });
        variantSelect.setAttr("aria-label", "Elegir estilo de tapa");
        const followThemeOption = variantSelect.createEl("option", { text: "Seguir tema" });
        followThemeOption.value = "";
        NOTEBOOK_STYLE_VARIANTS.forEach((variant) => {
          const option = variantSelect.createEl("option", {
            text: variant.label,
          });
          option.value = variant.id;
        });
        variantSelect.value = sharedVariantValue;
        variantSelect.addEventListener("change", () => {
          const nextVariant = variantSelect?.value || "";
          const nextUpdates = { variant: nextVariant };
          if (isStardewCozyBooks && nextVariant && nextVariant !== "field") {
            nextUpdates.book = "";
          }
          void applyNotebookStyleUpdates(nextUpdates);
        });
      }
      if (isStardewCozyBooks && (!effectiveVariantValue || effectiveVariantValue === "field")) {
        const bookPicker = editToolbar.createDiv({ cls: "cozy-nest-stardew-book-picker" });
        bookPicker.createSpan({ cls: "cozy-nest-stardew-book-picker-label", text: "Tapa" });
        const sharedBook = getSharedNotebookStyleValue("book");
        const autoBookButton = bookPicker.createEl("button", {
          cls: `cozy-nest-stardew-book-choice is-auto${sharedBook ? "" : " is-selected"}`,
          text: "Auto",
          attr: {
            type: "button",
            title: "Usar el orden automatico de tapas",
            "aria-label": "Usar tapa automatica",
          },
        });
        autoBookButton.addEventListener("click", () => {
          void applyNotebookStyleUpdates({ book: "" });
        });
        STARDEW_NOTEBOOK_BOOK_OPTIONS.forEach((bookOption, optionIndex) => {
          const button = bookPicker.createEl("button", {
            cls: `cozy-nest-stardew-book-choice${sharedBook === bookOption.id ? " is-selected" : ""}`,
            attr: {
              type: "button",
              title: bookOption.label,
              "aria-label": `Elegir ${bookOption.label}`,
            },
          });
          button.createEl("img", {
            attr: {
              src: this.plugin.getStardewNotebookSpriteUrl("", optionIndex),
              alt: bookOption.label,
            },
          });
          button.addEventListener("click", () => {
            void applyNotebookStyleUpdates({ book: bookOption.id });
          });
        });
      } else if (!isStardewCozyBooks) {
        colorInput = editToolbar.createEl("input", {
          cls: "cozy-nest-link-input cozy-nest-notebook-color-input",
          attr: {
            type: "color",
            value: normalizeColorHex(selectedStyle?.color || selectedPalette?.["--notebook-cover"], "#c79f68"),
            "aria-label": "Elegir color de libro",
          },
        });
        let colorSaveTimer = 0;
        const queueColorUpdate = () => {
          if (colorSaveTimer) {
            window.clearTimeout(colorSaveTimer);
          }
          colorSaveTimer = window.setTimeout(() => {
            void applyNotebookStyleUpdates({ color: colorInput?.value || "" });
          }, 120);
        };
        colorInput.addEventListener("input", queueColorUpdate);
        colorInput.addEventListener("change", () => {
          if (colorSaveTimer) {
            window.clearTimeout(colorSaveTimer);
            colorSaveTimer = 0;
          }
          void applyNotebookStyleUpdates({ color: colorInput?.value || "" });
        });
      }
      const emojiInput = editToolbar.createEl("input", {
        cls: "cozy-nest-link-input cozy-nest-notebook-emoji-input",
        attr: {
          type: "text",
          maxlength: "8",
          placeholder: selectedNotebook?.icon || "🌿",
          "aria-label": "Emoji para la tapa del libro",
        },
      });
      const emojiSelect = editToolbar.createEl("select", {
        cls: "cozy-nest-link-select cozy-nest-notebook-emoji-select",
      });
      emojiSelect.setAttr("aria-label", "Selector de emoji para la tapa");
      NOTEBOOK_EMOJI_PRESETS.forEach((preset) => {
        const option = emojiSelect.createEl("option", {
          text: preset.emoji ? `${preset.emoji} ${preset.label}` : preset.label,
        });
        option.value = preset.emoji;
      });
      const customEmojiOption = emojiSelect.createEl("option", { text: "Emoji personalizado..." });
      customEmojiOption.value = "__custom__";
      const syncEmojiControls = (value) => {
        const normalizedEmoji = normalizeNotebookEmoji(value);
        emojiInput.value = normalizedEmoji;
        const matchingPreset = NOTEBOOK_EMOJI_PRESETS.find((preset) => preset.emoji === normalizedEmoji);
        emojiSelect.value = matchingPreset
          ? matchingPreset.emoji
          : normalizedEmoji
            ? "__custom__"
            : "";
      };
      syncEmojiControls(getSharedNotebookStyleValue("emoji"));
      emojiInput.addEventListener("input", () => {
        const normalizedEmoji = normalizeNotebookEmoji(emojiInput.value);
        if (emojiInput.value !== normalizedEmoji) {
          emojiInput.value = normalizedEmoji;
        }
        syncEmojiControls(normalizedEmoji);
        if (this.getSelectedNotebookFolders().length) {
          void this.plugin.updateNotebookStyles(this.getSelectedNotebookFolders(), { emoji: normalizedEmoji });
        }
      });
      emojiSelect.addEventListener("change", async () => {
        if (emojiSelect.value === "__custom__") {
          emojiInput.focus();
          emojiInput.select();
          return;
        }
        const targets = this.getSelectedNotebookFolders();
        syncEmojiControls(emojiSelect.value);
        if (!targets.length) {
          return;
        }
        await this.plugin.updateNotebookStyles(targets, { emoji: emojiSelect.value });
      });
      this.createInlineButton(editToolbar, "Reset libro", async () => {
        await applyNotebookStyleUpdates({
          color: "",
          variant: "",
          emoji: "",
          book: "",
        });
      });
    }

    if (currentShelfView === "list") {
      panel.addClass("is-folder-browser-mode");
      this.renderNotebookFolderBrowser(panel, notebooks, orderedFolders);
      return panel;
    }

    const shelfList = panel.createDiv({ cls: "cozy-nest-notebook-shelves" });
    shelves.forEach((shelfData, shelfIndex) => {
      const shelfBlock = shelfList.createDiv({ cls: "cozy-nest-notebook-shelf-block" });
      shelfBlock.setAttr("data-shelf-index", String(shelfIndex));

      if (this.notebookEditMode) {
        const shelfHeader = shelfBlock.createDiv({ cls: "cozy-nest-notebook-shelf-header" });
        const deleteShelfButton = shelfHeader.createEl("button", {
          cls: "cozy-nest-link-mini-button",
          text: "×",
          attr: { "aria-label": `Borrar estante ${shelfIndex + 1}` },
        });
        deleteShelfButton.addEventListener("click", async () => {
          await this.plugin.removeNotebookShelf(shelfIndex);
        });
      }

      const shelf = shelfBlock.createDiv({ cls: "cozy-nest-notebook-shelf" });
      shelf.addClass("is-shelf-view");
      this.attachNotebookShelfReorder(shelf, shelfIndex);
      this.attachNotebookWheelScroll(shelf);
      shelfData.notebooks.forEach((notebook, index) => {
        this.createNotebookCard(shelf, notebook, index, {
          shelfIndex,
          orderedFolders,
        });
      });
      shelfBlock.createDiv({ cls: "cozy-nest-notebook-shelf-plank" });
    });

    const newShelfZone = panel.createDiv({
      cls: "cozy-nest-notebook-new-shelf-drop",
      text: "Arrastra un libro aqui para crear otro estante.",
    });
    this.attachNotebookNewShelfDrop(newShelfZone, shelves.length - 1);
    this.fitNotebookShelves(panel);
    return panel;
  }

  renderCalendar(parent, today) {
    const panel = this.createPanel(parent, "Calendario", "Click en cualquier día para abrir o crear el journal correspondiente.");
    panel.addClass("cozy-nest-calendar-panel");
    const toolbar = panel.createDiv({ cls: "cozy-nest-calendar-toolbar" });
    this.createInlineButton(toolbar, "◀", () => {
      this.currentMonth = shiftMonth(this.currentMonth, -1);
      const calendarPanel = this.plugin.settings.panelLayout.find((item) => item.type === "calendar");
      if (calendarPanel) this.refreshPanelInstance(calendarPanel.id);
    });
    toolbar.createEl("div", { cls: "cozy-nest-calendar-title", text: formatMonthLabel(this.currentMonth, this.plugin.getLocale()) });
    this.createInlineButton(toolbar, "▶", () => {
      this.currentMonth = shiftMonth(this.currentMonth, 1);
      const calendarPanel = this.plugin.settings.panelLayout.find((item) => item.type === "calendar");
      if (calendarPanel) this.refreshPanelInstance(calendarPanel.id);
    });

    const weekHeader = panel.createDiv({ cls: "cozy-nest-calendar-head" });
    getWeekHeaders(this.plugin.settings.calendarStartsMonday, this.plugin.getLocale()).forEach((label) => {
      weekHeader.createEl("span", { cls: "cozy-nest-weekday", text: label });
    });

    const grid = panel.createDiv({ cls: "cozy-nest-calendar-grid" });
    getCalendarDays(this.currentMonth, this.plugin.settings.calendarStartsMonday).forEach((date) => {
      const inMonth = date.getMonth() === this.currentMonth.getMonth();
      const journalExists = Boolean(this.plugin.app.vault.getAbstractFileByPath(this.plugin.getJournalPathForDate(date)));
      const cell = grid.createEl("button", { cls: "cozy-nest-day" });
      if (!inMonth) cell.addClass("is-outside");
      if (sameDay(date, today)) cell.addClass("is-today");
      if (journalExists) cell.addClass("has-journal");
      cell.addEventListener("click", async () => {
        await this.plugin.openOrCreateJournal(date);
      });
      cell.createEl("span", { cls: "cozy-nest-day-number", text: String(date.getDate()) });
      const status = sameDay(date, today) ? "Hoy" : journalExists ? "J" : "";
      const label = cell.createEl("span", {
        cls: `cozy-nest-day-label${status ? "" : " is-empty"}`,
        text: status,
      });
      if (journalExists) {
        label.addClass("has-marker");
      }
    });
    return panel;
  }

  renderRecentNotes(parent, notebooks) {
    const files = this.plugin.getRecentFiles(6, notebooks);
    const panel = this.createPanel(parent, "Notas recientes", "Atajos a lo último que tocaste en tus cuadernos y journal.");

    if (!files.length) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Todavía no encontré notas en las carpetas configuradas. Los botones de arriba ya están listos para arrancar.",
      });
      return panel;
    }

    const list = panel.createDiv({ cls: "cozy-nest-sticky-grid" });
    files.forEach((file, index) => {
      const item = list.createEl("button", { cls: "cozy-nest-sticky-note" });
      this.applyStardewStickyNoteAsset(item);
      item.addClass(`is-tone-${(index % 5) + 1}`);
      item.style.setProperty("--sticky-tilt", `${((index % 4) - 1.5) * 1.6}deg`);
      item.addEventListener("click", async () => {
        await this.plugin.openFile(file);
      });

      item.createDiv({ cls: "cozy-nest-sticky-tape" });

      item.setAttr("title", file.path);
      const title = item.createDiv({ cls: "cozy-nest-sticky-body" });
      title.createEl("strong", { cls: "cozy-nest-sticky-title", text: file.basename });
      item.createEl("span", {
        cls: "cozy-nest-sticky-date",
        text: formatCompactDate(new Date(file.stat.mtime), this.plugin.getLocale()),
      });
    });
    return panel;
  }

  renderRecentNotesPanel(parent, panelItem, notebooks) {
    const viewMode = normalizeRecentPanelMode(panelItem.viewMode, "recent");
    const files = viewMode === "favorites"
      ? this.plugin.getPinnedNoteFiles().slice(0, 10)
      : this.plugin.getRecentFiles(10, notebooks);
    const panel = this.createPanel(parent, "Notas");
    panel.addClass("cozy-nest-recent-notes-panel");

    const heading = panel.querySelector(".cozy-nest-panel-heading");
    const modeToggle = (heading || panel).createDiv({
      cls: "cozy-nest-recent-mode-toggle",
      attr: { role: "tablist", "aria-label": "Vista de notas" },
    });
    RECENT_PANEL_MODES.forEach((mode) => {
      const button = modeToggle.createEl("button", {
        cls: `cozy-nest-recent-mode-button${viewMode === mode.id ? " is-active" : ""}`,
        text: mode.label,
        attr: {
          type: "button",
          role: "tab",
          "aria-selected": viewMode === mode.id ? "true" : "false",
        },
      });
      button.addEventListener("click", () => {
        if (viewMode !== mode.id) {
          void this.plugin.updatePanel(panelItem.id, { viewMode: mode.id }, { usePushDown: false });
        }
      });
    });

    if (!files.length) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: viewMode === "favorites"
          ? "Todavia no hay notas favoritas. Agregalas desde el menu del panel o desde Notas fijas."
          : "Todavia no encontre notas en las carpetas configuradas.",
      });
      return panel;
    }

    const list = panel.createDiv({ cls: "cozy-nest-sticky-grid" });
    files.forEach((file, index) => {
      const item = list.createEl("button", { cls: "cozy-nest-sticky-note" });
      item.toggleClass("is-favorite", viewMode === "favorites");
      this.applyStardewStickyNoteAsset(item);
      item.addClass(`is-tone-${(index % 5) + 1}`);
      item.style.setProperty("--sticky-tilt", `${((index % 4) - 1.5) * 1.6}deg`);
      item.addEventListener("click", async () => {
        await this.plugin.openFile(file);
      });

      item.createDiv({ cls: "cozy-nest-sticky-tape" });

      item.setAttr("title", file.path);
      const title = item.createDiv({ cls: "cozy-nest-sticky-body" });
      title.createEl("strong", { cls: "cozy-nest-sticky-title", text: file.basename });
      item.createEl("span", {
        cls: "cozy-nest-sticky-date",
        text: formatCompactDate(new Date(file.stat.mtime), this.plugin.getLocale()),
      });
    });
    return panel;
  }

  applyStardewStickyNoteAsset(item) {
    if (!(item instanceof HTMLElement) || this.plugin.settings.themePackId !== "stardew-valley-cozy") {
      return;
    }
    const assetUrl = this.plugin.getStardewStickyNoteUrl();
    if (!assetUrl) {
      return;
    }
    item.addClass("has-stardew-sticky-asset");
    item.style.setProperty("--cozy-stardew-sticky-url", `url("${assetUrl}")`);
  }

  renderCustomLinks(parent) {
    const panel = this.createPanel(parent, "Atajos", "Botones personalizados para links, comandos o notas clave.");
    panel.addClass("cozy-nest-links-panel");

    if (!this.plugin.settings.customLinks.length) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Agrega un atajo desde el menu ⋮ del panel.",
      });
      return panel;
    }

    const list = panel.createDiv({ cls: "cozy-nest-link-list" });
    this.plugin.settings.customLinks.forEach((link) => {
      const item = list.createDiv({ cls: "cozy-nest-link-item" });
      const shell = item.createDiv({ cls: "cozy-nest-link-shell" });
      shell.setAttr("data-variant", normalizeCustomLinkVariant(link.variant));
      shell.style.setProperty("--cozy-link-text-color", normalizeCustomLinkTextColor(link.textColor, "#3d291b"));
      const button = shell.createEl("button", { cls: "cozy-nest-link-button" });
      button.setAttr("aria-label", `Abrir ${link.label}`);
      button.setAttr("title", link.target);
      button.addEventListener("click", async () => {
        await this.plugin.executeCustomLink(link);
      });
      button.createEl("strong", {
        cls: "cozy-nest-link-title",
        text: link.label,
      });

      const footer = item.createDiv({ cls: "cozy-nest-link-footer" });
      const controls = footer.createDiv({ cls: "cozy-nest-link-controls" });
      this.createItemMenu(controls, [
        { title: "Editar", icon: "pencil", onClick: () => this.plugin.openCustomLinkModal(link) },
        { title: "Borrar", icon: "trash-2", onClick: async () => await this.plugin.removeCustomLink(link.id) },
      ]);
    });
    return panel;
  }

  renderPinnedNotes(parent) {
    const panel = this.createPanel(parent, "Notas fijas", "Arrastra una nota aqui o usa el menu ⋮ para fijar una.");
    panel.addClass("cozy-nest-pinned-panel");
    this.attachDropZone(panel, async (files) => {
      await this.plugin.addPinnedFiles(files);
    });

    const files = this.plugin.getPinnedNoteFiles();
    if (!files.length) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Arrastra una nota aqui o agregala desde el menu ⋮ del panel.",
      });
      return panel;
    }

    const list = panel.createDiv({ cls: "cozy-nest-pinned-list" });
    files.forEach((file) => {
      const card = list.createDiv({ cls: "cozy-nest-pinned-note" });
      const top = card.createDiv({ cls: "cozy-nest-pinned-top" });
      const meta = top.createDiv({ cls: "cozy-nest-pinned-meta" });
      meta.createEl("strong", { text: file.basename });
      meta.createEl("span", {
        cls: "cozy-nest-pinned-path",
        text: file.path,
      });

      const actions = top.createDiv({ cls: "cozy-nest-link-controls" });
      this.createItemMenu(actions, [
        { title: "Abrir", icon: "file-text", onClick: async () => await this.plugin.openFile(file) },
        { title: "Quitar", icon: "trash-2", onClick: async () => await this.plugin.removePinnedNote(file.path) },
      ]);

      const embed = card.createDiv({ cls: "cozy-nest-pinned-embed markdown-rendered" });
      embed.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Cargando nota...",
      });
      void this.plugin.renderPinnedNoteEmbed(file, embed, this);
    });
    return panel;
  }

  renderQuickNoteDraftPanel(parent, panelItem) {
    const panel = this.createPanel(parent, sanitizeTitle(panelItem.title, "Nota rapida"));
    panel.addClass("cozy-nest-quick-draft-panel");

    const status = panel.createDiv({ cls: "cozy-nest-quick-draft-status" });
    const setStatus = (message) => status.setText(message);
    setStatus(panelItem.quickDraftUpdatedAt ? "Borrador guardado automaticamente." : "Escribi una idea y queda guardada como borrador.");

    const titleInput = panel.createEl("input", {
      cls: "cozy-nest-quick-draft-title",
      attr: {
        type: "text",
        placeholder: "Titulo opcional",
        "aria-label": "Titulo de la nota rapida",
      },
    });
    titleInput.value = normalizeQuickDraftTitle(panelItem.quickDraftTitle);

    const textarea = panel.createEl("textarea", {
      cls: "cozy-nest-quick-draft-textarea",
      attr: {
        placeholder: "Escribi aca sin pensar demasiado. Se guarda como borrador hasta que lo conviertas en nota.",
        spellcheck: "true",
        "aria-label": "Borrador de nota rapida",
      },
    });
    textarea.value = normalizeQuickDraftText(panelItem.quickDraftText);

    let statusTimer = null;
    const syncDraft = () => {
      this.plugin.queuePanelQuickDraftSave(panelItem.id, {
        quickDraftTitle: titleInput.value,
        quickDraftText: textarea.value,
      });
      const hasContent = Boolean(titleInput.value.trim() || textarea.value.trim());
      setStatus(hasContent ? "Guardando borrador..." : "Borrador vacio.");
      if (statusTimer) {
        window.clearTimeout(statusTimer);
      }
      statusTimer = window.setTimeout(() => {
        statusTimer = null;
        if (document.body.contains(status)) {
          setStatus(hasContent ? "Borrador guardado automaticamente." : "Borrador vacio.");
        }
      }, 650);
    };

    const flushDraft = async () => {
      if (statusTimer) {
        window.clearTimeout(statusTimer);
        statusTimer = null;
      }
      await this.plugin.flushQuickDraftSave(panelItem.id);
      const hasContent = Boolean(titleInput.value.trim() || textarea.value.trim());
      setStatus(hasContent ? "Borrador guardado automaticamente." : "Borrador vacio.");
    };

    [titleInput, textarea].forEach((control) => {
      control.addEventListener("keydown", (event) => event.stopPropagation());
      control.addEventListener("input", syncDraft);
      control.addEventListener("blur", () => { void flushDraft(); });
    });

    const actions = panel.createDiv({ cls: "cozy-nest-quick-draft-actions" });
    const saveButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button mod-cta",
      text: "Guardar nota",
    });
    saveButton.addEventListener("click", async () => {
      await flushDraft();
      await this.plugin.saveQuickDraftPanelAsNote(panelItem.id, { clearDraft: true });
    });

    const copyButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Guardar copia",
    });
    copyButton.addEventListener("click", async () => {
      await flushDraft();
      await this.plugin.saveQuickDraftPanelAsNote(panelItem.id, { clearDraft: false });
    });

    const clearButton = actions.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Limpiar",
    });
    clearButton.addEventListener("click", async () => {
      await this.plugin.clearQuickDraftPanel(panelItem.id);
    });

    return panel;
  }

  renderBrowserPanel(parent, panelItem) {
    const panel = this.createPanel(
      parent,
      sanitizeTitle(panelItem.title, "Navegador"),
      "Navega por internet desde una ventana del dashboard.",
    );
    panel.addClass("cozy-nest-web-browser-panel");

    const toolbar = panel.createDiv({ cls: "cozy-nest-web-browser-toolbar" });
    const reloadButton = this.createInlineButton(toolbar, "Recargar", () => {});
    reloadButton.addClass("cozy-nest-web-browser-reload");

    const addressForm = toolbar.createEl("form", { cls: "cozy-nest-web-browser-address" });
    const addressInput = addressForm.createEl("input", {
      cls: "cozy-nest-web-browser-input",
      attr: {
        type: "text",
        inputmode: "url",
        autocomplete: "url",
        spellcheck: "false",
        placeholder: "Escribe una direccion, por ejemplo obsidian.md",
        "aria-label": "Direccion web",
      },
    });
    const goButton = this.createInlineButton(addressForm, "Ir", () => {} , true);
    goButton.setAttr("type", "submit");

    const imagesButton = this.createInlineButton(toolbar, "Imágenes", () => {});
    imagesButton.addClass("cozy-nest-web-browser-images");
    imagesButton.setAttr("title", this.plugin.t("Ver imágenes de la página"));

    const sessionButton = this.createInlineButton(toolbar, "Abrir grande", async () => {
      const url = normalizeBrowserUrl(addressInput.value);
      if (!url) {
        new Notice(this.plugin.t("La direccion no es valida. Usa una pagina http o https."));
        return;
      }
      await this.openNativeWebViewerTab(url);
    });
    sessionButton.addClass("cozy-nest-web-browser-session");
    sessionButton.setAttr("title", this.plugin.t("Abrir el navegador en una pestaña grande"));

    const externalButton = this.createInlineButton(toolbar, "Externo", () => {
      const url = normalizeBrowserUrl(addressInput.value);
      if (!url) {
        new Notice(this.plugin.t("La direccion no es valida. Usa una pagina http o https."));
        return;
      }
      window.open(url, "_external", "noopener,noreferrer");
    });
    externalButton.addClass("cozy-nest-web-browser-open");
    externalButton.setAttr("title", this.plugin.t("Abrir en el navegador externo"));

    panel.createEl("p", {
      cls: "cozy-nest-web-browser-hint",
      text: this.plugin.t("La sesion se guarda en Obsidian. Si Google bloquea el acceso, usa el correo y la contraseña propios del sitio."),
    });
    panel.createEl("p", {
      cls: "cozy-nest-web-browser-hint is-drag-hint",
      text: this.plugin.t("Puedes arrastrar imagenes desde el navegador al dashboard, a una ventana libre, a una nota o al Canvas mural."),
    });
    const imageTray = panel.createDiv({ cls: "cozy-nest-web-browser-image-tray is-hidden" });
    const host = panel.createDiv({ cls: "cozy-nest-web-browser-host" });
    let mountedLeaf = null;
    let mountRequest = 0;

    const releaseMountedLeaf = () => {
      if (mountedLeaf) {
        this.releaseBrowserSession(panelItem.id);
        mountedLeaf = null;
      }
    };

    const hideImageTray = () => {
      imageTray.empty();
      imageTray.addClass("is-hidden");
    };

    const showPageImages = async () => {
      if (!mountedLeaf) {
        return;
      }
      imagesButton.disabled = true;
      try {
        const images = await this.collectVisibleWebViewerImages(mountedLeaf);
        imageTray.empty();
        imageTray.removeClass("is-hidden");
        const heading = imageTray.createDiv({ cls: "cozy-nest-web-browser-image-tray-heading" });
        heading.createEl("strong", { text: this.plugin.t("Imágenes de esta página") });
        heading.createEl("span", { text: this.plugin.t("Arrastra una miniatura a otra ventana, o haz click para agregarla al dashboard.") });
        if (!images.length) {
          imageTray.createEl("p", {
            cls: "cozy-nest-empty-state",
            text: this.plugin.t("No encontré imágenes grandes visibles en esta página."),
          });
          return;
        }
        const strip = imageTray.createDiv({ cls: "cozy-nest-web-browser-image-strip" });
        images.forEach((item) => {
          const card = strip.createDiv({ cls: "cozy-nest-web-browser-image-card" });
          card.setAttr("draggable", "true");
          card.setAttr("title", item.alt || this.plugin.t("Arrastra una miniatura a otra ventana, o haz click para agregarla al dashboard."));
          const image = card.createEl("img", {
            attr: { src: item.src, alt: item.alt || "", draggable: "false", loading: "lazy" },
          });
          card.addEventListener("dragstart", (event) => {
            if (!event.dataTransfer) return;
            event.dataTransfer.effectAllowed = "copy";
            event.dataTransfer.setData("text/uri-list", item.src);
            event.dataTransfer.setData("text/plain", item.src);
            event.dataTransfer.setData("text/html", `<img src="${String(item.src).replace(/"/gu, "&quot;")}">`);
            try { event.dataTransfer.setDragImage(image, Math.round(image.clientWidth / 2), Math.round(image.clientHeight / 2)); } catch (_) {}
            card.addClass("is-dragging");
          });
          card.addEventListener("dragend", () => card.removeClass("is-dragging"));
          card.addEventListener("click", async () => {
            if (card.hasClass("is-importing")) return;
            card.addClass("is-importing");
            try {
              const imported = await this.plugin.importWebImageUrl(item.src);
              if (!this.plugin.isSupportedImageFile(imported)) {
                new Notice(this.plugin.t("No pude descargar esa imagen."));
                return;
              }
              const created = await this.plugin.addPanelWithImage(imported.path, "center");
              if (created) {
                new Notice(this.plugin.t("Imagen agregada al dashboard."));
              }
            } finally {
              card.removeClass("is-importing");
            }
          });
        });
      } catch (error) {
        console.warn("[cozy-nest] No se pudieron leer las imagenes visibles del navegador.", error);
        new Notice(this.plugin.t("No pude leer las imágenes de esta página."));
      } finally {
        imagesButton.disabled = false;
      }
    };
    imagesButton.addEventListener("click", () => { void showPageImages(); });

    const showStart = () => {
      mountRequest += 1;
      releaseMountedLeaf();
      host.empty();
      host.createDiv({
        cls: "cozy-nest-web-browser-start",
        text: this.plugin.t("Escribe una direccion arriba para comenzar."),
      });
      reloadButton.disabled = true;
      imagesButton.disabled = true;
      sessionButton.disabled = true;
      externalButton.disabled = true;
    };

    const mountPage = async (url, options = {}) => {
      const normalizedUrl = normalizeBrowserUrl(url);
      if (!normalizedUrl) {
        showStart();
        return;
      }
      const requestId = ++mountRequest;
      addressInput.value = normalizedUrl;
      hideImageTray();
      if (options?.reuseSession === false) {
        releaseMountedLeaf();
      }
      host.empty();
      host.setAttr("aria-busy", "true");
      host.createDiv({
        cls: "cozy-nest-web-browser-start is-loading",
        text: this.plugin.t("Cargando navegador..."),
      });
      const leaf = await this.mountNativeWebViewer(host, normalizedUrl, {
        panelId: panelItem.id,
        reuseSession: options?.reuseSession !== false,
      });
      if (requestId !== mountRequest) {
        this.releaseEmbeddedLeaf(leaf);
        return;
      }
      host.setAttr("aria-busy", "false");
      if (leaf) {
        mountedLeaf = leaf;
        const session = this.bindBrowserSession(panelItem.id, leaf, (nextUrl) => {
          if (document.activeElement !== addressInput) {
            addressInput.value = nextUrl;
          }
        });
        const currentUrl = session?.currentUrl || this.getWebViewerCurrentUrl(leaf, normalizedUrl);
        if (currentUrl) addressInput.value = currentUrl;
        host.querySelector(".cozy-nest-web-browser-start.is-loading")?.remove();
      } else {
        host.empty();
        host.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: this.plugin.t("No pude abrir el visor web de Obsidian. Activa Web viewer en Ajustes > Plugins principales."),
        });
      }
      reloadButton.disabled = false;
      imagesButton.disabled = !leaf;
      sessionButton.disabled = false;
      externalButton.disabled = false;
    };

    reloadButton.addEventListener("click", () => {
      const webview = this.getNativeWebViewElement(mountedLeaf);
      if (webview && typeof webview.reload === "function") {
        try { webview.reload(); } catch (_) {}
        return;
      }
      const url = normalizeBrowserUrl(addressInput.value);
      if (url) {
        void mountPage(url, { reuseSession: false });
      }
    });

    addressForm.addEventListener("submit", async (event) => {
      event.preventDefault();
      const url = normalizeBrowserUrl(addressInput.value);
      if (!url) {
        new Notice(this.plugin.t("La direccion no es valida. Usa una pagina http o https."));
        addressInput.focus();
        return;
      }
      const currentUrl = this.getWebViewerCurrentUrl(mountedLeaf, "");
      await mountPage(url, { reuseSession: currentUrl === url });
      await this.plugin.savePanelWebUrl(panelItem.id, url);
    });

    const initialUrl = normalizeBrowserUrl(panelItem.webUrl);
    addressInput.value = initialUrl;
    if (initialUrl) {
      void mountPage(initialUrl, { reuseSession: true });
    } else {
      showStart();
    }
    return panel;
  }

  renderCollectionPanel(parent, panelItem) {
    const title = sanitizeTitle(panelItem.title, "Ventana libre");
    const panel = this.createPanel(
      parent,
      title,
      "Arrastra notas, canvas, imagenes o carpetas del vault para construir esta ventana como quieras.",
    );
    panel.addClass("cozy-nest-collection-panel");
    this.attachDropZone(panel, async (entries) => {
      await this.plugin.addItemsToPanel(panelItem.id, entries);
    }, {
      shouldHandle: (event) => !this.isPanelReorderDrag(event.dataTransfer) && !this.isNotebookReorderDrag(event.dataTransfer),
      resolveEntries: (dataTransfer) => this.plugin.resolveDroppedEntriesWithWebImages(dataTransfer),
      emptyNotice: "No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.",
    });

    const resolvedItems = (panelItem.items || [])
      .map((item) => {
        const entry = this.plugin.app.vault.getAbstractFileByPath(item.path);
        return entry ? { ...item, entry } : null;
      })
      .filter(Boolean);

    if (!resolvedItems.length) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Esta ventana esta vacia. Arrastra notas, imagenes, canvas o carpetas del vault para agregarlas aca.",
      });
      return panel;
    }

    const shouldAutoFit = this.consumeCollectionAutoFitRequest(panelItem.id);
    const list = panel.createDiv({ cls: "cozy-nest-panel-entry-list" });
    resolvedItems.forEach((item) => {
      if (item.entry instanceof TFolder) {
        this.renderCollectionFolderCard(list, panelItem, item, item.entry);
        return;
      }
      if (item.entry instanceof TFile) {
        this.renderCollectionFileCard(list, panelItem, item, item.entry, shouldAutoFit);
      }
    });
    if (shouldAutoFit) {
      this.scheduleCollectionAutoFit(panelItem, panel);
    }
    return panel;
  }

  renderCollectionFolderCard(parent, panelItem, item, folder) {
    const notebook = this.plugin.getNotebookGroups().find((entry) => entry.folder === folder.path)
      || this.plugin.createNotebookRecord(folder.path, 0);
    const files = this.plugin.getNotebookFiles(notebook);
    const card = parent.createDiv({ cls: "cozy-nest-panel-entry cozy-nest-panel-entry-folder" });
    const top = card.createDiv({ cls: "cozy-nest-panel-entry-top" });
    const meta = top.createDiv({ cls: "cozy-nest-panel-entry-meta" });
    meta.createEl("strong", { text: notebook.label });
    meta.createEl("span", {
      cls: "cozy-nest-panel-entry-path",
      text: folder.path,
    });

    const badges = meta.createDiv({ cls: "cozy-nest-panel-entry-badges" });
    badges.createEl("span", {
      cls: "cozy-nest-panel-entry-badge",
      text: `${files.length} archivo${files.length === 1 ? "" : "s"}`,
    });
    badges.createEl("span", {
      cls: "cozy-nest-panel-entry-badge",
      text: "Carpeta",
    });

    const actions = top.createDiv({ cls: "cozy-nest-link-controls" });
    this.createItemMenu(actions, [
      { title: "Abrir", icon: "folder-open", onClick: () => this.plugin.openNotebookBrowser(notebook) },
      { title: "Quitar", icon: "trash-2", onClick: async () => await this.plugin.removePanelItem(panelItem.id, item.id) },
    ]);

    card.createEl("p", {
      cls: "cozy-nest-panel-entry-copy",
      text: files.length
        ? `Ultimo archivo: ${files[0].basename}. Puedes seguir arrastrando notas dentro para usar esta ventana como coleccion.`
        : "Carpeta vacia. Sirve igual para reservar un lugar del tablero y soltar contenido despues.",
    });
  }

  renderCollectionFileCard(parent, panelItem, item, file, shouldAutoFit = false) {
    const card = parent.createDiv({ cls: "cozy-nest-panel-entry" });
    const top = card.createDiv({ cls: "cozy-nest-panel-entry-top" });
    const meta = top.createDiv({ cls: "cozy-nest-panel-entry-meta" });
    meta.createEl("strong", { text: file.basename });
    meta.createEl("span", {
      cls: "cozy-nest-panel-entry-path",
      text: file.path,
    });

    const kind = this.plugin.isSupportedImageFile(file)
      ? "image"
      : file.extension === "canvas"
        ? "canvas"
        : this.plugin.getNotebookItemKind(file);
    const kindLabel = kind === "image" ? "Imagen" : this.plugin.getNotebookItemKindLabel(kind);
    const badges = meta.createDiv({ cls: "cozy-nest-panel-entry-badges" });
    badges.createEl("span", {
      cls: "cozy-nest-panel-entry-badge",
      text: kindLabel,
    });
    badges.createEl("span", {
      cls: "cozy-nest-panel-entry-badge",
      text: formatCompactDate(new Date(file.stat.mtime), this.plugin.getLocale()),
    });

    const actions = top.createDiv({ cls: "cozy-nest-link-controls" });
    this.createItemMenu(actions, [
      { title: "Abrir", icon: "file-text", onClick: async () => await this.plugin.openFile(file) },
      { title: "Quitar", icon: "trash-2", onClick: async () => await this.plugin.removePanelItem(panelItem.id, item.id) },
    ]);

    const preview = card.createDiv({ cls: "cozy-nest-panel-entry-preview markdown-rendered" });
    preview.createEl("p", {
      cls: "cozy-nest-empty-state",
      text: "Cargando contenido...",
    });
    void this.renderCollectionFilePreview(file, preview, panelItem, shouldAutoFit);
  }

  async renderCollectionFilePreview(file, container, panelItem = null, shouldAutoFit = false) {
    if (!(file instanceof TFile) || !container.isConnected) {
      return;
    }
    const refitCollection = () => {
      if (!shouldAutoFit) {
        return;
      }
      const panel = container.closest(".cozy-nest-collection-panel");
      if (panel instanceof HTMLElement) {
        this.scheduleCollectionAutoFit(panelItem, panel);
      }
    };

    if (file.extension === "md") {
      if (await this.isKanbanBoardFile(file)) {
        container.empty();
        container.addClass("is-native-embed", "is-kanban-embed");
        const host = container.createDiv({ cls: "cozy-nest-collection-native-embed" });
        const mounted = await this.mountNativeFileView(host, file, {
          leafClass: "cozy-nest-collection-kanban-leaf",
          viewStates: [{ type: "kanban", state: { file: file.path } }],
        });
        if (mounted) {
          refitCollection();
          return;
        }
        container.removeClass("is-native-embed", "is-kanban-embed");
      }
      await this.plugin.renderPinnedNoteEmbed(file, container, this);
      refitCollection();
      return;
    }

    container.empty();

    if (this.plugin.isSupportedImageFile(file)) {
      const image = container.createEl("img", {
        cls: "cozy-nest-panel-entry-image",
        attr: {
          src: this.app.vault.getResourcePath(file),
          alt: file.basename,
          loading: "lazy",
        },
      });
      image.addEventListener("click", async () => {
        await this.plugin.openFile(file);
      });
      image.addEventListener("load", refitCollection, { once: true });
      refitCollection();
      return;
    }

    let copy = `Archivo ${file.extension.toUpperCase() || "del vault"}. Haz click en Abrir para verlo completo en Obsidian.`;
    if (file.extension === "canvas") {
      try {
        copy = extractCanvasPreview(await this.app.vault.cachedRead(file));
      } catch (error) {
        copy = "Canvas de Obsidian. Haz click en Abrir para verlo completo.";
      }
    }
    container.createEl("p", {
      cls: "cozy-nest-panel-entry-copy",
      text: copy,
    });
    refitCollection();
  }

  renderCanvasBoardPanel(parent, panelItem) {
    const title = sanitizeTitle(panelItem.title, "Canvas mural");
    const panel = this.createPanel(
      parent,
      title,
      "Arrastra archivos .canvas o imagenes para usarlos como piezas del mural. Si sueltas una imagen sobre un Canvas, se agrega dentro de ese archivo.",
    );
    panel.addClass("cozy-nest-canvas-board-panel");
    this.attachDropZone(panel, async (entries, event) => {
      const imageFile = entries.find((entry) => this.plugin.isSupportedImageFile(entry));
      if (imageFile) {
        const targetCard = event.target instanceof Element
          ? event.target.closest(".cozy-nest-canvas-card[data-canvas-path]")
          : null;
        const existingCanvasFiles = (panelItem.items || [])
          .map((item) => this.plugin.app.vault.getAbstractFileByPath(item.path))
          .filter((entry) => entry instanceof TFile && entry.extension === "canvas");
        const targetPath = targetCard?.getAttribute("data-canvas-path")
          || (existingCanvasFiles.length === 1 ? existingCanvasFiles[0].path : "");
        const targetCanvas = targetPath ? this.plugin.app.vault.getAbstractFileByPath(targetPath) : null;
        if (targetCanvas instanceof TFile && targetCanvas.extension === "canvas") {
          const nativeHost = targetCard?.querySelector?.(".cozy-nest-canvas-native-host") || null;
          const canvasLeaf = this.embeddedLeaves?.find((leaf) => (
            leaf?.view?.file?.path === targetCanvas.path
            && (!nativeHost || nativeHost.contains(leaf.containerEl))
          ));
          const liveCanvas = canvasLeaf?.view?.canvas || null;
          let canvasPosition = null;
          if (liveCanvas && typeof liveCanvas.posFromEvt === "function") {
            try { canvasPosition = liveCanvas.posFromEvt(event); } catch (_) {}
          }
          await this.plugin.addImageToCanvasFile(targetCanvas, imageFile, {
            liveCanvas,
            canvasPosition,
          });
          return;
        }
      }
      await this.plugin.addItemsToPanel(panelItem.id, entries);
    }, {
      shouldHandle: (event) => {
        const target = event.target instanceof Element ? event.target : null;
        // Todo drop dentro del Canvas nativo queda en manos del propio Canvas o
        // del puente global de imagenes. El panel exterior nunca debe repetirlo.
        const nativeCanvasIsHandling = Boolean(target?.closest?.(".cozy-nest-canvas-native-host"));
        return !nativeCanvasIsHandling
          && !this.isPanelReorderDrag(event.dataTransfer)
          && !this.isNotebookReorderDrag(event.dataTransfer);
      },
      resolveEntries: (dataTransfer) => this.plugin.resolveDroppedEntriesWithWebImages(dataTransfer),
      emptyNotice: "No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.",
    });

    const boardItems = (panelItem.items || [])
      .map((item) => {
        const entry = this.plugin.app.vault.getAbstractFileByPath(item.path);
        return entry instanceof TFile && (entry.extension === "canvas" || this.plugin.isSupportedImageFile(entry))
          ? { ...item, entry }
          : null;
      })
      .filter(Boolean);
    const isCanvasFocusMode = boardItems.length === 1 && boardItems[0].entry.extension === "canvas";
    panel.toggleClass("is-canvas-focus-mode", isCanvasFocusMode);

    if (!boardItems.length) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Este mural esta vacio. Arrastra un Canvas o una imagen, o usa Canvas activo.",
      });
      return panel;
    }

    if (!isCanvasFocusMode) {
      const toolbar = panel.createDiv({ cls: "cozy-nest-links-toolbar" });
      this.createInlineButton(toolbar, "Canvas activo", async () => {
        await this.plugin.addActiveFileToPanel(panelItem.id);
      });
      this.createInlineButton(toolbar, "Renombrar", async () => {
        const nextTitle = window.prompt("Nombre del mural", title);
        if (nextTitle === null) {
          return;
        }
        await this.plugin.updatePanel(panelItem.id, { title: nextTitle });
      }, true);
    }

    const list = panel.createDiv({ cls: "cozy-nest-canvas-board-list" });
    if (boardItems.length === 1) {
      list.addClass("is-single");
    }
    boardItems.forEach((item) => {
      if (this.plugin.isSupportedImageFile(item.entry)) {
        this.renderCanvasBoardImageCard(list, panelItem, item, item.entry, boardItems.length === 1);
      } else {
        this.renderCanvasBoardCard(list, panelItem, item, item.entry, boardItems.length === 1);
      }
    });
    return panel;
  }

  renderCanvasBoardCard(parent, panelItem, item, file, isSingle = false) {
    const card = parent.createDiv({ cls: "cozy-nest-canvas-card" });
    card.setAttr("data-canvas-path", file.path);
    if (isSingle) {
      card.addClass("is-single", "is-focus-mode");
    }

    if (!isSingle) {
      const top = card.createDiv({ cls: "cozy-nest-panel-entry-top" });
      const meta = top.createDiv({ cls: "cozy-nest-panel-entry-meta" });
      meta.createEl("strong", { text: file.basename });
      meta.createEl("span", {
        cls: "cozy-nest-panel-entry-path",
        text: file.path,
      });

      const badges = meta.createDiv({ cls: "cozy-nest-panel-entry-badges" });
      badges.createEl("span", {
        cls: "cozy-nest-panel-entry-badge",
        text: "Canvas",
      });
      badges.createEl("span", {
        cls: "cozy-nest-panel-entry-badge",
        text: formatCompactDate(new Date(file.stat.mtime), this.plugin.getLocale()),
      });

      const actions = top.createDiv({ cls: "cozy-nest-link-controls" });
      this.createItemMenu(actions, [
        { title: "Abrir", icon: "layout-dashboard", onClick: async () => await this.plugin.openFile(file) },
        { title: "Quitar", icon: "trash-2", onClick: async () => await this.plugin.removePanelItem(panelItem.id, item.id) },
      ]);
    }

    const preview = card.createDiv({ cls: "cozy-nest-canvas-preview" });
    preview.createEl("p", {
      cls: "cozy-nest-empty-state",
      text: "Cargando canvas...",
    });

    const summary = card.createEl("p", {
      cls: "cozy-nest-canvas-copy",
      text: "Leyendo estructura del mural...",
    });
    void this.renderCanvasBoardPreview(file, preview, summary, isSingle);
  }

  renderCanvasBoardImageCard(parent, panelItem, item, file, isSingle = false) {
    const card = parent.createDiv({ cls: "cozy-nest-canvas-card is-image-piece" });
    if (isSingle) {
      card.addClass("is-single");
    }
    const top = card.createDiv({ cls: "cozy-nest-panel-entry-top" });
    const meta = top.createDiv({ cls: "cozy-nest-panel-entry-meta" });
    meta.createEl("strong", { text: file.basename });
    meta.createEl("span", { cls: "cozy-nest-panel-entry-path", text: file.path });
    const badges = meta.createDiv({ cls: "cozy-nest-panel-entry-badges" });
    badges.createEl("span", { cls: "cozy-nest-panel-entry-badge", text: "Imagen" });
    const actions = top.createDiv({ cls: "cozy-nest-link-controls" });
    this.createItemMenu(actions, [
      { title: "Abrir", icon: "image", onClick: async () => await this.plugin.openFile(file) },
      { title: "Quitar", icon: "trash-2", onClick: async () => await this.plugin.removePanelItem(panelItem.id, item.id) },
    ]);
    const preview = card.createDiv({ cls: "cozy-nest-canvas-preview is-image-piece" });
    const image = preview.createEl("img", {
      cls: "cozy-nest-canvas-board-image",
      attr: { src: this.app.vault.getResourcePath(file), alt: file.basename, loading: "lazy", draggable: "false" },
    });
    image.addEventListener("click", () => { void this.plugin.openFile(file); });
  }

  async renderCanvasBoardPreview(file, container, summary, isSingle = false) {
    if (!(file instanceof TFile) || !container.isConnected) {
      return;
    }

    container.empty();
    container.toggleClass("is-single", isSingle);

    const nativeHost = container.createDiv({ cls: "cozy-nest-canvas-native-host" });
    const registeredCanvasType = this.plugin.app?.viewRegistry?.getViewTypeByExtension?.("canvas") || "canvas";
    const mountedNativeCanvas = await this.mountNativeFileView(nativeHost, file, {
      leafClass: "cozy-nest-canvas-leaf",
      viewStates: [
        { type: registeredCanvasType, state: { file: file.path } },
        ...(registeredCanvasType === "canvas" ? [] : [{ type: "canvas", state: { file: file.path } }]),
      ],
    });
    if (mountedNativeCanvas && container.isConnected) {
      const canvasLeaf = this.embeddedLeaves?.find((leaf) => leaf?.containerEl && nativeHost.contains(leaf.containerEl));
      if (canvasLeaf) {
        this.bindCanvasImageScaling(nativeHost, canvasLeaf);
      }
      container.addClass("is-native-canvas");
      summary.hide();
      return;
    }
    nativeHost.remove();
    container.removeClass("is-native-canvas");
    summary.show();

    let snapshot = null;
    try {
      snapshot = await this.buildCanvasBoardSnapshot(file, await this.app.vault.cachedRead(file));
    } catch (error) {
      console.warn(`[${this.plugin.manifest.id}] No pude construir el preview del canvas ${file.path}`, error);
      snapshot = null;
    }

    if (!container.isConnected) {
      return;
    }

    if (!snapshot) {
      summary.setText("No pude leer este canvas, pero puedes abrirlo igual desde el mural.");
      container.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "No pude previsualizar este canvas.",
      });
      return;
    }

    summary.setText(snapshot.summary);
    const frame = container.createDiv({ cls: "cozy-nest-canvas-scene-frame" });
    frame.style.setProperty("--cozy-canvas-aspect", `${snapshot.width} / ${snapshot.height}`);

    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("class", "cozy-nest-canvas-preview-svg");
    svg.setAttribute("viewBox", `0 0 ${snapshot.width} ${snapshot.height}`);
    frame.appendChild(svg);

    const defs = document.createElementNS("http://www.w3.org/2000/svg", "defs");
    const pattern = document.createElementNS("http://www.w3.org/2000/svg", "pattern");
    pattern.setAttribute("id", `cozy-canvas-grid-${file.stat.mtime}-${slugify(file.basename) || "preview"}`);
    pattern.setAttribute("patternUnits", "userSpaceOnUse");
    pattern.setAttribute("width", "24");
    pattern.setAttribute("height", "24");
    const patternPath = document.createElementNS("http://www.w3.org/2000/svg", "path");
    patternPath.setAttribute("d", "M 24 0 L 0 0 0 24");
    patternPath.setAttribute("fill", "none");
    patternPath.setAttribute("stroke", "rgba(94, 66, 39, 0.12)");
    patternPath.setAttribute("stroke-width", "1");
    pattern.appendChild(patternPath);
    defs.appendChild(pattern);
    svg.appendChild(defs);

    const background = document.createElementNS("http://www.w3.org/2000/svg", "rect");
    background.setAttribute("width", String(snapshot.width));
    background.setAttribute("height", String(snapshot.height));
    background.setAttribute("rx", "28");
    background.setAttribute("fill", `url(#${pattern.getAttribute("id")})`);
    svg.appendChild(background);

    snapshot.edges.forEach((edge) => {
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("class", "cozy-nest-canvas-preview-edge");
      line.setAttribute("x1", String(edge.x1));
      line.setAttribute("y1", String(edge.y1));
      line.setAttribute("x2", String(edge.x2));
      line.setAttribute("y2", String(edge.y2));
      svg.appendChild(line);
    });

    const scene = frame.createDiv({ cls: "cozy-nest-canvas-scene" });
    snapshot.nodes.forEach((node) => {
      const nodeEl = scene.createDiv({
        cls: `cozy-nest-canvas-scene-node is-${node.variant || node.type}`,
      });
      nodeEl.style.left = `${(node.x / snapshot.width) * 100}%`;
      nodeEl.style.top = `${(node.y / snapshot.height) * 100}%`;
      nodeEl.style.width = `${(node.width / snapshot.width) * 100}%`;
      nodeEl.style.height = `${(node.height / snapshot.height) * 100}%`;
      nodeEl.style.background = node.fill;
      nodeEl.style.borderColor = node.stroke;

      if (node.openPath) {
        nodeEl.addClass("is-clickable");
        nodeEl.addEventListener("click", async (event) => {
          event.stopPropagation();
          const target = this.plugin.app.vault.getAbstractFileByPath(node.openPath);
          if (target instanceof TFile) {
            await this.plugin.openFile(target);
          }
        });
      }

      if (node.variant === "image" && node.imageUrl) {
        const image = nodeEl.createEl("img", {
          cls: "cozy-nest-canvas-scene-image",
          attr: {
            src: node.imageUrl,
            alt: node.title || "Canvas image",
            loading: "lazy",
          },
        });
        image.addEventListener("click", async (event) => {
          event.stopPropagation();
          if (node.openPath) {
            const target = this.plugin.app.vault.getAbstractFileByPath(node.openPath);
            if (target instanceof TFile) {
              await this.plugin.openFile(target);
            }
          }
        });
      } else {
        const body = nodeEl.createDiv({ cls: "cozy-nest-canvas-scene-body" });
        if (node.title) {
          body.createEl("strong", {
            cls: "cozy-nest-canvas-scene-title",
            text: node.title,
          });
        }
        if (node.copy) {
          body.createEl("p", {
            cls: "cozy-nest-canvas-scene-copy",
            text: node.copy,
          });
        }
      }
    });
  }

  async buildCanvasBoardSnapshot(canvasFile, content) {
    let parsed;
    try {
      parsed = JSON.parse(String(content || "{}"));
    } catch (error) {
      return null;
    }

    const rawNodes = Array.isArray(parsed?.nodes) ? parsed.nodes : [];
    const rawEdges = Array.isArray(parsed?.edges) ? parsed.edges : [];
    if (!rawNodes.length) {
      return {
        width: 720,
        height: 320,
        nodes: [],
        edges: [],
        summary: "Canvas vacio. Puedes usarlo como base del tablero.",
      };
    }

    const positionedNodes = await Promise.all(rawNodes.map(async (node, index) => {
      const type = String(node?.type || "text").trim().toLowerCase() || "text";
      const baseWidth = type === "group" ? 320 : type === "text" ? 240 : 220;
      const baseHeight = type === "group" ? 180 : type === "text" ? 140 : 124;
      const rawX = Number(node?.x);
      const rawY = Number(node?.y);
      const rawWidth = Number(node?.width);
      const rawHeight = Number(node?.height);
      const width = Number.isFinite(rawWidth) ? clamp(rawWidth, 96, 820) : baseWidth;
      const height = Number.isFinite(rawHeight) ? clamp(rawHeight, 72, 540) : baseHeight;
      const x = Number.isFinite(rawX) ? rawX : (index % 3) * 280;
      const y = Number.isFinite(rawY) ? rawY : Math.floor(index / 3) * 180;

      try {
        const details = await this.buildCanvasBoardNodeDetails(node, type, canvasFile);
        return {
          id: String(node?.id || `canvas-node-${index + 1}`),
          type,
          x,
          y,
          width,
          height,
          fill: this.getCanvasBoardNodeFill(node, type),
          stroke: this.getCanvasBoardNodeStroke(node, type),
          ...details,
        };
      } catch (error) {
        console.warn(`[${this.plugin.manifest.id}] Error al renderizar nodo de canvas`, {
          canvas: canvasFile?.path,
          nodeId: node?.id,
          type,
          error,
        });
        return {
          id: String(node?.id || `canvas-node-${index + 1}`),
          type,
          x,
          y,
          width,
          height,
          fill: this.getCanvasBoardNodeFill(node, type),
          stroke: this.getCanvasBoardNodeStroke(node, type),
          variant: type,
          title: this.getCanvasBoardNodeLabel(node),
          copy: "",
        };
      }
    }));

    const minX = Math.min(...positionedNodes.map((node) => node.x)) - 48;
    const minY = Math.min(...positionedNodes.map((node) => node.y)) - 48;
    const maxX = Math.max(...positionedNodes.map((node) => node.x + node.width)) + 48;
    const maxY = Math.max(...positionedNodes.map((node) => node.y + node.height)) + 48;
    const width = Math.max(520, Math.round(maxX - minX));
    const height = Math.max(280, Math.round(maxY - minY));

    const nodes = positionedNodes.map((node) => ({
      ...node,
      x: Math.round(node.x - minX),
      y: Math.round(node.y - minY),
    }));
    const nodeMap = new Map(nodes.map((node) => [node.id, node]));
    const edges = rawEdges
      .map((edge) => {
        const from = nodeMap.get(String(edge?.fromNode || ""));
        const to = nodeMap.get(String(edge?.toNode || ""));
        if (!from || !to) {
          return null;
        }
        return {
          x1: Math.round(from.x + from.width / 2),
          y1: Math.round(from.y + from.height / 2),
          x2: Math.round(to.x + to.width / 2),
          y2: Math.round(to.y + to.height / 2),
        };
      })
      .filter(Boolean);

    return {
      width,
      height,
      nodes,
      edges,
      summary: extractCanvasPreview(content),
    };
  }

  async buildCanvasBoardNodeDetails(node, type, canvasFile) {
    if (type === "group") {
      return {
        variant: "group",
        title: String(node?.label || node?.text || "Grupo").trim() || "Grupo",
        copy: "",
      };
    }

    if (type === "text") {
      const text = String(node?.text || "").replace(/\s+/g, " ").trim() || "Texto";
      return {
        variant: "text",
        title: text.length > 44 ? `${text.slice(0, 41)}...` : text,
        copy: "",
      };
    }

    if (type === "link") {
      const url = String(node?.url || node?.link || "").trim();
      return {
        variant: "link",
        title: this.getCanvasBoardNodeLabel(node),
        copy: url.replace(/^https?:\/\//iu, ""),
      };
    }

    if (type === "file") {
      const entry = this.resolveCanvasBoardEntry(node?.file?.path || node?.file || node?.path, canvasFile);
      if (entry instanceof TFile) {
        if (this.plugin.isSupportedImageFile(entry)) {
          return {
            variant: "image",
            title: entry.basename,
            copy: "",
            imageUrl: this.app.vault.adapter.getResourcePath(entry.path),
            openPath: entry.path,
          };
        }

        if (entry.extension === "md") {
          let preview = "";
          try {
            preview = extractNotePreview(await this.app.vault.cachedRead(entry));
          } catch (error) {
            preview = "No pude leer esta nota.";
          }
          return {
            variant: "note",
            title: entry.basename,
            copy: preview,
            openPath: entry.path,
          };
        }

        if (entry.extension === "canvas") {
          let preview = "Canvas de Obsidian.";
          try {
            preview = extractCanvasPreview(await this.app.vault.cachedRead(entry));
          } catch (error) {}
          return {
            variant: "canvas",
            title: entry.basename,
            copy: preview,
            openPath: entry.path,
          };
        }

        return {
          variant: "file",
          title: entry.basename,
          copy: `${entry.extension.toUpperCase() || "Archivo"} del vault`,
          openPath: entry.path,
        };
      }
    }

    return {
      variant: type,
      title: this.getCanvasBoardNodeLabel(node),
      copy: "",
    };
  }

  resolveCanvasBoardEntry(rawPath, canvasFile) {
    const value = String(rawPath || "").trim();
    if (!value) {
      return null;
    }

    const exact = this.app.vault.getAbstractFileByPath(normalizePath(value));
    if (exact instanceof TFile || exact instanceof TFolder) {
      return exact;
    }

    const linked = this.app.metadataCache.getFirstLinkpathDest(value, canvasFile?.path || "");
    if (linked instanceof TFile) {
      return linked;
    }

    const normalizedRelative = normalizePath(
      canvasFile?.parent?.path
        ? `${canvasFile.parent.path}/${value}`
        : value,
    );
    const relative = this.app.vault.getAbstractFileByPath(normalizedRelative);
    if (relative instanceof TFile || relative instanceof TFolder) {
      return relative;
    }

    return null;
  }

  getCanvasBoardNodeLabel(node) {
    const type = String(node?.type || "text").trim().toLowerCase();
    if (type === "text") {
      return String(node?.text || "Texto").split(/\r?\n/u).find(Boolean)?.trim() || "Texto";
    }
    if (type === "file") {
      const rawPath = String(node?.file || node?.path || "");
      const lastSegment = rawPath.split("/").filter(Boolean).pop() || rawPath || "Archivo";
      return lastSegment.replace(/\.(md|canvas|png|jpg|jpeg|webp|gif|svg)$/iu, "");
    }
    if (type === "link") {
      return String(node?.url || node?.link || "Link").replace(/^https?:\/\//iu, "");
    }
    if (type === "group") {
      return String(node?.label || node?.text || "Grupo");
    }
    return String(node?.label || node?.text || node?.file || "Nodo");
  }

  splitCanvasBoardLabel(label, charsPerLine = 14, maxLines = 3) {
    const words = String(label || "Nodo")
      .replace(/\s+/g, " ")
      .trim()
      .split(" ")
      .filter(Boolean);
    if (!words.length) {
      return ["Nodo"];
    }

    const lines = [];
    let current = "";
    words.forEach((word) => {
      const candidate = current ? `${current} ${word}` : word;
      if (candidate.length <= charsPerLine || !current) {
        current = candidate;
        return;
      }
      lines.push(current);
      current = word;
    });
    if (current) {
      lines.push(current);
    }

    return lines.slice(0, maxLines).map((line, index, source) => {
      if (index === maxLines - 1 && source.length > maxLines && line.length > charsPerLine - 2) {
        return `${line.slice(0, charsPerLine - 2)}…`;
      }
      return line;
    });
  }

  getCanvasBoardNodeFill(node, type) {
    const rawColor = String(node?.color || "").trim();
    if (/^(#|rgb|hsl)/iu.test(rawColor)) {
      return rawColor;
    }

    const palette = {
      1: "#f6e6bc",
      2: "#e4d8f2",
      3: "#d5e8fb",
      4: "#d8ebd2",
      5: "#f6d9d2",
      6: "#f4dcb2",
      text: "#f9efd9",
      file: "#f7e2c1",
      link: "#d9e8fb",
      group: "rgba(255, 248, 232, 0.58)",
    };
    return palette[rawColor] || palette[type] || "#f7e2c1";
  }

  getCanvasBoardNodeStroke(node, type) {
    const rawColor = String(node?.color || "").trim();
    if (/^(#|rgb|hsl)/iu.test(rawColor)) {
      return "rgba(84, 57, 37, 0.42)";
    }

    const palette = {
      text: "rgba(122, 87, 55, 0.42)",
      file: "rgba(138, 97, 58, 0.42)",
      link: "rgba(82, 109, 147, 0.42)",
      group: "rgba(114, 88, 63, 0.34)",
    };
    return palette[type] || "rgba(104, 61, 33, 0.32)";
  }

  renderGraphPanel(parent, panelItem) {
    const panel = this.createPanel(
      parent,
      sanitizeTitle(panelItem.title, "Graph"),
      "Graph nativo de Obsidian embebido dentro del dashboard.",
    );
    panel.addClass("cozy-nest-graph-panel");
    const graphHost = panel.createDiv({ cls: "cozy-nest-native-graph-host" });
    const showFallback = (message) => {
      graphHost.empty();
      graphHost.addClass("is-fallback");
      if (message) {
        graphHost.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: message,
        });
      }
      this.renderGraphSnapshotFallback(graphHost, panelItem);
    };

    if (!Array.isArray(this.embeddedLeaves)) {
      this.embeddedLeaves = [];
    }

    try {
      if (typeof WorkspaceLeaf !== "function") {
        showFallback("No pude montar el graph nativo en esta version de Obsidian. Te dejo una vista simple como respaldo.");
        return panel;
      }

      const leaf = new WorkspaceLeaf(this.plugin.app);
      leaf.containerEl.addClass("cozy-nest-embedded-leaf", "cozy-nest-graph-leaf");
      graphHost.appendChild(leaf.containerEl);
      this.embeddedLeaves.push(leaf);

      void (async () => {
        let loaded = false;
        for (const viewType of ["graph", "global-graph"]) {
          try {
            await leaf.setViewState({ type: viewType, active: false });
            loaded = true;
            break;
          } catch (_) {
            loaded = false;
          }
        }

        if (!loaded) {
          try { leaf.detach(); } catch (_) {}
          const index = this.embeddedLeaves.indexOf(leaf);
          if (index >= 0) {
            this.embeddedLeaves.splice(index, 1);
          }
          showFallback("No pude montar el graph nativo en este panel. Te dejo una vista simple como respaldo.");
          return;
        }

        graphHost.addClass("is-native");
        [80, 260, 700].forEach((delay) => {
          window.setTimeout(() => {
            try { this.plugin.app.workspace.trigger("resize"); } catch (_) {}
            try { leaf.view?.onResize?.(); } catch (_) {}
          }, delay);
        });
      })();
    } catch (error) {
      console.warn("[cozy-nest] No se pudo embeber el graph nativo, uso fallback.", error);
      showFallback("No pude montar el graph nativo en este panel. Te dejo una vista simple como respaldo.");
    }
    return panel;
  }

  renderGraphSnapshotFallback(parent, panelItem) {
    const snapshot = this.plugin.getGraphSnapshot(30);
    if (!snapshot.nodes.length) {
      parent.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Todavia no veo suficientes enlaces entre notas para dibujar un graph util.",
      });
      return;
    }

    const viewport = parent.createDiv({ cls: "cozy-nest-graph-viewport" });
    const width = 720;
    const height = clamp(panelItem.height - 140, 220, 560);
    const layout = this.layoutGraphSnapshot(snapshot.nodes, width, height);
    const positions = new Map(layout.map((node) => [node.path, node]));
    const svg = document.createElementNS("http://www.w3.org/2000/svg", "svg");
    svg.setAttribute("viewBox", `0 0 ${width} ${height}`);
    svg.setAttribute("class", "cozy-nest-graph-svg");

    snapshot.edges.forEach((edge) => {
      const from = positions.get(edge.from);
      const to = positions.get(edge.to);
      if (!from || !to) {
        return;
      }
      const line = document.createElementNS("http://www.w3.org/2000/svg", "line");
      line.setAttribute("class", "cozy-nest-graph-edge");
      line.setAttribute("x1", String(from.x));
      line.setAttribute("y1", String(from.y));
      line.setAttribute("x2", String(to.x));
      line.setAttribute("y2", String(to.y));
      svg.appendChild(line);
    });

    layout.forEach((node) => {
      const group = document.createElementNS("http://www.w3.org/2000/svg", "g");
      group.setAttribute("class", "cozy-nest-graph-node");
      group.setAttribute("transform", `translate(${node.x} ${node.y})`);
      group.setAttribute("role", "button");
      group.setAttribute("tabindex", "0");

      const circle = document.createElementNS("http://www.w3.org/2000/svg", "circle");
      circle.setAttribute("r", String(node.radius));
      group.appendChild(circle);

      const label = document.createElementNS("http://www.w3.org/2000/svg", "text");
      label.textContent = node.label;
      label.setAttribute("y", String(node.radius + 16));
      group.appendChild(label);

      const openNode = async () => {
        const file = this.plugin.app.vault.getAbstractFileByPath(node.path);
        if (file instanceof TFile) {
          await this.plugin.openFile(file);
        }
      };
      group.addEventListener("click", () => {
        void openNode();
      });
      group.addEventListener("keydown", (event) => {
        if (event.key === "Enter" || event.key === " ") {
          event.preventDefault();
          void openNode();
        }
      });
      svg.appendChild(group);
    });

    viewport.appendChild(svg);
  }

  getGalleryDraggedImage(dataTransfer) {
    if (!dataTransfer) {
      return null;
    }
    const directPath = String(
      dataTransfer.getData(GALLERY_IMAGE_DRAG_TYPE)
      || this.galleryDraggedImagePath
      || "",
    ).trim();
    if (directPath) {
      const directFile = this.plugin.app.vault.getAbstractFileByPath(normalizePath(directPath));
      if (this.plugin.isSupportedImageFile(directFile)) {
        return directFile;
      }
    }
    return this.plugin.resolveDroppedVaultFiles(dataTransfer)
      .find((file) => this.plugin.isSupportedImageFile(file)) || null;
  }

  getEmbeddedEditorForHost(editorHost) {
    const leaf = this.getEmbeddedLeafForHost(editorHost);
    return leaf?.view?.editor || null;
  }

  getEmbeddedLeafForHost(editorHost) {
    return (this.embeddedLeaves || []).find((candidate) => (
      candidate?.containerEl instanceof HTMLElement
      && editorHost.contains(candidate.containerEl)
    )) || null;
  }

  getExcalidrawDropPosition(ea, event) {
    try {
      const appState = ea?.getExcalidrawAPI?.()?.getAppState?.();
      const zoom = Math.max(0.01, Number(appState?.zoom?.value || appState?.zoom || 1));
      const clientX = Number(event?.clientX);
      const clientY = Number(event?.clientY);
      const offsetLeft = Number(appState?.offsetLeft || 0);
      const offsetTop = Number(appState?.offsetTop || 0);
      const scrollX = Number(appState?.scrollX || 0);
      const scrollY = Number(appState?.scrollY || 0);
      if (Number.isFinite(clientX) && Number.isFinite(clientY)) {
        return {
          x: (clientX - offsetLeft) / zoom - scrollX,
          y: (clientY - offsetTop) / zoom - scrollY,
        };
      }
    } catch (_) {}
    return ea?.getViewCenterPosition?.() || { x: 0, y: 0 };
  }

  async insertImageIntoExcalidraw(imageFile, editorHost, event) {
    if (!this.plugin.isSupportedImageFile(imageFile)) {
      return false;
    }
    const leaf = this.getEmbeddedLeafForHost(editorHost);
    const view = leaf?.view || null;
    if (!view) {
      new Notice("Excalidraw todavia esta cargando. Proba soltar la imagen otra vez.");
      return false;
    }

    const automate = typeof window !== "undefined" ? window.ExcalidrawAutomate : null;
    if (automate && typeof automate.getAPI === "function") {
      let ea = null;
      try {
        ea = automate.getAPI(view);
        if (!ea || typeof ea.addImage !== "function" || typeof ea.addElementsToView !== "function") {
          throw new Error("Excalidraw Automate API unavailable");
        }
        ea.clear?.();
        if (ea.style) {
          ea.style.strokeColor = "transparent";
          ea.style.backgroundColor = "transparent";
        }
        const center = this.getExcalidrawDropPosition(ea, event);
        const elementId = await ea.addImage(0, 0, imageFile);
        const element = ea.getElement?.(elementId);
        if (element) {
          element.x = Number(center.x || 0) - Number(element.width || 0) / 2;
          element.y = Number(center.y || 0) - Number(element.height || 0) / 2;
        }
        await ea.addElementsToView(false, true, false);
        try { ea.selectElementsInView?.([elementId]); } catch (_) {}
        try { await view.save?.(false); } catch (_) {}
        return true;
      } catch (error) {
        console.warn("[cozy-nest] No se pudo insertar la imagen con Excalidraw Automate.", error);
      } finally {
        try { ea?.destroy?.(); } catch (_) {}
      }
    }

    try {
      if (typeof view.addImageWithURL === "function") {
        await view.addImageWithURL(this.plugin.app.vault.getResourcePath(imageFile));
        return true;
      }
    } catch (error) {
      console.warn("[cozy-nest] No se pudo insertar la imagen con la vista Excalidraw.", error);
    }
    new Notice("No pude agregar la imagen a Excalidraw.");
    return false;
  }

  getEditorDropPosition(editor, event) {
    try {
      if (typeof editor?.posAtMouse === "function") {
        const position = editor.posAtMouse(event);
        if (position && Number.isFinite(Number(position.line)) && Number.isFinite(Number(position.ch))) {
          return position;
        }
      }
    } catch (_) {}

    try {
      const editorView = editor?.cm || editor?.editor?.cm || null;
      const offset = editorView?.posAtCoords?.({ x: event.clientX, y: event.clientY });
      if (Number.isFinite(Number(offset)) && typeof editor?.offsetToPos === "function") {
        return editor.offsetToPos(Number(offset));
      }
    } catch (_) {}

    try {
      return editor?.getCursor?.("to") || editor?.getCursor?.() || null;
    } catch (_) {
      return null;
    }
  }

  async insertGalleryImageIntoVaultNote(noteFile, imageFile, event, editorHost) {
    if (!this.plugin.canWriteVault("agregar esta imagen a la nota")) {
      return false;
    }

    let linkText = imageFile.path;
    try {
      const resolvedLink = this.plugin.app.metadataCache.fileToLinktext?.(imageFile, noteFile.path, true);
      if (resolvedLink) {
        linkText = resolvedLink;
      }
    } catch (_) {}
    const embed = `![[${linkText}]]`;

    const eventTarget = event.target instanceof HTMLElement ? event.target : null;
    const textarea = eventTarget?.closest("textarea") || editorHost.querySelector("textarea");
    if (textarea instanceof HTMLTextAreaElement && editorHost.contains(textarea)) {
      const start = Number.isFinite(Number(textarea.selectionStart)) ? Number(textarea.selectionStart) : textarea.value.length;
      const end = Number.isFinite(Number(textarea.selectionEnd)) ? Number(textarea.selectionEnd) : start;
      textarea.setRangeText(embed, start, end, "end");
      textarea.dispatchEvent(new Event("input", { bubbles: true }));
      textarea.focus();
      return true;
    }

    const editor = this.getEmbeddedEditorForHost(editorHost);
    if (!editor || typeof editor.replaceRange !== "function") {
      new Notice("La nota todavia esta cargando. Proba soltar la imagen otra vez.");
      return false;
    }

    const position = this.getEditorDropPosition(editor, event) || editor.getCursor?.("to") || editor.getCursor?.();
    if (!position) {
      new Notice("No pude ubicar el punto de insercion dentro de la nota.");
      return false;
    }

    editor.replaceRange(embed, position);
    try {
      if (typeof editor.posToOffset === "function" && typeof editor.offsetToPos === "function") {
        editor.setCursor(editor.offsetToPos(editor.posToOffset(position) + embed.length));
      }
      editor.focus?.();
    } catch (_) {}
    return true;
  }

  attachGalleryImageDropToVaultNote(panel, editorHost, noteFile) {
    const isExcalidrawNote = this.plugin.isExcalidrawFile(noteFile);
    const isGalleryImageDrag = (event) => (
      Array.from(event.dataTransfer?.types || []).includes(GALLERY_IMAGE_DRAG_TYPE)
      || Boolean(this.galleryDraggedImagePath)
      || this.plugin.hasDroppedWebImage(event.dataTransfer)
    );
    const activate = (event) => {
      if (!isGalleryImageDrag(event)) {
        return false;
      }
      event.preventDefault();
      event.stopPropagation();
      event.dataTransfer.dropEffect = "copy";
      // El frame raiz puede haber mostrado el preview antes de que el cursor
      // entrara en el editor. Al reclamar el drag para la nota, cancelamos por
      // completo ese estado (preview, hover y autoscroll del dashboard).
      this.boardRootDropController?.reset?.();
      this.clearExternalDropPreview();
      panel.addClass("is-gallery-image-drop-target");
      return true;
    };

    editorHost.addEventListener("dragenter", activate, true);
    editorHost.addEventListener("dragover", activate, true);
    editorHost.addEventListener("dragleave", (event) => {
      if (!isGalleryImageDrag(event)) {
        return;
      }
      if (!(event.relatedTarget instanceof Node) || !editorHost.contains(event.relatedTarget)) {
        panel.removeClass("is-gallery-image-drop-target");
      }
    }, true);
    editorHost.addEventListener("drop", async (event) => {
      if (!isGalleryImageDrag(event)) {
        return;
      }
      event.preventDefault();
      event.stopImmediatePropagation();
      this.boardRootDropController?.reset?.();
      this.clearExternalDropPreview();
      panel.removeClass("is-gallery-image-drop-target");
      try {
        let imageFile = this.getGalleryDraggedImage(event.dataTransfer);
        if (!imageFile) {
          const importedEntries = await this.plugin.resolveDroppedEntriesWithWebImages(event.dataTransfer);
          imageFile = importedEntries.find((entry) => this.plugin.isSupportedImageFile(entry)) || null;
        }
        if (!imageFile) {
          new Notice("No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.");
          return;
        }
        const inserted = isExcalidrawNote
          ? await this.insertImageIntoExcalidraw(imageFile, editorHost, event)
          : await this.insertGalleryImageIntoVaultNote(noteFile, imageFile, event, editorHost);
        if (inserted) {
          new Notice(isExcalidrawNote ? "Imagen agregada a Excalidraw." : `Imagen agregada a ${noteFile.basename}.`);
        }
      } finally {
        this.boardRootDropController?.reset?.();
        this.clearExternalDropPreview();
        panel.removeClass("is-gallery-image-drop-target");
      }
    }, true);
  }

  /* ---- vault_note panel: muestra una nota real del vault con renderer + editor inline ---- */
  renderVaultNotePanel(parent, panelItem) {
    const title = sanitizeTitle(panelItem.title, "Nota del vault");
    const panel = this.createPanel(parent, title);
    panel.addClass("cozy-nest-vault-note-panel");

    const filePath = String(panelItem.filePath || "");
    const abstractFile = filePath ? this.plugin.app.vault.getAbstractFileByPath(filePath) : null;
    const tFile = abstractFile instanceof TFile ? abstractFile : null;

    const openPicker = () => {
      new FileSuggestModal(this.plugin.app, async (chosenFile) => {
        await this.plugin.updatePanel(panelItem.id, { filePath: chosenFile.path });
      }).open();
    };

    if (!tFile) {
      const empty = panel.createDiv({ cls: "cozy-nest-vault-note-picker" });
      empty.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "Esta ventana muestra una nota del vault. Arrastra una nota (.md) dentro del dashboard o elegi una manualmente.",
      });
      const pickBtn = empty.createEl("button", {
        cls: "cozy-nest-inline-button mod-cta",
        text: "Elegir nota",
      });
      pickBtn.addEventListener("click", openPicker);
      return panel;
    }

    // Toolbar compacta: solo chip con la ruta del archivo (clickeable para abrirlo).
    // Las acciones "Abrir" y "Cambiar" ahora viven en el menu ⋮ del panel para no
    // duplicar controles visibles.
    const toolbar = panel.createDiv({ cls: "cozy-nest-vault-note-toolbar" });
    const pathChip = toolbar.createEl("span", {
      cls: "cozy-nest-chip cozy-nest-vault-note-path",
      text: tFile.path,
      attr: { title: "Click para abrir en el editor completo", role: "button", tabindex: "0" },
    });
    pathChip.addEventListener("click", () => {
      void this.plugin.app.workspace.openLinkText(tFile.path, "", false);
    });
    pathChip.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter" || ev.key === " ") {
        ev.preventDefault();
        void this.plugin.app.workspace.openLinkText(tFile.path, "", false);
      }
    });

    if (this.plugin.isSafeMode()) {
      this.renderVaultNoteReadOnly(panel, tFile);
      return panel;
    }

    const editorHost = panel.createDiv({ cls: "cozy-nest-vault-note-editor" });
    this.attachGalleryImageDropToVaultNote(panel, editorHost, tFile);

    // Embedding real: creamos un WorkspaceLeaf desacoplado y montamos un MarkdownView
    // en modo "source" con live-preview. Asi escribis directo en cualquier formato de
    // Obsidian (tablas, callouts, imagenes, dataview, etc.), sin boton "Editar".
    if (!Array.isArray(this.embeddedLeaves)) this.embeddedLeaves = [];

    let embedded = false;
    try {
      if (typeof WorkspaceLeaf === "function") {
        const leaf = new WorkspaceLeaf(this.plugin.app);
        leaf.containerEl.addClass("cozy-nest-embedded-leaf");
        editorHost.appendChild(leaf.containerEl);
        this.embeddedLeaves.push(leaf);

        void (async () => {
          const candidates = await this.getNativeFileViewStateCandidates(tFile);
          let loaded = false;
          let lastError = null;
          for (const candidate of candidates) {
            try {
              await leaf.setViewState({ ...candidate, active: false });
              loaded = true;
              break;
            } catch (error) {
              lastError = error;
            }
          }
          if (!loaded) {
            throw lastError || new Error("No se pudo montar la vista nativa.");
          }
        })()
          .then(() => {
            try {
              // NO disparamos workspace.trigger("resize") para archivos Excalidraw:
              // Excalidraw reacciona al resize forzando un repaint de su canvas,
              // que puede re-disparar file-open y cortar el embedding. Para notas
              // markdown normales el trigger ayuda a que el editor tome su tamaño.
              const isExcalidraw = /\.excalidraw(?:\.md)?$/i.test(tFile.path || "");
              const host = this.contentEl;
              // Usamos el target guardado en render() para tener siempre el valor
              // correcto aunque este .then() resuelva antes del RAF de restoreScroll.
              const targetTop  = this._cozyScrollTarget?.top  ?? (host?.scrollTop  ?? 0);
              const targetLeft = this._cozyScrollTarget?.left ?? (host?.scrollLeft ?? 0);

              if (!isExcalidraw) {
                this.plugin.app.workspace.trigger("resize");
                // CodeMirror llama focus() en el editor al inicializarse, lo que
                // provoca que el browser haga scroll hacia el panel (si esta debajo
                // del viewport). Restauramos despues de que focus() haya ocurrido.
                window.requestAnimationFrame(() => {
                  try {
                    if (host?.isConnected) {
                      host.scrollTop  = targetTop;
                      host.scrollLeft = targetLeft;
                    }
                  } catch (_) {}
                });
              } else {
                // Excalidraw: guardian mas largo porque el canvas puede tardar 1-2s.
                let cancelled = false;
                const cancelHandle = () => { cancelled = true; };
                try { host?.addEventListener("wheel",      cancelHandle, { once: true, passive: true }); } catch (_) {}
                try { host?.addEventListener("touchmove",  cancelHandle, { once: true, passive: true }); } catch (_) {}
                [200, 600, 1400].forEach((delay) => {
                  window.setTimeout(() => {
                    if (cancelled) return;
                    try {
                      if (host?.isConnected) {
                        host.scrollTop  = targetTop;
                        host.scrollLeft = targetLeft;
                      }
                    } catch (_) {}
                  }, delay);
                });
              }
              const editor = leaf?.view?.editor;
              if (editor && typeof editor.refresh === "function") editor.refresh();
            } catch (e) { /* noop */ }
          })
          .catch((err) => {
            console.warn("[cozy-nest] setViewState fallo, uso fallback.", err);
            try { leaf.detach(); } catch (e) { /* noop */ }
            const idx = this.embeddedLeaves.indexOf(leaf);
            if (idx >= 0) this.embeddedLeaves.splice(idx, 1);
            this.buildVaultNoteFallbackEditor(editorHost, tFile);
          });
        embedded = true;
      }
    } catch (err) {
      console.warn("[cozy-nest] No se pudo embeber MarkdownView, uso fallback.", err);
    }

    if (!embedded) {
      this.buildVaultNoteFallbackEditor(editorHost, tFile);
    }

    return panel;
  }

  renderVaultNoteReadOnly(panel, tFile) {
    const safeBox = panel.createDiv({ cls: "cozy-nest-vault-note-safe" });
    safeBox.createSpan({ cls: "cozy-nest-safe-chip is-on", text: "Solo lectura" });
    const preview = safeBox.createDiv({ cls: "cozy-nest-vault-note-preview markdown-rendered" });
    preview.createEl("p", { cls: "cozy-nest-empty-state", text: "Cargando vista segura..." });

    void (async () => {
      try {
        const content = await this.plugin.app.vault.cachedRead(tFile);
        if (!preview.isConnected) {
          return;
        }
        preview.empty();
        await MarkdownRenderer.render(
          this.plugin.app,
          content || this.plugin.t("> Nota vacia."),
          preview,
          tFile.path,
          this,
        );
      } catch (error) {
        if (!preview.isConnected) {
          return;
        }
        preview.empty();
        preview.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: "No pude renderizar esta nota en modo seguro.",
        });
      }
    })();
  }

  /**
   * Fallback: editor "siempre editable" tipo Notion. Textarea con autosave debounced,
   * usado solo si la API de WorkspaceLeaf no esta disponible en esta version de Obsidian.
   */
  buildVaultNoteFallbackEditor(host, tFile) {
    host.addClass("is-fallback-editor");
    host.empty();
    const textarea = host.createEl("textarea", {
      cls: "cozy-nest-vault-note-textarea",
      attr: {
        spellcheck: "true",
        placeholder: "Escribi aqui... se guarda automaticamente.",
      },
    });

    let saveTimer = null;
    let lastSaved = "";
    const save = async () => {
      if (saveTimer) { window.clearTimeout(saveTimer); saveTimer = null; }
      if (textarea.value === lastSaved) return;
      if (!this.plugin.canWriteVault("editar esta nota")) {
        textarea.value = lastSaved;
        return;
      }
      try {
        await this.plugin.app.vault.modify(tFile, textarea.value);
        lastSaved = textarea.value;
      } catch (e) {
        console.warn("[cozy-nest] fallback save fallo:", e);
      }
    };
    const scheduleSave = () => {
      if (saveTimer) window.clearTimeout(saveTimer);
      saveTimer = window.setTimeout(save, 700);
    };

    (async () => {
      try {
        const content = await this.plugin.app.vault.read(tFile);
        textarea.value = content;
        lastSaved = content;
      } catch (e) {
        textarea.value = "";
        lastSaved = "";
      }
    })();

    textarea.addEventListener("input", scheduleSave);
    textarea.addEventListener("blur", save);
    textarea.addEventListener("keydown", (e) => {
      if ((e.ctrlKey || e.metaKey) && (e.key === "s" || e.key === "S")) {
        e.preventDefault();
        void save();
      }
    });
  }

  attachImageFrameReplacement(panel, panelItem) {
    if (!(panel instanceof HTMLElement) || !panelItem?.id) {
      return;
    }

    this.attachDropZone(panel, async (entries) => {
      const imageFile = entries.find((entry) => this.plugin.isSupportedImageFile(entry));
      if (!imageFile) {
        new Notice("Arrastra una imagen del vault para reemplazar esta ventana.");
        return;
      }

      const updates = {
        filePath: imageFile.path,
        title: imageFile.name || imageFile.basename || "Imagen",
      };

      try {
        const url = this.plugin.app.vault.getResourcePath(imageFile);
        const ratio = await this.plugin.readImageAspectRatio(url);
        if (Number.isFinite(ratio) && ratio > 0.1 && ratio < 10) {
          updates.imageAspectRatio = ratio;
        }
      } catch (_) {
        // Si no podemos leer dimensiones, igual reemplazamos la imagen.
      }

      await this.plugin.updatePanel(panelItem.id, updates, { usePushDown: false });
      new Notice(`Imagen reemplazada: ${imageFile.basename || imageFile.name || imageFile.path}`);
    }, {
      hoverClass: "is-drop-target",
      resolveEntries: (dataTransfer) => this.plugin.resolveDroppedEntriesWithWebImages(dataTransfer),
      shouldHandle: (event) => !this.isPanelReorderDrag(event.dataTransfer) && !this.isNotebookReorderDrag(event.dataTransfer),
      emptyNotice: "No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.",
    });
  }

  /* ---- image_frame panel: una sola imagen, sin titulo, respetando aspect-ratio ---- */
  renderImageFramePanel(parent, panelItem) {
    const title = sanitizeTitle(panelItem.title, "Imagen");
    const panel = this.createPanel(parent, title);
    panel.addClass("cozy-nest-image-frame-panel");
    panel.addClass("is-image-frame");
    this.attachImageFrameReplacement(panel, panelItem);

    const aspectRatio = Number.isFinite(Number(panelItem.imageAspectRatio)) && Number(panelItem.imageAspectRatio) > 0
      ? Number(panelItem.imageAspectRatio)
      : 1.7778;
    panel.style.setProperty("--cozy-image-aspect", String(aspectRatio));

    const filePath = String(panelItem.filePath || "");
    const tFile = filePath ? this.plugin.app.vault.getAbstractFileByPath(filePath) : null;

    if (!this.plugin.isSupportedImageFile(tFile)) {
      const fallback = panel.createDiv({ cls: "cozy-nest-image-frame-missing" });
      fallback.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "La imagen ya no existe o fue movida. Arrastra otra imagen para reemplazarla.",
      });
      return panel;
    }

    const url = this.plugin.app.vault.getResourcePath(tFile);
    const figure = panel.createDiv({ cls: "cozy-nest-image-frame-figure" });
    const img = figure.createEl("img", {
      cls: "cozy-nest-image-frame-img",
      attr: {
        src: url,
        alt: tFile.basename || "imagen",
        draggable: "false",
        loading: "lazy",
        decoding: "async",
      },
    });

    // Si el aspect-ratio guardado no esta seteado (panel antiguo), lo leemos
    // ahora y guardamos para que futuros renders sean instantaneos.
    img.addEventListener("load", async () => {
      const w = img.naturalWidth || 0;
      const h = img.naturalHeight || 0;
      if (!w || !h) return;
      const realRatio = w / h;
      if (Math.abs(realRatio - aspectRatio) < 0.01) return;
      panel.style.setProperty("--cozy-image-aspect", String(realRatio));
      // Persistimos el ratio si cambio significativamente (ej. la imagen fue reemplazada)
      if (Math.abs(realRatio - aspectRatio) > 0.02) {
        await this.plugin.updatePanel(panelItem.id, { imageAspectRatio: realRatio });
      }
    });

    // Click abre la imagen en el editor de Obsidian.
    img.addEventListener("click", () => {
      void this.plugin.app.workspace.openLinkText(filePath, "", false);
    });

    return panel;
  }

  /* ---- image_gallery panel: muestra imágenes de una carpeta del vault ---- */
  renderImageGalleryPanel(parent, panelItem) {
    const title = sanitizeTitle(panelItem.title, "Galeria");
    const panel = this.createPanel(parent, title);
    panel.addClass("cozy-nest-image-gallery-panel");

    const folderPath = String(panelItem.folderPath || "");

    const toolbar = panel.createDiv({ cls: "cozy-nest-links-toolbar" });
    const folderLabel = toolbar.createEl("span", {
      cls: "cozy-nest-chip",
      text: folderPath ? folderPath : "(sin carpeta)",
    });
    const pickBtn = this.createInlineButton(toolbar, folderPath ? "Cambiar" : "Elegir carpeta", () => openPicker());

    const gallery = panel.createDiv({ cls: "cozy-nest-image-gallery-grid" });
    gallery.style.cssText = "display:grid;grid-template-columns:repeat(auto-fill,minmax(80px,1fr));gap:4px;overflow:auto;height:calc(100% - 36px);padding:4px;";

    const renderImages = () => {
      gallery.empty();
      if (!folderPath) {
        gallery.createEl("div", {
          cls: "cozy-nest-empty-state",
          text: "Elegi una carpeta con imagenes",
        });
        return;
      }
      const files = this.plugin.app.vault.getFiles()
        .filter((f) => {
          if (!f.path.startsWith(folderPath + "/") && f.path !== folderPath && !f.parent?.path?.startsWith(folderPath)) {
            // Acepta archivos DENTRO de la carpeta (incluye subcarpetas)
            return f.path.startsWith(folderPath + "/") || (folderPath === "" || folderPath === "/");
          }
          return true;
        })
        .filter((f) => /\.(png|jpe?g|webp|gif|svg|bmp)$/i.test(f.path))
        .slice(0, 60);

      if (!files.length) {
        gallery.createEl("div", {
          cls: "cozy-nest-empty-state",
          text: "No hay imagenes en esta carpeta",
        });
        return;
      }

      files.forEach((f) => {
        const cell = gallery.createDiv({ cls: "cozy-nest-image-gallery-cell" });
        cell.style.cssText = "aspect-ratio:1;border-radius:6px;overflow:hidden;background:var(--cozy-calendar-muted);cursor:pointer;border:1px solid var(--cozy-panel-border);";
        const img = cell.createEl("img", {
          attr: {
            src: this.plugin.app.vault.getResourcePath(f),
            alt: f.name,
            loading: "lazy",
            decoding: "async",
          },
        });
        img.style.cssText = "width:100%;height:100%;object-fit:cover;display:block;";
        img.setAttr("draggable", "false");
        cell.setAttr("draggable", "true");
        cell.setAttr("title", `${f.path}\nArrastra para agregarla al tablero o a una nota.`);
        cell.addEventListener("dragstart", (event) => {
          if (!event.dataTransfer) {
            return;
          }
          this.galleryDraggedImagePath = f.path;
          event.dataTransfer.effectAllowed = "copy";
          event.dataTransfer.setData(GALLERY_IMAGE_DRAG_TYPE, f.path);
          event.dataTransfer.setData("text/plain", `![[${f.path}]]`);
          event.dataTransfer.setData("application/json", JSON.stringify({ path: f.path, kind: "image" }));
          try {
            event.dataTransfer.setDragImage(img, Math.round(img.clientWidth / 2), Math.round(img.clientHeight / 2));
          } catch (_) {}
          window.setTimeout(() => cell.addClass("is-dragging"), 0);
        });
        cell.addEventListener("dragend", () => {
          this.galleryDraggedImagePath = "";
          cell.removeClass("is-dragging");
          panel.removeClass("is-gallery-image-drop-target");
        });
        cell.addEventListener("click", () => {
          this.plugin.app.workspace.openLinkText(f.path, "", false);
        });
      });
    };

    const openPicker = () => {
      new FolderSuggestModal(this.plugin.app, async (folder) => {
        panelItem.folderPath = folder.path || "";
        await this.plugin.savePanelFolderPath(panelItem.id, panelItem.folderPath);
        folderLabel.setText(folder.path || "/");
        pickBtn.setText("Cambiar");
        renderImages();
      }).open();
    };

    pickBtn.addEventListener("click", openPicker);

    renderImages();
    return panel;
  }

  /* ---- notes_blocks panel: editor tipo Notion con bloques editables ---- */
  renderNotesBlocksPanel(parent, panelItem) {
    const title = sanitizeTitle(panelItem.title, "Notas (bloques)");
    const panel = this.createPanel(parent, title);
    panel.addClass("cozy-nest-notes-blocks-panel");

    const panelId = panelItem.id;
    const ctx = {
      panelId,
      blocks: Array.isArray(panelItem.blocks) && panelItem.blocks.length > 0
        ? panelItem.blocks.map((b) => ({ ...b }))
        : [{ id: createEntityId("blk"), type: "paragraph", text: "", checked: false, variant: "info" }],
      panelItem,
      panel,
      list: null,
      saveTimer: null,
    };

    const flushSave = () => {
      if (ctx.saveTimer) { window.clearTimeout(ctx.saveTimer); ctx.saveTimer = null; }
      void this.plugin.savePanelBlocks(ctx.panelId, ctx.blocks);
    };
    const scheduleSave = () => {
      if (ctx.saveTimer) window.clearTimeout(ctx.saveTimer);
      ctx.saveTimer = window.setTimeout(flushSave, 400);
    };

    const createEmptyBlock = (type = "paragraph") => ({
      id: createEntityId("blk"),
      type,
      text: "",
      checked: false,
      variant: "info",
    });

    const renderBlock = (block, idx) => {
      const row = ctx.list.createDiv({ cls: "cozy-nest-block" });
      row.setAttr("data-block-id", block.id);

      // Type button (left column)
      const typeBtn = row.createEl("button", { cls: "cozy-nest-block-type-btn", attr: { "aria-label": "Tipo de bloque" } });
      const blockDef = BLOCK_TYPES.find((b) => b.id === block.type) || BLOCK_TYPES[0];
      setIcon(typeBtn, blockDef.icon);
      typeBtn.addEventListener("click", (e) => {
        e.stopPropagation();
        const menu = new Menu();
        BLOCK_TYPES.forEach((bt) => {
          menu.addItem((item) => {
            item.setTitle(this.plugin.t(bt.label));
            item.setIcon(bt.icon);
            item.onClick(() => {
              block.type = bt.id;
              if (bt.id === "divider") block.text = "";
              scheduleSave();
              renderAll();
            });
          });
        });
        menu.showAtMouseEvent(e);
      });

      if (block.type === "divider") {
        row.addClass("cozy-nest-block-divider");
        row.createEl("hr");
        return row;
      }

      // Text area
      let textEl;
      if (block.type === "checklist") {
        const checkRow = row.createDiv({ cls: "cozy-nest-block-check-row" });
        const cb = checkRow.createEl("input", { attr: { type: "checkbox" } });
        cb.checked = Boolean(block.checked);
        cb.addEventListener("change", () => { block.checked = cb.checked; scheduleSave(); });
        textEl = checkRow.createEl("div", {
          cls: `cozy-nest-block-text cozy-nest-block-checklist${block.checked ? " is-checked" : ""}`,
          attr: { contenteditable: "true" },
        });
        row.appendChild(checkRow);
      } else {
        textEl = row.createEl("div", {
          cls: `cozy-nest-block-text cozy-nest-block-${block.type}`,
          attr: { contenteditable: "true", "data-placeholder": blockDef.placeholder },
        });
        if (block.type === "callout") {
          row.addClass(`cozy-nest-block-callout cozy-nest-callout-${block.variant || "info"}`);
        }
      }

      textEl.textContent = block.text || "";
      textEl.addEventListener("input", () => {
        block.text = textEl.textContent || "";
        scheduleSave();
      });
      textEl.addEventListener("keydown", (e) => {
        if (e.key === "Enter" && !e.shiftKey) {
          e.preventDefault();
          const newBlk = createEmptyBlock(block.type === "bullet" || block.type === "numbered" || block.type === "checklist" ? block.type : "paragraph");
          ctx.blocks.splice(ctx.blocks.indexOf(block) + 1, 0, newBlk);
          scheduleSave();
          renderAll(newBlk.id);
        } else if (e.key === "Backspace" && !textEl.textContent && ctx.blocks.length > 1) {
          e.preventDefault();
          const prevIdx = ctx.blocks.indexOf(block) - 1;
          ctx.blocks.splice(ctx.blocks.indexOf(block), 1);
          scheduleSave();
          renderAll(prevIdx >= 0 ? ctx.blocks[prevIdx]?.id : null);
        }
      });

      return row;
    };

    const renderAll = (focusId) => {
      ctx.list.empty();
      ctx.blocks.forEach((block, idx) => renderBlock(block, idx));
      // Add block button
      const addBtn = ctx.list.createEl("button", {
        cls: "cozy-nest-blocks-add-btn",
        attr: { "aria-label": "Agregar bloque" },
      });
      setIcon(addBtn, "plus");
      addBtn.createEl("span", { text: "Agregar bloque" });
      addBtn.addEventListener("click", (e) => {
        const menu = new Menu();
        BLOCK_TYPES.forEach((bt) => {
          menu.addItem((item) => {
            item.setTitle(this.plugin.t(bt.label));
            item.setIcon(bt.icon);
            item.onClick(() => {
              const newBlk = createEmptyBlock(bt.id);
              ctx.blocks.push(newBlk);
              scheduleSave();
              renderAll(newBlk.id);
            });
          });
        });
        menu.showAtMouseEvent(e);
      });
      // Restore focus
      if (focusId) {
        const target = ctx.list.querySelector(`[data-block-id="${focusId}"] .cozy-nest-block-text`);
        if (target instanceof HTMLElement) {
          window.setTimeout(() => {
            target.focus();
            const sel = window.getSelection();
            const range = document.createRange();
            range.selectNodeContents(target);
            range.collapse(false);
            sel?.removeAllRanges();
            sel?.addRange(range);
          }, 30);
        }
      }
    };

    ctx.list = panel.createDiv({ cls: "cozy-nest-blocks-list" });
    renderAll();
    return panel;
  }

  /* ---- cozy_grid panel: grid de bloques estilo handoff (CozyBlocks engine) ---- */
  renderCozyGridPanel(parent, panelItem) {
    const title = sanitizeTitle(panelItem.title, "Grid de bloques");
    const panel = this.createPanel(parent, title);
    panel.addClass("cozy-nest-cozy-grid-panel");

    const body = panel.createDiv({ cls: "cozy-nest-cozy-grid-body" });
    body.style.cssText = "overflow:auto;height:100%;padding:8px 12px 12px;";

    const grid = body.createDiv({ cls: "cozy-dash-grid" });

    // Bloques guardados
    const blocks = Array.isArray(panelItem.blocks) ? panelItem.blocks : [];

    const renderBlock = (cfg) => {
      const blockEl = grid.createDiv({ cls: "cozy-block" });
      blockEl.dataset.id = cfg.id;
      blockEl.dataset.blockType = cfg.type || "md";
      blockEl.style.setProperty("--bw", String(cfg.w || 2));
      blockEl.style.setProperty("--bh", String(cfg.h || 2));
      if (cfg.color) blockEl.style.setProperty("--cozy-panel-custom-bg", cfg.color);

      // Config adicional desde cfg.config (path, folder, note, source, links)
      const extra = cfg.config || {};
      Object.entries(extra).forEach(([k, v]) => {
        blockEl.dataset[k] = typeof v === "string" ? v : JSON.stringify(v);
      });

      blockEl.innerHTML = `
        <span class="cozy-block__grip"></span>
        <button class="cozy-block__dot" aria-label="color"></button>
        <div class="cozy-block__title">${cfg.title || cfg.type || ""}</div>
        <div class="cozy-block__body"></div>
        <span class="cozy-block__resize"></span>
      `;

      // Renderer del tipo
      if (window.CozyBlockRenderers && typeof window.CozyBlockRenderers[cfg.type] === "function") {
        Promise.resolve(window.CozyBlockRenderers[cfg.type](blockEl, { app: this.plugin.app })).catch(console.error);
      }
      return blockEl;
    };

    blocks.forEach(renderBlock);

    // Botón para agregar nuevo bloque
    const BLOCK_TYPES_GRID = [
      { id: "md", label: "Nota markdown" },
      { id: "pomodoro", label: "Pomodoro" },
      { id: "gallery", label: "Galería de imágenes" },
      { id: "embed", label: "Embed de nota" },
      { id: "kanban", label: "Kanban" },
      { id: "links", label: "Links" },
    ];
    const addBtn = body.createEl("button", {
      cls: "cozy-nest-blocks-add-btn",
      text: "+ Agregar bloque",
    });
    addBtn.addEventListener("click", (e) => {
      const menu = new Menu();
      BLOCK_TYPES_GRID.forEach(({ id, label }) => {
        menu.addItem((item) =>
          item.setTitle(this.plugin.t(label)).onClick(async () => {
            const newBlock = {
              id: `blk-${Date.now()}`,
              type: id,
              w: 2,
              h: 2,
              title: label,
              color: "",
              config: {},
            };
            panelItem.blocks = [...(panelItem.blocks || []), newBlock];
            await this.plugin.savePanelBlocks(panelItem.id, panelItem.blocks);
            const blockEl = renderBlock(newBlock);
            // Re-attach CozyBlocks to the new block
            if (window.CozyBlocks && typeof window.CozyBlocks.attach === "function") {
              window.CozyBlocks.attach(blockEl);
            }
          }),
        );
      });
      menu.showAtMouseEvent(e);
    });

    // Inicializar CozyBlocks engine si está disponible
    if (window.CozyBlocks && typeof window.CozyBlocks.init === "function") {
      window.CozyBlocks.init(grid, {
        onChange: async (patch) => {
          const existing = panelItem.blocks || [];
          const idx = existing.findIndex((b) => b.id === patch.id);
          if (idx >= 0) {
            existing[idx] = { ...existing[idx], ...patch };
          } else {
            existing.push(patch);
          }
          panelItem.blocks = existing;
          await this.plugin.savePanelBlocks(panelItem.id, panelItem.blocks);
        },
      });
    }

    return panel;
  }

  layoutGraphSnapshot(nodes, width, height) {
    const maxDegree = Math.max(...nodes.map((node) => node.degree || 1), 1);
    const centerX = width / 2;
    const centerY = height / 2;
    const radiusLimit = Math.max(80, Math.min(width, height) * 0.42);

    return nodes.map((node, index) => {
      const angle = (index / Math.max(nodes.length, 1)) * Math.PI * 2 + (node.degree || 0) * 0.18;
      const ring = Math.floor(index / 7);
      const radius = Math.min(radiusLimit, 78 + ring * 56 + ((maxDegree - node.degree) / maxDegree) * 18);
      return {
        ...node,
        radius: clamp(9 + (node.degree / maxDegree) * 10, 9, 20),
        x: clamp(centerX + Math.cos(angle) * radius, 28, width - 28),
        y: clamp(centerY + Math.sin(angle) * radius * 0.76, 24, height - 32),
      };
    });
  }

  isNotionBasesDatabaseFile(file) {
    if (!(file instanceof TFile) || file.extension !== "md") return false;
    try {
      const frontmatter = this.plugin.app.metadataCache?.getFileCache?.(file)?.frontmatter;
      if (frontmatter?.["notion-bases"] === true) return true;
    } catch (_) {}
    const notionPlugin = this.plugin.app.plugins?.plugins?.["notion-bases"];
    const configuredName = String(notionPlugin?.settings?.databaseFileName || "_database.md");
    return file.name === configuredName;
  }

  isTaskNotesBaseFile(file) {
    if (!(file instanceof TFile) || file.extension !== "base") return false;
    const taskNotesPlugin = this.plugin.app.plugins?.plugins?.tasknotes;
    const mappings = Object.values(taskNotesPlugin?.settings?.commandFileMapping || {})
      .map((path) => normalizePath(String(path || "")))
      .filter(Boolean);
    return mappings.includes(normalizePath(file.path))
      || /(?:^|\/)TaskNotes\/Views\//iu.test(file.path)
      || Boolean(taskNotesPlugin);
  }

  resolvePluginIntegrationFile(panelItem) {
    const explicitPath = String(panelItem?.filePath || "");
    const explicitFile = explicitPath ? this.plugin.app.vault.getAbstractFileByPath(explicitPath) : null;
    if (explicitFile instanceof TFile) return explicitFile;

    if (panelItem?.type === "tasknotes") {
      const taskNotesPlugin = this.plugin.app.plugins?.plugins?.tasknotes;
      const preferredPath = normalizePath(String(
        taskNotesPlugin?.settings?.commandFileMapping?.["open-tasks-view"]
        || "TaskNotes/Views/tasks-default.base",
      ));
      const preferredFile = this.plugin.app.vault.getAbstractFileByPath(preferredPath);
      if (preferredFile instanceof TFile) return preferredFile;
      return this.plugin.app.vault.getFiles()
        .filter((file) => this.isTaskNotesBaseFile(file))
        .sort((left, right) => {
          const leftMain = /tasks-default\.base$/iu.test(left.path) ? 0 : 1;
          const rightMain = /tasks-default\.base$/iu.test(right.path) ? 0 : 1;
          return leftMain - rightMain || left.path.localeCompare(right.path, LOCALE);
        })[0] || null;
    }

    if (panelItem?.type === "notion_bases") {
      return this.plugin.app.vault.getMarkdownFiles()
        .filter((file) => this.isNotionBasesDatabaseFile(file))
        .sort((left, right) => left.path.localeCompare(right.path, LOCALE))[0] || null;
    }

    return null;
  }

  async openPluginIntegrationFile(type, file) {
    if (!(file instanceof TFile)) return;
    if (type === "notion_bases") {
      const notionPlugin = this.plugin.app.plugins?.plugins?.["notion-bases"];
      if (notionPlugin && typeof notionPlugin.openDatabaseInLeaf === "function") {
        const leaf = this.plugin.app.workspace.getLeaf("tab");
        await notionPlugin.openDatabaseInLeaf(leaf, file);
        return;
      }
    }
    await this.plugin.app.workspace.getLeaf("tab").openFile(file);
  }

  renderPluginIntegrationPanel(parent, panelItem) {
    const isTaskNotes = panelItem.type === "tasknotes";
    const pluginId = isTaskNotes ? "tasknotes" : "notion-bases";
    const label = isTaskNotes ? "TaskNotes" : "Notion Bases";
    const panel = this.createPanel(parent, sanitizeTitle(panelItem.title, label));
    panel.addClass("cozy-nest-plugin-integration-panel", `is-${panelItem.type}`);

    const activePlugin = this.plugin.app.plugins?.plugins?.[pluginId];
    if (!activePlugin) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: `${label} no esta activo. Activalo en Plugins de la comunidad y recarga esta ventana.`,
      });
      return panel;
    }

    const file = this.resolvePluginIntegrationFile(panelItem);
    if (!(file instanceof TFile)) {
      panel.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: isTaskNotes
          ? "No encontre una vista .base de TaskNotes. Abri TaskNotes una vez para crear sus vistas predeterminadas."
          : "Todavia no hay una base de Notion Bases. Crea o abre una y despues arrastra su _database.md al tablero.",
      });
      const openButton = panel.createEl("button", {
        cls: "cozy-nest-inline-button mod-cta",
        text: isTaskNotes ? "Abrir TaskNotes" : "Abrir Notion Bases",
      });
      openButton.addEventListener("click", () => {
        void this.plugin.app.commands.executeCommandById(
          isTaskNotes ? "tasknotes:open-tasks-view" : "notion-bases:open-database",
        );
      });
      return panel;
    }

    const toolbar = panel.createDiv({ cls: "cozy-nest-plugin-integration-toolbar" });
    const pathChip = toolbar.createEl("button", {
      cls: "cozy-nest-chip cozy-nest-plugin-integration-path",
      text: file.path,
      attr: { type: "button", title: "Abrir aparte" },
    });
    pathChip.addEventListener("click", () => {
      void this.openPluginIntegrationFile(panelItem.type, file);
    });

    const host = panel.createDiv({ cls: "cozy-nest-plugin-integration-host" });
    const viewStates = isTaskNotes
      ? null
      : [{ type: "notion-bases-view", state: { dbFilePath: file.path } }];
    void this.mountNativeFileView(host, file, {
      leafClass: `cozy-nest-plugin-leaf is-${panelItem.type}`,
      viewStates,
    }).then((loaded) => {
      if (!loaded && host.isConnected) {
        host.empty();
        host.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: `No pude montar ${label} dentro del dashboard. Usa Abrir aparte desde el menu de la ventana.`,
        });
      }
    });
    return panel;
  }

  renderTaskNotesPanel(parent) {
    const panel = this.createPanel(parent, "Tasks");
    panel.addClass("cozy-nest-task-panel");
    // El "+" se mudo al menu ⋮ del panel (ver getPanelMenuActions).

    const list = panel.createDiv({ cls: "cozy-nest-task-board" });
    list.createEl("p", {
      cls: "cozy-nest-empty-state",
      text: "Cargando tasks...",
    });

    const requestId = (this.taskBoardRequestId || 0) + 1;
    this.taskBoardRequestId = requestId;

    this.plugin
      .getTaskBoardItems(100)
      .then((tasks) => {
        if (this.taskBoardRequestId !== requestId || !list.isConnected) {
          return;
        }

        list.empty();

        if (!tasks.length) {
          list.createEl("p", {
            cls: "cozy-nest-empty-state",
            text: "Todavia no veo tasks abiertas. Usa el + para crear la primera.",
          });
          return;
        }

        tasks.forEach((task) => {
          const note = list.createDiv({ cls: "cozy-nest-task-note" });
          note.toggleClass("is-completed", Boolean(task.checked));
          const row = note.createDiv({ cls: "cozy-nest-task-row" });

          const checkbox = row.createEl("input", {
            cls: "cozy-nest-task-checkbox",
            attr: { type: "checkbox", "aria-label": `Marcar ${task.title || task.text}` },
          });
          checkbox.checked = Boolean(task.checked);
          checkbox.addEventListener("change", async () => {
            const previousChecked = Boolean(task.checked);
            const nextChecked = Boolean(checkbox.checked);
            checkbox.disabled = true;
            task.checked = nextChecked;
            note.toggleClass("is-completed", nextChecked);
            try {
              await this.plugin.toggleTask(task, nextChecked);
            } catch (error) {
              task.checked = previousChecked;
              checkbox.checked = previousChecked;
              note.toggleClass("is-completed", previousChecked);
              new Notice("No pude actualizar esa tarea.");
            } finally {
              checkbox.disabled = false;
            }
          });

          const meta = row.createDiv({ cls: "cozy-nest-task-meta" });
          const openTask = meta.createEl("button", { cls: "cozy-nest-task-open" });
          openTask.addEventListener("click", async () => {
            await this.plugin.openTaskFile(task);
          });
          openTask.createEl("strong", { text: task.title || task.text });
        });
      })
      .catch(() => {
        if (this.taskBoardRequestId !== requestId || !list.isConnected) {
          return;
        }

        list.empty();
        list.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: "No pude cargar las tasks del vault en este momento.",
        });
      });
    return panel;
  }

  renderDecorationLayer(frame) {
    if (!this.plugin.settings.decorations.length && !this.dashboardEditMode) {
      return;
    }

    const layer = frame.createDiv({
      cls: `cozy-nest-decoration-layer${this.dashboardEditMode ? " is-editing" : ""}`,
    });

    this.plugin.settings.decorations.forEach((item) => {
      const definition = getDecorationDefinition(item.type);
      const decoration = layer.createDiv({ cls: "cozy-nest-decoration-item" });
      decoration.style.setProperty("--deco-x", `${item.x}%`);
      decoration.style.setProperty("--deco-y", `${item.y}%`);
      decoration.style.setProperty("--deco-scale", String(item.scale || 1));
      decoration.style.setProperty("--deco-rotation", `${item.rotation || 0}deg`);
      decoration.style.setProperty("--deco-width", `${definition.width}px`);
      decoration.style.setProperty("--deco-height", `${definition.height}px`);

      const image = decoration.createEl("img", {
        cls: "cozy-nest-decoration-image",
        attr: { alt: definition.label, draggable: "false" },
      });
      image.src = this.plugin.getDecorationAssetUrl(item.type);

      if (!this.dashboardEditMode) {
        return;
      }

      const removeButton = decoration.createEl("button", {
        cls: "cozy-nest-decoration-remove",
        text: "x",
        attr: { "aria-label": `Quitar ${definition.label}` },
      });
      removeButton.addEventListener("click", async (event) => {
        event.stopPropagation();
        await this.plugin.removeDecoration(item.id);
      });

      decoration.addEventListener("pointerdown", (event) => {
        if (event.target instanceof HTMLElement && event.target.closest(".cozy-nest-decoration-remove")) {
          return;
        }

        event.preventDefault();
        event.stopPropagation();
        const rect = layer.getBoundingClientRect();
        const startX = item.x;
        const startY = item.y;
        const pointerX = event.clientX;
        const pointerY = event.clientY;
        decoration.addClass("is-dragging");

        const handleMove = (moveEvent) => {
          const nextX = clamp(startX + ((moveEvent.clientX - pointerX) / Math.max(rect.width, 1)) * 100, 2, 98);
          const nextY = clamp(startY + ((moveEvent.clientY - pointerY) / Math.max(rect.height, 1)) * 100, 4, 96);
          decoration.style.setProperty("--deco-x", `${nextX}%`);
          decoration.style.setProperty("--deco-y", `${nextY}%`);
          this.pendingDecorationPosition = { id: item.id, x: nextX, y: nextY };
        };

        const handleUp = async () => {
          window.removeEventListener("pointermove", handleMove);
          window.removeEventListener("pointerup", handleUp);
          decoration.removeClass("is-dragging");
          if (this.pendingDecorationPosition?.id === item.id) {
            await this.plugin.updateDecoration(item.id, {
              x: this.pendingDecorationPosition.x,
              y: this.pendingDecorationPosition.y,
            });
            this.pendingDecorationPosition = null;
          }
        };

        window.addEventListener("pointermove", handleMove);
        window.addEventListener("pointerup", handleUp, { once: true });
      });
    });
  }

  renderTaskBoard(parent, todayJournalExists, petSummary) {
    const panel = this.createPanel(parent, "Pizarra", "Checkboxes reales de Obsidian para marcar y abrir lo pendiente sin salir del dashboard.");
    panel.addClass("cozy-nest-task-panel");
    const helper = panel.createDiv({ cls: "cozy-nest-helper-card" });
    const helperMedia = helper.createDiv({ cls: "cozy-nest-helper-media" });
    const helperBubble = helper.createDiv({ cls: "cozy-nest-helper-bubble" });
    helperBubble.setText("Buscando tareas...");

    const petUrl = this.plugin.getPetGifUrl();
    if (petUrl) {
      const image = helperMedia.createEl("img", {
        cls: "cozy-nest-helper-gif",
        attr: { alt: this.plugin.settings.petName },
      });
      image.src = petUrl;
      image.addEventListener("error", () => {
        helperMedia.empty();
        helperMedia.addClass("is-fallback");
        helperMedia.innerHTML = this.plugin.getPetSvg();
      });
    } else {
      helperMedia.addClass("is-fallback");
      helperMedia.innerHTML = this.plugin.getPetSvg();
    }

    const list = panel.createDiv({ cls: "cozy-nest-task-board" });
    list.createEl("p", {
      cls: "cozy-nest-empty-state",
      text: "Cargando tareas...",
    });

    const requestId = (this.taskBoardRequestId || 0) + 1;
    this.taskBoardRequestId = requestId;

    this.plugin
      .getTaskBoardItems(100)
      .then((tasks) => {
        if (this.taskBoardRequestId !== requestId || !list.isConnected) {
          return;
        }

        helperBubble.setText(this.plugin.getPetReminder(tasks, todayJournalExists, petSummary));
        list.empty();

        if (!tasks.length) {
          list.createEl("p", {
            cls: "cozy-nest-empty-state",
            text: "No encontré tareas pendientes con checkbox en tus notas.",
          });
          return;
        }

        tasks.forEach((task) => {
          const note = list.createDiv({ cls: "cozy-nest-task-note" });
          note.toggleClass("is-completed", Boolean(task.checked));
          const row = note.createDiv({ cls: "cozy-nest-task-row" });

          const checkbox = row.createEl("input", {
            cls: "cozy-nest-task-checkbox",
            attr: { type: "checkbox", "aria-label": `Marcar ${task.text}` },
          });
          checkbox.checked = task.checked;
          checkbox.addEventListener("change", async () => {
            const previousChecked = Boolean(task.checked);
            const nextChecked = Boolean(checkbox.checked);
            checkbox.disabled = true;
            task.checked = nextChecked;
            note.toggleClass("is-completed", nextChecked);
            try {
              await this.plugin.toggleTask(task, nextChecked);
            } catch (error) {
              task.checked = previousChecked;
              checkbox.checked = previousChecked;
              note.toggleClass("is-completed", previousChecked);
              new Notice("No pude actualizar esa tarea.");
            } finally {
              checkbox.disabled = false;
            }
          });

          const meta = row.createDiv({ cls: "cozy-nest-task-meta" });
          const openTask = meta.createEl("button", { cls: "cozy-nest-task-open" });
          openTask.addEventListener("click", async () => {
            await this.plugin.openTaskFile(task);
          });
          openTask.createEl("strong", { text: task.text });
          openTask.createEl("span", {
            cls: "cozy-nest-task-file",
            text: `${task.folderLabel} • ${task.fileBasename}`,
          });

          note.createEl("div", {
            cls: "cozy-nest-task-line",
            text: `Línea ${task.lineNumber + 1}`,
          });
        });
      })
      .catch(() => {
        if (this.taskBoardRequestId !== requestId || !list.isConnected) {
          return;
        }

        helperBubble.setText(`${this.plugin.settings.petName} no pudo leer las tareas ahora mismo.`);
        list.empty();
        list.createEl("p", {
          cls: "cozy-nest-empty-state",
          text: "No pude cargar las tareas del vault en este momento.",
        });
      });
  }

  renderPet(parent, petSummary) {
    const panel = this.createPanel(parent, "Mascota", "Consejos rapidos para usar mejor tu dashboard.");
    panel.addClass("cozy-nest-pet-panel");
    const stage = panel.createDiv({ cls: "cozy-nest-pet-stage" });
    stage.createEl("div", { cls: "cozy-nest-pet-bubble", text: petSummary.message });
    const illustration = stage.createDiv({ cls: "cozy-nest-pet-illustration" });
    const petUrl = this.plugin.getPetGifUrl();
    if (petUrl) {
      const image = illustration.createEl("img", {
        cls: "cozy-nest-pet-image",
        attr: { alt: this.plugin.settings.petName },
      });
      image.src = petUrl;
      image.addEventListener("error", () => {
        illustration.empty();
        illustration.innerHTML = this.plugin.getPetSvg();
      });
    } else {
      illustration.innerHTML = this.plugin.getPetSvg();
    }

    const petMeta = panel.createDiv({ cls: "cozy-nest-pet-meta" });
    petMeta.createEl("strong", { cls: "cozy-nest-pet-name", text: this.plugin.settings.petName });
    petMeta.createEl("span", { cls: "cozy-nest-pet-role", text: "Tips de uso" });

    const tip = panel.createEl("p", {
      cls: "cozy-nest-pet-tip",
      text: this.plugin.getPetTip(1),
    });
    tip.setAttr("aria-label", "Consejo extra de la mascota");
    return panel;
  }

  renderCustomization(parent) {
    const panel = this.createPanel(parent, "Personalizacion");
    const templatesSection = this.createCustomizationSection(panel, "Templates", true);
    const themeList = templatesSection.createDiv({ cls: "cozy-nest-theme-list" });
    const availableThemePacks = this.plugin.getAvailableThemePacks();

    availableThemePacks.forEach((pack) => {
      const button = themeList.createEl("button", {
        cls: `cozy-nest-theme-button${this.plugin.settings.themePackId === pack.id ? " is-active" : ""}`,
      });
      button.setAttr("title", pack.description || pack.label);
      button.addEventListener("click", async () => {
        this.plugin.settings.themePackId = pack.id;
        await this.plugin.savePluginSettings();
      });

      const swatches = button.createDiv({ cls: "cozy-nest-theme-swatches" });
      (pack.previewSwatches || []).slice(0, 4).forEach((swatch) => {
        const dot = swatches.createSpan({ cls: "cozy-nest-theme-dot" });
        dot.style.backgroundColor = swatch;
      });

      const copy = button.createDiv({ cls: "cozy-nest-theme-copy" });
      copy.createEl("strong", { text: pack.label });
    });
    if (!availableThemePacks.length) {
      themeList.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "No se encontraron templates visuales. Usa Recargar templates; NestBoard mostrara la carpeta exacta que necesita revision.",
      });
    }

    // Bloque "Paleta base" removido: cada theme pack ya define su propio preset
    // (themePreset) y sus tokens de color. Mantener la elección aquí era redundante
    // y el usuario no veía cambios reales al alternar porque los themes sobrescriben
    // esos tokens. El dropdown sigue disponible en Ajustes → Preset visual para
    // compatibilidad con settings guardados.

    const windowSection = this.createCustomizationSection(panel, "Ventanas", false);
    windowSection.createEl("div", { cls: "cozy-nest-kicker", text: "Color y transparencia" });
    const panelStyleControls = windowSection.createDiv({ cls: "cozy-nest-bg-controls cozy-nest-panel-style-controls" });
    const panelColorRow = panelStyleControls.createDiv({ cls: "cozy-nest-bg-row" });
    panelColorRow.createEl("label", { text: "Color general", cls: "cozy-nest-bg-label" });
    const globalPanelColor = normalizeOptionalColorHex(this.plugin.settings.globalPanelColor);
    const globalPanelColorPicker = panelColorRow.createEl("input", {
      attr: { type: "color", value: globalPanelColor || "#ffffff", "aria-label": "Color general de ventanas" },
      cls: "cozy-nest-bg-color",
    });
    const globalPanelColorText = panelColorRow.createEl("input", {
      attr: {
        type: "text",
        value: globalPanelColor,
        placeholder: "theme",
        "aria-label": "Color general de ventanas en hexadecimal",
      },
      cls: "cozy-nest-link-input cozy-nest-panel-color-text",
    });
    const saveGlobalPanelColor = async (value) => {
      const normalized = normalizeOptionalColorHex(value);
      this.plugin.settings.globalPanelColor = normalized;
      globalPanelColorText.value = normalized;
      if (normalized) {
        globalPanelColorPicker.value = normalizeColorHex(normalized, "#ffffff");
      }
      await this.plugin.savePluginSettings();
    };
    globalPanelColorPicker.addEventListener("change", async () => {
      await saveGlobalPanelColor(globalPanelColorPicker.value);
    });
    globalPanelColorText.addEventListener("change", async () => {
      await saveGlobalPanelColor(globalPanelColorText.value);
    });
    const clearGlobalPanelColor = panelColorRow.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Seguir theme",
    });
    clearGlobalPanelColor.addEventListener("click", async () => {
      globalPanelColorText.value = "";
      globalPanelColorPicker.value = "#ffffff";
      this.plugin.settings.globalPanelColor = "";
      await this.plugin.savePluginSettings();
    });

    const panelOpacityRow = panelStyleControls.createDiv({ cls: "cozy-nest-bg-row cozy-nest-opacity-row" });
    panelOpacityRow.createEl("label", { text: "Opacidad general", cls: "cozy-nest-bg-label" });
    const globalPanelOpacity = normalizePanelOpacityPercent(this.plugin.settings.globalPanelOpacity, DEFAULT_SETTINGS.globalPanelOpacity);
    let pendingGlobalPanelOpacity = globalPanelOpacity;
    let globalPanelOpacitySaveTimer = null;
    const saveGlobalPanelOpacitySoon = () => {
      if (globalPanelOpacitySaveTimer) {
        window.clearTimeout(globalPanelOpacitySaveTimer);
      }
      globalPanelOpacitySaveTimer = window.setTimeout(() => {
        globalPanelOpacitySaveTimer = null;
        void this.plugin.savePluginSettings({ silent: true });
      }, 180);
    };
    const globalPanelOpacitySlider = panelOpacityRow.createEl("input", {
      attr: {
        type: "range",
        min: "15",
        max: "100",
        step: "5",
        value: String(globalPanelOpacity),
        "aria-label": "Opacidad general de ventanas",
      },
      cls: "cozy-nest-bg-angle cozy-nest-opacity-slider",
    });
    const globalPanelOpacityLabel = panelOpacityRow.createEl("span", {
      cls: "cozy-nest-bg-angle-value cozy-nest-opacity-value",
      text: `${globalPanelOpacity}%`,
    });
    globalPanelOpacitySlider.addEventListener("input", () => {
      pendingGlobalPanelOpacity = normalizePanelOpacityPercent(globalPanelOpacitySlider.value, globalPanelOpacity);
      this.plugin.settings.globalPanelOpacity = pendingGlobalPanelOpacity;
      globalPanelOpacityLabel.setText(`${pendingGlobalPanelOpacity}%`);
      this.plugin.previewPanelBackgrounds({ globalPanelOpacity: pendingGlobalPanelOpacity });
      saveGlobalPanelOpacitySoon();
    });
    globalPanelOpacitySlider.addEventListener("change", async () => {
      if (globalPanelOpacitySaveTimer) {
        window.clearTimeout(globalPanelOpacitySaveTimer);
        globalPanelOpacitySaveTimer = null;
      }
      this.plugin.settings.globalPanelOpacity = normalizePanelOpacityPercent(globalPanelOpacitySlider.value, DEFAULT_SETTINGS.globalPanelOpacity);
      await this.plugin.savePluginSettings({ silent: true });
    });
    const resetGlobalPanelStyle = panelOpacityRow.createEl("button", {
      cls: "cozy-nest-inline-button",
      text: "Reset",
    });
    resetGlobalPanelStyle.addEventListener("click", async () => {
      this.plugin.settings.globalPanelColor = DEFAULT_SETTINGS.globalPanelColor;
      this.plugin.settings.globalPanelOpacity = DEFAULT_SETTINGS.globalPanelOpacity;
      globalPanelOpacitySlider.value = String(DEFAULT_SETTINGS.globalPanelOpacity);
      globalPanelOpacityLabel.setText(`${DEFAULT_SETTINGS.globalPanelOpacity}%`);
      this.plugin.previewPanelBackgrounds();
      await this.plugin.savePluginSettings({ silent: true });
    });

    const notesSection = this.createCustomizationSection(panel, "Notas", false);
    notesSection.createEl("div", { cls: "cozy-nest-kicker", text: "Fondo de notas embebidas" });
    this.renderPresetButtons(notesSection,
      [{ id: "panel", label: "Color del panel" }, { id: "default", label: "Original" }],
      this.plugin.settings.embeddedNoteBackground,
      async (value) => {
        this.plugin.settings.embeddedNoteBackground = value;
        await this.plugin.savePluginSettings();
      }
    );

    // === Fondo del tablero ===
    // Permite elegir entre: auto (hereda del theme pack activo), imagen del vault,
    // color pleno, o gradiente entre dos colores con angulo configurable.
    const boardSection = this.createCustomizationSection(panel, "Tablero", false);
    boardSection.createEl("div", { cls: "cozy-nest-kicker", text: "Fondo del tablero" });
    const BACKGROUND_MODES = [
      { id: "auto", label: "Auto" },
      { id: "image", label: "Imagen" },
      { id: "color", label: "Color" },
      { id: "gradient", label: "Gradiente" },
    ];
    const currentMode = this.plugin.settings.boardBackgroundMode || "auto";
    this.renderPresetButtons(boardSection, BACKGROUND_MODES, currentMode, async (value) => {
      this.plugin.settings.boardBackgroundMode = value;
      await this.plugin.savePluginSettings();
    });

    // Controles contextuales segun el modo elegido.
    const bgControls = boardSection.createDiv({ cls: "cozy-nest-bg-controls" });
    if (currentMode === "color" || currentMode === "gradient") {
      const row1 = bgControls.createDiv({ cls: "cozy-nest-bg-row" });
      row1.createEl("label", { text: currentMode === "gradient" ? "Color inicial" : "Color", cls: "cozy-nest-bg-label" });
      const color1 = row1.createEl("input", { attr: { type: "color" }, cls: "cozy-nest-bg-color" });
      color1.value = this.plugin.settings.boardBackgroundColor1 || "#f5e8cf";
      color1.addEventListener("input", async (ev) => {
        const v = ev.target.value;
        this.plugin.settings.boardBackgroundColor1 = normalizeColorHex(v, "#f5e8cf");
        await this.plugin.savePluginSettings();
      });
    }
    if (currentMode === "gradient") {
      const row2 = bgControls.createDiv({ cls: "cozy-nest-bg-row" });
      row2.createEl("label", { text: "Color final", cls: "cozy-nest-bg-label" });
      const color2 = row2.createEl("input", { attr: { type: "color" }, cls: "cozy-nest-bg-color" });
      color2.value = this.plugin.settings.boardBackgroundColor2 || "#d78a55";
      color2.addEventListener("input", async (ev) => {
        const v = ev.target.value;
        this.plugin.settings.boardBackgroundColor2 = normalizeColorHex(v, "#d78a55");
        await this.plugin.savePluginSettings();
      });

      const row3 = bgControls.createDiv({ cls: "cozy-nest-bg-row" });
      row3.createEl("label", { text: "Angulo", cls: "cozy-nest-bg-label" });
      const angle = row3.createEl("input", {
        attr: { type: "range", min: "0", max: "360", step: "5" },
        cls: "cozy-nest-bg-angle",
      });
      angle.value = String(this.plugin.settings.boardBackgroundGradientAngle ?? 135);
      const angleLabel = row3.createEl("span", { text: `${angle.value}°`, cls: "cozy-nest-bg-angle-value" });
      angle.addEventListener("input", async (ev) => {
        const v = Number(ev.target.value);
        angleLabel.setText(`${v}°`);
        this.plugin.settings.boardBackgroundGradientAngle = clamp(v, 0, 360);
        await this.plugin.savePluginSettings();
      });
    }
    if (currentMode === "image") {
      const note = bgControls.createEl("p", { cls: "cozy-nest-empty-state" });
      note.setText("Arrastra una imagen al tablero en modo edicion para usarla, o configura la ruta en Ajustes.");
    }
    if (currentMode === "auto") {
      const note = bgControls.createEl("p", { cls: "cozy-nest-empty-state" });
      note.setText("Usa el fondo que defina el theme activo (si no trae, usa el color del tablero).");
    }

    const toolsSection = this.createCustomizationSection(panel, "Herramientas", false);
    const toggles = toolsSection.createDiv({ cls: "cozy-nest-toggle-list" });
    this.createInlineButton(toggles, "Recargar templates", async () => {
      await this.plugin.reloadThemePacks({ forceRoot: true, notify: true });
      this.plugin.refreshViews();
    });
    this.createInlineButton(toggles, "Abrir ajustes", () => this.plugin.openSettings(), true);

    toolsSection.createEl("p", {
      cls: "cozy-nest-empty-state",
      text: "En ajustes puedes cambiar nombre del dashboard, carpetas, plantillas, semana inicial, nombre de la mascota y grupos. Los packs nuevos aparecen al recargarlos.",
    });
    return panel;
  }
}

class NestBoardSettingTab extends PluginSettingTab {
  constructor(app, plugin) {
    super(app, plugin);
    this.plugin = plugin;
  }

  display() {
    const { containerEl } = this;
    containerEl.empty();
    containerEl.createEl("h2", { text: "NestBoard" });
    containerEl.createEl("p", {
      text: "Ajustes principales para las acciones, el look del dashboard y la organización de carpetas.",
    });

    new Setting(containerEl)
      .setName("Idioma")
      .setDesc("Cambia toda la interfaz de NestBoard.")
      .addDropdown((dropdown) => {
        LANGUAGE_OPTIONS.forEach((option) => dropdown.addOption(option.id, option.label));
        dropdown.setValue(this.plugin.getLanguage()).onChange(async (value) => {
          await this.plugin.setLanguage(value);
          this.display();
          this.plugin.refreshViews();
        });
      });

    new Setting(containerEl)
      .setName("Modo seguro")
      .setDesc("Bloquea acciones que crean, mueven o editan notas. El dashboard sigue pudiendo visualizar todo.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.isSafeMode()).onChange(async (value) => {
          this.plugin.settings.safeMode = Boolean(value);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Titulo del dashboard")
      .setDesc("Texto principal que aparece arriba de la vista.")
      .addText((text) =>
        text.setPlaceholder("Nook & Nest").setValue(this.plugin.settings.dashboardTitle).onChange(async (value) => {
          this.plugin.settings.dashboardTitle = sanitizeTitle(value, DEFAULT_SETTINGS.dashboardTitle);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Subtitulo")
      .setDesc("Pequeña bajada debajo del título.")
      .addTextArea((text) => {
        text.setValue(this.plugin.settings.subtitle).onChange(async (value) => {
          this.plugin.settings.subtitle = value.trim() || DEFAULT_SETTINGS.subtitle;
          await this.plugin.savePluginSettings();
        });
        text.inputEl.rows = 3;
      });

    new Setting(containerEl)
      .setName("Imagen del encabezado")
      .setDesc("Ruta opcional dentro del vault. También podés arrastrar una imagen directo sobre el título.")
      .addText((text) =>
        text.setPlaceholder("Assets/banner.png").setValue(this.plugin.settings.heroImagePath).onChange(async (value) => {
          this.plugin.settings.heroImagePath = String(value || "").trim() ? normalizePath(String(value).trim()) : "";
          await this.plugin.savePluginSettings();
        }),
      )
      .addButton((button) =>
        button.setButtonText("Limpiar").onClick(async () => {
          await this.plugin.clearHeroBackground();
        }),
      );

    new Setting(containerEl)
      .setName("Imagen de fondo general")
      .setDesc("Ruta opcional dentro del vault. Tambien puedes arrastrar una imagen al fondo del dashboard y moverla desde los espacios vacios.")
      .addText((text) =>
        text.setPlaceholder("Assets/fondo-dashboard.png").setValue(this.plugin.settings.boardBackgroundImagePath).onChange(async (value) => {
          this.plugin.settings.boardBackgroundImagePath = String(value || "").trim()
            ? normalizePath(String(value).trim())
            : "";
          await this.plugin.savePluginSettings();
        }),
      )
      .addButton((button) =>
        button.setButtonText("Limpiar").onClick(async () => {
          await this.plugin.clearBoardBackground();
        }),
      );

    new Setting(containerEl)
      .setName("Carpeta de notas")
      .setDesc("Destino por defecto para las notas nuevas.")
      .addText((text) =>
        text.setPlaceholder("Notas").setValue(this.plugin.settings.notesFolder).onChange(async (value) => {
          this.plugin.settings.notesFolder = normalizeFolderPath(value, DEFAULT_SETTINGS.notesFolder);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Carpeta de journals")
      .setDesc("Se usarán subcarpetas por año dentro de esta ruta.")
      .addText((text) =>
        text.setPlaceholder("Journal").setValue(this.plugin.settings.journalFolder).onChange(async (value) => {
          this.plugin.settings.journalFolder = normalizeFolderPath(value, DEFAULT_SETTINGS.journalFolder);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Carpeta de tasks")
      .setDesc("Notas que queres tratar como tareas con mas contexto.")
      .addText((text) =>
        text.setPlaceholder("Tareas").setValue(this.plugin.settings.taskFolder).onChange(async (value) => {
          this.plugin.settings.taskFolder = normalizeFolderPath(value, DEFAULT_SETTINGS.taskFolder);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Raíz de cuadernos")
      .setDesc("Opcional. Si la completás, solo se detectan cuadernos dentro de esa carpeta.")
      .addText((text) =>
        text.setPlaceholder("Dejar vacío para todo el vault").setValue(this.plugin.settings.groupRootFolder).onChange(async (value) => {
          this.plugin.settings.groupRootFolder = normalizeFolderPath(value, DEFAULT_SETTINGS.groupRootFolder);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Botones personalizados")
      .setDesc("Formato avanzado opcional: Titulo | tipo | forma | destino. Igual podés crearlos más fácil desde el botón + del dashboard.")
      .addTextArea((text) => {
        text.setValue(formatCustomLinks(this.plugin.settings.customLinks)).onChange(async (value) => {
          this.plugin.settings.customLinks = normalizeCustomLinks(value);
          await this.plugin.savePluginSettings();
        });
        text.inputEl.rows = 6;
      });

    new Setting(containerEl)
      .setName("Ancho de paneles")
      .setDesc("Podés cambiarlos arrastrando los separadores del dashboard. Este botón vuelve al tamaño base.")
      .addButton((button) =>
        button.setButtonText("Restablecer").onClick(async () => {
          this.plugin.settings.leftPanelWidth = DEFAULT_SETTINGS.leftPanelWidth;
          this.plugin.settings.rightPanelWidth = DEFAULT_SETTINGS.rightPanelWidth;
          this.plugin.settings.panelColumns = DEFAULT_PANEL_COLUMNS.map((item) => ({ ...item }));
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Ventanas del tablero")
      .setDesc("Puedes agregar, quitar, mover y redimensionar ventanas desde el dashboard. Este boton recompone el layout base.")
      .addButton((button) =>
        button.setButtonText("Resetear ventanas").onClick(async () => {
          this.plugin.settings.panelLayout = DEFAULT_PANEL_LAYOUT.map((item) => ({ ...item }));
          this.plugin.settings.panelColumns = DEFAULT_PANEL_COLUMNS.map((item) => ({ ...item }));
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Reset seguro del plugin")
      .setDesc("Vuelve NestBoard a la configuracion inicial. No borra ni edita notas del vault.")
      .addButton((button) =>
        button.setButtonText("Restablecer NestBoard").onClick(async () => {
          await this.plugin.resetPluginSettingsToDefaults();
          this.display();
        }),
      );

    new Setting(containerEl)
      .setName("Orden de cuadernos")
      .setDesc("Se guarda el orden que armes arrastrando cuadernos en el dashboard.")
      .addButton((button) =>
        button.setButtonText("Resetear orden").onClick(async () => {
          this.plugin.settings.notebookOrder = [];
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Semana empieza el lunes")
      .setDesc("Cambia el orden de encabezados en el calendario.")
      .addToggle((toggle) =>
        toggle.setValue(this.plugin.settings.calendarStartsMonday).onChange(async (value) => {
          this.plugin.settings.calendarStartsMonday = value;
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Template visual")
      .setDesc("Pack visual con assets, tokens y estructura exportable para el dashboard.")
      .addDropdown((dropdown) => {
        const availableThemePacks = this.plugin.getAvailableThemePacks();
        if (!availableThemePacks.length) {
          dropdown.addOption("", "No se encontraron templates");
          dropdown.setDisabled(true);
        }
        availableThemePacks.forEach((pack) => dropdown.addOption(pack.id, pack.label));
        dropdown.setValue(this.plugin.settings.themePackId).onChange(async (value) => {
          this.plugin.settings.themePackId = normalizeVisibleThemePackId(value, DEFAULT_SETTINGS.themePackId);
          await this.plugin.savePluginSettings();
        });
      })
      .addButton((button) =>
        button.setButtonText("Recargar").onClick(async () => {
          await this.plugin.reloadThemePacks({ forceRoot: true, notify: true });
          this.display();
          this.plugin.refreshViews();
        }),
      );

    new Setting(containerEl)
      .setName("Preset visual")
      .setDesc("Paleta base para el dashboard. Puedes combinarla con el template visual activo.")
      .addDropdown((dropdown) => {
        THEME_PRESETS.forEach((preset) => dropdown.addOption(preset.id, preset.label));
        dropdown.setValue(this.plugin.settings.themePreset).onChange(async (value) => {
          this.plugin.settings.themePreset = isThemePreset(value) ? value : DEFAULT_SETTINGS.themePreset;
          await this.plugin.savePluginSettings();
        });
      });

    new Setting(containerEl)
      .setName("Color general de ventanas")
      .setDesc("Dejalo vacio para que las ventanas sigan el color del theme. Cada ventana puede sobrescribirlo desde Editar ventana.")
      .addText((text) => {
        text.setPlaceholder("Seguir theme")
          .setValue(this.plugin.settings.globalPanelColor || "")
          .onChange(async (value) => {
            const normalized = normalizeOptionalColorHex(value);
            if (String(value || "").trim() && !normalized) {
              return;
            }
            this.plugin.settings.globalPanelColor = normalized;
            await this.plugin.savePluginSettings();
          });
      })
      .addButton((button) =>
        button.setButtonText("Seguir theme").onClick(async () => {
          this.plugin.settings.globalPanelColor = "";
          await this.plugin.savePluginSettings();
          this.display();
        }),
      );

    new Setting(containerEl)
      .setName("Opacidad general de ventanas")
      .setDesc("Las ventanas usan este valor salvo que tengan una opacidad propia.")
      .addSlider((slider) => {
        slider.setLimits(15, 100, 5)
          .setValue(normalizePanelOpacityPercent(this.plugin.settings.globalPanelOpacity, DEFAULT_SETTINGS.globalPanelOpacity));
        if (typeof slider.setDynamicTooltip === "function") {
          slider.setDynamicTooltip();
        }
        slider.onChange(async (value) => {
          this.plugin.settings.globalPanelOpacity = normalizePanelOpacityPercent(value, DEFAULT_SETTINGS.globalPanelOpacity);
          await this.plugin.savePluginSettings();
        });
      });

    new Setting(containerEl)
      .setName("Color de notas")
      .setDesc("Hex del papel para notas markdown normales.")
      .addText((text) =>
        text.setPlaceholder(DEFAULT_NOTE_KIND_COLORS.note).setValue(this.plugin.settings.noteKindColors.note).onChange(async (value) => {
          this.plugin.settings.noteKindColors.note = normalizeColorHex(value, DEFAULT_NOTE_KIND_COLORS.note);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Color de canvas")
      .setDesc("Hex del papel para archivos .canvas.")
      .addText((text) =>
        text.setPlaceholder(DEFAULT_NOTE_KIND_COLORS.canvas).setValue(this.plugin.settings.noteKindColors.canvas).onChange(async (value) => {
          this.plugin.settings.noteKindColors.canvas = normalizeColorHex(value, DEFAULT_NOTE_KIND_COLORS.canvas);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Color de Excalidraw")
      .setDesc("Hex del papel para notas Excalidraw.")
      .addText((text) =>
        text.setPlaceholder(DEFAULT_NOTE_KIND_COLORS.excalidraw).setValue(this.plugin.settings.noteKindColors.excalidraw).onChange(async (value) => {
          this.plugin.settings.noteKindColors.excalidraw = normalizeColorHex(value, DEFAULT_NOTE_KIND_COLORS.excalidraw);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Nombre de la mascota")
      .setDesc("Texto mostrado junto a la mascota de consejos.")
      .addText((text) =>
        text.setPlaceholder("Mochi").setValue(this.plugin.settings.petName).onChange(async (value) => {
          this.plugin.settings.petName = sanitizeTitle(value, DEFAULT_SETTINGS.petName);
          await this.plugin.savePluginSettings();
        }),
      );

    new Setting(containerEl)
      .setName("Plantilla de nota")
      .setDesc("Podés usar {{title}} y {{date}}.")
      .addTextArea((text) => {
        text.setValue(this.plugin.settings.noteTemplate).onChange(async (value) => {
          this.plugin.settings.noteTemplate = value || DEFAULT_SETTINGS.noteTemplate;
          await this.plugin.savePluginSettings();
        });
        text.inputEl.rows = 6;
      });

    new Setting(containerEl)
      .setName("Plantilla de journal")
      .setDesc("Podés usar {{date}}.")
      .addTextArea((text) => {
        text.setValue(this.plugin.settings.journalTemplate).onChange(async (value) => {
          this.plugin.settings.journalTemplate = value || DEFAULT_SETTINGS.journalTemplate;
          await this.plugin.savePluginSettings();
        });
        text.inputEl.rows = 7;
      });

    new Setting(containerEl)
      .setName("Plantilla de task")
      .setDesc("Podés usar {{title}} y {{date}}.")
      .addTextArea((text) => {
        text.setValue(this.plugin.settings.taskTemplate).onChange(async (value) => {
          this.plugin.settings.taskTemplate = value || DEFAULT_SETTINGS.taskTemplate;
          await this.plugin.savePluginSettings();
        });
        text.inputEl.rows = 10;
      });

    const groupsHint = containerEl.createEl("p", {
      cls: "cozy-nest-settings-hint",
      text: "Cada carpeta de grupo se convierte en un cuaderno. Si definís una raíz, se usan sus subcarpetas directas; si no, se toman las carpetas del nivel principal del vault excepto journal y ocultas.",
    });

    this.plugin.translateElement(containerEl);
  }
}

class NestBoardPlugin extends Plugin {
  async loadBlocksScript() {
    try {
      const blocksPath = normalizePath(this.manifest.dir + "/blocks.js");
      const src = await this.app.vault.adapter.read(blocksPath);
      // eslint-disable-next-line no-new-func
      new Function(src)();
    } catch (err) {
      console.warn("[NestBoard] blocks.js no cargado:", err);
    }
  }

  async onload() {
    await this.loadPluginSettings();
    if (this.applyLanguageContentDefaults(this.getLanguage())) {
      await this.saveData(this.settings);
    }
    activeNestBoardPlugin = this;
    await this.reloadThemePacks();
    this.recentOpenedPaths = [];
    this.quickDraftSaveTimers = new Map();
    this.canvasImageScanTimers = new Set();
    this.canvasImageDropProbeCache = new WeakMap();
    this.lastCanvasImageDrop = { key: "", at: 0 };
    await this.loadBlocksScript();
    this.registerView(VIEW_TYPE, (leaf) => new NestBoardView(leaf, this));
    this.ribbonIconEl = this.addRibbonIcon("home", this.t("Abrir NestBoard"), async () => {
      await this.activateDashboard();
    });
    this.addCommand({
      id: "open-cozy-dashboard",
      name: this.t("Abrir NestBoard"),
      callback: async () => {
        await this.activateDashboard();
      },
    });
    this.addCommand({
      id: "create-cozy-note",
      name: this.t("Crear nota desde NestBoard"),
      callback: async () => {
        await this.createNoteWithPrompt();
      },
    });
    this.addCommand({
      id: "open-todays-journal",
      name: this.t("Abrir journal de hoy desde NestBoard"),
      callback: async () => {
        await this.openOrCreateJournal(new Date());
      },
    });
    this.registerEvent(this.app.vault.on("create", (file) => this.handleVaultChange(file)));
    this.registerEvent(this.app.vault.on("delete", (file) => this.handleVaultChange(file)));
    this.registerEvent(this.app.vault.on("rename", (file, oldPath) => this.handleVaultRename(file, oldPath)));
    this.registerEvent(this.app.vault.on("modify", (file) => {
      this.handleVaultChange(file);
      if (file instanceof TFile && file.extension === "canvas") {
        this.scheduleOpenCanvasImageScaling();
      }
    }));
    this.registerEvent(this.app.workspace.on("file-open", (file) => {
      this.handleFileOpen(file);
      if (file instanceof TFile && file.extension === "canvas") {
        this.scheduleOpenCanvasImageScaling();
      }
    }));
    this.registerEvent(this.app.workspace.on("layout-change", () => this.scheduleOpenCanvasImageScaling()));
    this.registerDomEvent(document, "pointerdown", (event) => {
      const target = event.target instanceof Element ? event.target : null;
      if (
        target?.closest?.(".cozy-nest-canvas-native-host")
        && target.closest?.(".canvas-node, .canvas-node-resizer, .canvas-selection")
      ) {
        // Se ejecuta solo dentro del Canvas embebido para preparar el contenido
        // de imagen sin alterar los Canvas que el usuario abre en pestanas normales.
        this.prepareOpenCanvasImageNodes();
      }
    }, true);
    this.registerDomEvent(document, "dragover", (event) => {
      this.handleManagedCanvasImageDragOver(event);
    }, true);
    this.registerDomEvent(document, "drop", (event) => {
      void this.handleManagedCanvasImageDrop(event);
    }, true);
    this.registerDomEvent(document, "dragend", () => {
      this.clearAllDashboardDropPreviews();
    }, true);
    this.scheduleOpenCanvasImageScaling();
    this.addSettingTab(new NestBoardSettingTab(this.app, this));
  }

  async onunload() {
    await this.flushQuickDraftSaves();
    if (this.canvasImageScanTimers instanceof Set) {
      this.canvasImageScanTimers.forEach((timer) => window.clearTimeout(timer));
      this.canvasImageScanTimers.clear();
    }
    this.app.workspace.detachLeavesOfType(VIEW_TYPE);
    if (activeNestBoardPlugin === this) {
      activeNestBoardPlugin = null;
    }
  }

  async loadPluginSettings() {
    const storedSettings = await this.loadData();
    this.settings = normalizeSettings(storedSettings);
    const storedProfiles = Array.isArray(storedSettings?.dashboardProfiles)
      ? storedSettings.dashboardProfiles
      : [];
    const hasLegacyAmbientLights = Object.prototype.hasOwnProperty.call(storedSettings || {}, "showAmbientLights")
      || storedProfiles.some((profile) => Object.prototype.hasOwnProperty.call(profile?.snapshot || {}, "showAmbientLights"));
    if (hasLegacyAmbientLights) {
      await this.saveData(this.settings);
    }
    this.taskBoardCache = null;
    this.taskBoardPromise = null;
  }

  async resetPluginSettingsToDefaults() {
    const confirmed = window.confirm(this.t(
      "Restablecer NestBoard?\n\nEsto solo borra la configuracion del plugin: ventanas, dashboards guardados, estilos y ajustes. No borra ni modifica notas del vault.",
    ));
    if (!confirmed) {
      new Notice("Reset cancelado. No se modifico nada.");
      return;
    }

    const currentLanguage = normalizeLanguage(this.settings?.language, DEFAULT_SETTINGS.language);
    this.settings = normalizeSettings({
      ...cloneDefaultSettings(),
      language: currentLanguage,
      safeMode: true,
    });
    this.recentOpenedPaths = [];
    await this.savePluginSettings();
    new Notice("Dashboard restablecido. Tus notas no fueron modificadas.");
  }

  isSafeMode() {
    return this.settings?.safeMode !== false;
  }

  canWriteVault(actionLabel = "modificar el vault") {
    if (!this.isSafeMode()) {
      return true;
    }
    new Notice(this.t(`Modo seguro activo: no voy a ${this.t(actionLabel)}. Desactivalo en ajustes si queres permitir escrituras.`));
    return false;
  }

  getDashboardVaultFiles() {
    if (Array.isArray(this.vaultFileIndexCache)) {
      return this.vaultFileIndexCache;
    }
    this.vaultFileIndexCache = this.app.vault
      .getFiles()
      .filter((file) => file instanceof TFile && !String(file.path || "").startsWith("."))
      .sort((left, right) => right.stat.mtime - left.stat.mtime || left.path.localeCompare(right.path, LOCALE));
    return this.vaultFileIndexCache;
  }

  invalidateVaultIndex() {
    this.vaultFileIndexCache = null;
    this.vaultOverviewCache = null;
  }

  searchVaultFiles(query, limit = 10) {
    const safeLimit = clamp(Number(limit) || 10, 1, 40);
    const files = this.getDashboardVaultFiles();
    const needle = String(query || "").trim().toLowerCase();
    if (!needle) {
      return files.slice(0, safeLimit);
    }

    return files
      .map((file) => {
        const name = String(file.basename || file.name || "").toLowerCase();
        const path = String(file.path || "").toLowerCase();
        const extension = String(file.extension || "").toLowerCase();
        let score = 0;
        if (name === needle) score += 100;
        if (name.startsWith(needle)) score += 60;
        if (name.includes(needle)) score += 36;
        if (path.includes(needle)) score += 18;
        if (extension === needle.replace(/^\./u, "")) score += 16;
        return score > 0 ? { file, score } : null;
      })
      .filter(Boolean)
      .sort((left, right) => right.score - left.score || right.file.stat.mtime - left.file.stat.mtime)
      .slice(0, safeLimit)
      .map((item) => item.file);
  }

  getVaultOverview(notebooks = this.getNotebookGroups()) {
    const cacheKey = notebooks.map((notebook) => `${notebook.folder}:${notebook.noteCount}:${notebook.latestModified || 0}`).join("|");
    if (this.vaultOverviewCache?.key === cacheKey) {
      return this.vaultOverviewCache.value;
    }
    const files = this.getDashboardVaultFiles();
    const folders = this.app.vault
      .getAllLoadedFiles()
      .filter((file) => file instanceof TFolder && file.path && !String(file.path).startsWith("."));
    const imageCount = files.filter((file) => this.isSupportedImageFile(file)).length;
    const markdownCount = files.filter((file) => file.extension === "md").length;
    const canvasCount = files.filter((file) => file.extension === "canvas").length;
    const activeNotebooks = [...notebooks]
      .sort((left, right) => (right.latestModified || 0) - (left.latestModified || 0) || (right.noteCount || 0) - (left.noteCount || 0));
    const overview = {
      fileCount: files.length,
      folderCount: folders.length,
      markdownCount,
      canvasCount,
      imageCount,
      notebookCount: notebooks.length,
      recentFiles: files.slice(0, 12),
      activeNotebooks,
    };
    this.vaultOverviewCache = { key: cacheKey, value: overview };
    return overview;
  }

  getDashboardProfiles() {
    return Array.isArray(this.settings?.dashboardProfiles) ? this.settings.dashboardProfiles : [];
  }

  getActiveDashboardProfile() {
    return this.getDashboardProfiles().find((profile) => profile.id === this.settings.activeDashboardProfileId) || null;
  }

  syncActiveDashboardProfileSnapshot() {
    const profiles = normalizeDashboardProfiles(this.settings.dashboardProfiles);
    const activeId = String(this.settings.activeDashboardProfileId || "").trim();
    if (!activeId) {
      this.settings.dashboardProfiles = profiles;
      this.settings.activeDashboardProfileId = "";
      return;
    }
    const activeIndex = profiles.findIndex((profile) => profile.id === activeId);
    if (activeIndex < 0) {
      this.settings.dashboardProfiles = profiles;
      this.settings.activeDashboardProfileId = "";
      return;
    }
    profiles[activeIndex] = {
      ...profiles[activeIndex],
      snapshot: extractDashboardSnapshot(this.settings),
    };
    this.settings.dashboardProfiles = profiles;
  }

  async promptAndSaveDashboardProfile() {
    const suggestedLabel = this.getActiveDashboardProfile()?.label || this.settings.dashboardTitle || DASHBOARD_PROFILE_FALLBACK_LABEL;
    const label = await new Promise((resolve) => {
      new TextPromptModal(this.app, {
        title: "Guardar dashboard",
        description: "Guarda este estado completo del tablero con un nombre. Si escribes uno existente, se actualiza.",
        placeholder: "Colegio",
        value: suggestedLabel,
        confirmLabel: "Guardar",
        resolve,
      }).open();
    });
    if (label === null) {
      return;
    }

    const cleanLabel = sanitizeTitle(label, suggestedLabel).slice(0, 48);
    const profiles = normalizeDashboardProfiles(this.settings.dashboardProfiles);
    const snapshot = extractDashboardSnapshot(this.settings);
    const existingIndex = profiles.findIndex((profile) => slugify(profile.label) === slugify(cleanLabel));
    if (existingIndex >= 0) {
      const existing = profiles[existingIndex];
      profiles[existingIndex] = {
        ...existing,
        label: cleanLabel,
        snapshot,
      };
      this.settings.dashboardProfiles = profiles;
      this.settings.activeDashboardProfileId = existing.id;
      await this.savePluginSettings();
      new Notice(`Dashboard actualizado: ${cleanLabel}`);
      return;
    }

    const profileId = createDashboardProfileId(cleanLabel, profiles.map((profile) => profile.id));
    profiles.push({
      id: profileId,
      label: cleanLabel,
      snapshot,
    });
    this.settings.dashboardProfiles = profiles;
    this.settings.activeDashboardProfileId = profileId;
    await this.savePluginSettings();
    new Notice(`Dashboard guardado: ${cleanLabel}`);
  }

  async promptAndRenameDashboardProfile(profileId) {
    const profiles = normalizeDashboardProfiles(this.settings.dashboardProfiles);
    const profile = profiles.find((item) => item.id === String(profileId || "").trim());
    if (!profile) {
      new Notice("No encontre ese tablero guardado.");
      return;
    }

    const label = await new Promise((resolve) => {
      new TextPromptModal(this.app, {
        title: "Renombrar tablero",
        description: "Cambia el nombre del tablero guardado. No modifica las ventanas ni el layout.",
        placeholder: "Trabajo",
        value: profile.label,
        confirmLabel: "Renombrar",
        resolve,
      }).open();
    });
    if (label === null) {
      return;
    }

    const cleanLabel = sanitizeTitle(label, profile.label).slice(0, 48);
    if (!cleanLabel || cleanLabel === profile.label) {
      return;
    }
    const duplicate = profiles.some((item) => item.id !== profile.id && slugify(item.label) === slugify(cleanLabel));
    if (duplicate) {
      new Notice("Ya existe otro tablero con ese nombre.");
      return;
    }

    this.settings.dashboardProfiles = profiles.map((item) => (
      item.id === profile.id ? { ...item, label: cleanLabel } : item
    ));
    await this.savePluginSettings();
    new Notice(`Tablero renombrado: ${cleanLabel}`);
  }

  async activateDashboardProfile(profileId) {
    const profiles = normalizeDashboardProfiles(this.settings.dashboardProfiles);
    const profile = profiles.find((item) => item.id === String(profileId || "").trim());
    if (!profile) {
      new Notice("No encontré ese dashboard guardado.");
      return;
    }
    this.settings = normalizeSettings({
      ...extractDashboardSnapshot(profile.snapshot),
      dashboardProfiles: profiles,
      activeDashboardProfileId: profile.id,
    });
    await this.savePluginSettings();
    new Notice(`Dashboard activo: ${profile.label}`);
  }

  async reloadThemePacks(options = {}) {
    await this.resolvePluginResourceRoot({ force: options?.forceRoot === true });
    this.themePacks = await this.discoverThemePacks();
    this.themePackMap = new Map(this.themePacks.map((pack) => [pack.id, pack]));
    if (!this.themePackMap.has(this.settings.themePackId)) {
      const fallbackPack = this.themePackMap.get(getDefaultThemePackId()) || this.themePacks[0];
      this.settings.themePackId = fallbackPack ? fallbackPack.id : getDefaultThemePackId();
    }
    if (options?.notify === true) {
      if (this.themePacks.length) {
        new Notice(`${this.themePacks.length} templates visuales cargados.`);
      } else {
        const root = this.pluginResourceRoot || this.getPluginResourcePath();
        new Notice(`No encontre templates en ${root}/themes. Revisa que cada carpeta incluya theme.json.`);
      }
    }
    return this.themePacks;
  }

  async discoverThemePacks() {
    const pluginRoot = await this.resolvePluginResourceRoot();
    const packs = new Map(
      BUILTIN_THEME_PACKS
        .map((pack) => normalizeThemePack(pack, { basePath: pluginRoot }))
        .filter((pack) => !HIDDEN_THEME_PACK_IDS.has(pack.id))
        .map((pack) => [pack.id, pack]),
    );
    const themesRoot = this.getPluginResourcePath("themes");

    const errors = [];
    try {
      const listing = await this.app.vault.adapter.list(themesRoot);
      for (const folderPath of listing?.folders || []) {
        const folderName = folderPath.split("/").filter(Boolean).pop() || "";
        if (HIDDEN_THEME_PACK_FOLDERS.has(folderName)) {
          continue;
        }
        const manifestPath = resolveRelativePath(folderPath, "theme.json");
        try {
          const rawManifest = await this.app.vault.adapter.read(manifestPath);
          const parsedManifest = JSON.parse(rawManifest);
          const pack = normalizeThemePack(parsedManifest, {
            basePath: folderPath,
            idFallback: folderName || getDefaultThemePackId(),
          });
          if (HIDDEN_THEME_PACK_IDS.has(pack.id)) {
            continue;
          }
          packs.set(pack.id, pack);
        } catch (error) {
          errors.push({ path: manifestPath, error });
          console.warn(`[${this.manifest.id}] No pude cargar el theme pack en ${manifestPath}`, error);
        }
      }
    } catch (error) {
      errors.push({ path: themesRoot, error });
      console.warn(`[${this.manifest.id}] No pude listar la carpeta de theme packs`, error);
    }

    const discovered = [...packs.values()].sort((left, right) => left.label.localeCompare(right.label, LOCALE));
    this.lastThemeDiscovery = {
      root: pluginRoot,
      themesRoot,
      loaded: discovered.length,
      errors,
      at: Date.now(),
    };
    return discovered;
  }

  async savePluginSettings(options = {}) {
    this.settings = normalizeSettings(this.settings);
    this.syncActiveDashboardProfileSnapshot();
    await this.saveData(this.settings);
    this.invalidateTaskBoard();
    this.invalidateVaultIndex();
    if (!options?.silent) {
      this.refreshViews();
    }
  }

  async savePanelBlocks(panelId, blocks) {
    const panel = this.settings.panelLayout.find((p) => p.id === panelId);
    if (panel) {
      panel.blocks = Array.isArray(blocks) ? blocks : [];
      await this.savePluginSettings({ silent: true });
    }
  }

  async savePanelFilePath(panelId, filePath) {
    const panel = this.settings.panelLayout.find((p) => p.id === panelId);
    if (panel) {
      panel.filePath = String(filePath || "");
      await this.savePluginSettings({ silent: true });
    }
  }

  async savePanelFolderPath(panelId, folderPath) {
    const panel = this.settings.panelLayout.find((p) => p.id === panelId);
    if (panel) {
      panel.folderPath = String(folderPath || "");
      await this.savePluginSettings({ silent: true });
    }
  }

  async savePanelWebUrl(panelId, webUrl) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "browser");
    if (panel) {
      panel.webUrl = normalizeBrowserUrl(webUrl);
      await this.savePluginSettings({ silent: true });
    }
  }

  openTimerPanelModal(panelId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "timer");
    if (!panel) return;
    new TimerPanelModal(this.app, this, panel).open();
  }

  async setTimerPanelStyle(panelId, style) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "timer");
    if (!panel) return;
    const nextStyle = normalizeTimerStyle(style);
    if (normalizeTimerStyle(panel.timerStyle) === nextStyle) return;
    panel.timerStyle = nextStyle;
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(panelId, { contentChanged: true });
  }

  async toggleTimerPanelMode(panelId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "timer");
    if (!panel) return;
    if (panel.timerStatus === "running" && panel.timerTaskPath) {
      await this.stopTaskNotesTime(panel.timerTaskPath);
    }
    panel.timerMode = normalizeTimerMode(panel.timerMode) === "countdown" ? "stopwatch" : "countdown";
    panel.timerStatus = "idle";
    panel.timerStartedAt = 0;
    panel.timerElapsedSeconds = 0;
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(panelId, { contentChanged: true });
  }

  getTaskNotesPlugin() {
    return this.app?.plugins?.getPlugin?.("tasknotes")
      || this.app?.plugins?.plugins?.tasknotes
      || null;
  }

  async getTaskNotesApi() {
    const taskNotes = this.getTaskNotesPlugin();
    const api = taskNotes?.api || null;
    if (!api) return null;
    try {
      if (api.lifecycle?.isReady?.() === false && typeof api.lifecycle?.ready === "function") {
        await api.lifecycle.ready();
      }
    } catch (_) {}
    return api;
  }

  async getTaskNotesTasks() {
    const api = await this.getTaskNotesApi();
    let tasks = [];
    try {
      tasks = typeof api?.tasks?.list === "function" ? await api.tasks.list() : [];
    } catch (error) {
      console.warn("[cozy-nest] No se pudieron leer las tareas de TaskNotes.", error);
      tasks = [];
    }
    if (!Array.isArray(tasks)) return [];
    return tasks
      .map((task) => {
        const path = String(task?.path || task?.file?.path || task?.id || "").trim();
        if (!path) return null;
        const title = String(task?.title || task?.name || task?.file?.basename || path.split("/").pop()?.replace(/\.md$/iu, "") || path);
        const status = String(task?.status || "").toLowerCase();
        return {
          path,
          title,
          completed: Boolean(task?.completed) || ["done", "completed", "complete", "cancelled", "canceled"].includes(status),
          archived: Boolean(task?.archived),
        };
      })
      .filter((task) => task && !task.archived)
      .sort((left, right) => {
        if (left.completed !== right.completed) return left.completed ? 1 : -1;
        return left.title.localeCompare(right.title, this.getLocale());
      })
      .slice(0, 500);
  }

  getTimerPanelSnapshot(panel) {
    const status = normalizeTimerStatus(panel?.timerStatus);
    const mode = normalizeTimerMode(panel?.timerMode);
    const durationSeconds = normalizeTimerDurationMinutes(panel?.timerDurationMinutes) * 60;
    const storedElapsed = normalizeTimerElapsedSeconds(panel?.timerElapsedSeconds);
    const startedAt = Number(panel?.timerStartedAt) || 0;
    const liveElapsed = status === "running" && startedAt > 0
      ? storedElapsed + Math.max(0, Math.floor((Date.now() - startedAt) / 1000))
      : storedElapsed;
    const elapsedSeconds = Math.max(0, liveElapsed);
    const displaySeconds = mode === "countdown"
      ? Math.max(0, durationSeconds - elapsedSeconds)
      : elapsedSeconds;
    const progress = durationSeconds > 0
      ? clamp(elapsedSeconds / durationSeconds, 0, 1)
      : 0;
    const completedNow = mode === "countdown" && status === "running" && elapsedSeconds >= durationSeconds;
    const statusLabel = status === "running"
      ? "En marcha"
      : status === "paused"
        ? "En pausa"
        : status === "completed"
          ? "Completado"
          : "Listo";
    return {
      status,
      mode,
      durationSeconds,
      elapsedSeconds,
      displaySeconds,
      progress,
      completedNow,
      statusLabel,
    };
  }

  async isTaskNotesTimeActive(taskPath) {
    const api = await this.getTaskNotesApi();
    if (typeof api?.time?.active !== "function") return false;
    try {
      const raw = await api.time.active();
      const entries = Array.isArray(raw)
        ? raw
        : Array.isArray(raw?.entries)
          ? raw.entries
          : Array.isArray(raw?.sessions)
            ? raw.sessions
            : [];
      return entries.some((entry) => {
        const path = String(entry?.taskPath || entry?.task?.path || entry?.path || entry?.taskId || "");
        return path === taskPath;
      });
    } catch (_) {
      return false;
    }
  }

  async startTaskNotesTime(taskPath) {
    const path = String(taskPath || "").trim();
    if (!path) return false;
    const api = await this.getTaskNotesApi();
    if (typeof api?.time?.start !== "function") return false;
    if (await this.isTaskNotesTimeActive(path)) return true;
    await api.time.start(path);
    return true;
  }

  async stopTaskNotesTime(taskPath) {
    const path = String(taskPath || "").trim();
    if (!path) return false;
    const api = await this.getTaskNotesApi();
    if (typeof api?.time?.stop !== "function") return false;
    try {
      await api.time.stop(path);
      return true;
    } catch (error) {
      console.warn(`[cozy-nest] No se pudo detener el tiempo de TaskNotes para ${path}.`, error);
      return false;
    }
  }

  async completeTaskNotesTask(taskPath) {
    const path = String(taskPath || "").trim();
    if (!path) return false;
    const api = await this.getTaskNotesApi();
    if (typeof api?.tasks?.complete !== "function") return false;
    try {
      await api.tasks.complete(path);
      return true;
    } catch (error) {
      console.warn(`[cozy-nest] No se pudo completar la tarea de TaskNotes ${path}.`, error);
      return false;
    }
  }

  async startTimerPanel(panelId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "timer");
    if (!panel || panel.timerStatus === "running") return;
    if (panel.timerStatus === "completed") {
      panel.timerElapsedSeconds = 0;
    }
    if (panel.timerTaskPath) {
      try {
        const linked = await this.startTaskNotesTime(panel.timerTaskPath);
        if (!linked) new Notice("TaskNotes no esta disponible. El reloj seguira funcionando de forma local.");
      } catch (error) {
        console.warn("[cozy-nest] No se pudo iniciar el registro de TaskNotes.", error);
        new Notice("No pude iniciar el registro en TaskNotes. El reloj seguira funcionando de forma local.");
      }
    }
    panel.timerStatus = "running";
    panel.timerStartedAt = Date.now();
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(panelId, { contentChanged: true });
  }

  async pauseTimerPanel(panelId, options = {}) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "timer");
    if (!panel || panel.timerStatus !== "running") return;
    const snapshot = this.getTimerPanelSnapshot(panel);
    panel.timerElapsedSeconds = normalizeTimerElapsedSeconds(snapshot.elapsedSeconds);
    panel.timerStartedAt = 0;
    panel.timerStatus = "paused";
    if (panel.timerTaskPath) await this.stopTaskNotesTime(panel.timerTaskPath);
    await this.savePluginSettings({ silent: true });
    if (!options?.silentRefresh) this.refreshPanelViews(panelId, { contentChanged: true });
  }

  async resetTimerPanel(panelId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "timer");
    if (!panel) return;
    if (panel.timerStatus === "running" && panel.timerTaskPath) {
      await this.stopTaskNotesTime(panel.timerTaskPath);
    }
    panel.timerStatus = "idle";
    panel.timerStartedAt = 0;
    panel.timerElapsedSeconds = 0;
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(panelId, { contentChanged: true });
  }

  async completeTimerPanel(panelId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "timer");
    if (!panel || panel.timerStatus !== "running") return;
    panel.timerElapsedSeconds = normalizeTimerDurationMinutes(panel.timerDurationMinutes) * 60;
    panel.timerStartedAt = 0;
    panel.timerStatus = "completed";
    let linkedTaskCompleted = false;
    if (panel.timerTaskPath) {
      await this.stopTaskNotesTime(panel.timerTaskPath);
      linkedTaskCompleted = await this.completeTaskNotesTask(panel.timerTaskPath);
    }
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(panelId, { contentChanged: true });
    this.invalidateTaskBoard();
    this.refreshVaultDataViews();
    const timerTitle = getTimerTaskTitle(panel);
    const completionMessage = panel.timerTaskPath
      ? linkedTaskCompleted
        ? "tiempo completado y tarea marcada como completa."
        : "tiempo completado, pero no se pudo marcar la tarea como completa."
      : "tiempo completado.";
    new Notice(`${timerTitle}: ${this.t(completionMessage)}`);
  }

  applyQuickDraftUpdate(panelId, updates = {}) {
    const panel = this.settings.panelLayout.find((p) => p.id === panelId && p.type === "quick_note_draft");
    if (!panel) {
      return null;
    }
    if (updates.quickDraftTitle !== undefined) {
      panel.quickDraftTitle = normalizeQuickDraftTitle(updates.quickDraftTitle);
    }
    if (updates.quickDraftText !== undefined) {
      panel.quickDraftText = normalizeQuickDraftText(updates.quickDraftText);
    }
    panel.quickDraftUpdatedAt = Date.now();
    return panel;
  }

  queuePanelQuickDraftSave(panelId, updates = {}) {
    const panel = this.applyQuickDraftUpdate(panelId, updates);
    if (!panel) {
      return;
    }
    if (!(this.quickDraftSaveTimers instanceof Map)) {
      this.quickDraftSaveTimers = new Map();
    }
    const currentTimer = this.quickDraftSaveTimers.get(panelId);
    if (currentTimer) {
      window.clearTimeout(currentTimer);
    }
    const timer = window.setTimeout(() => {
      this.quickDraftSaveTimers.delete(panelId);
      void this.savePluginSettings({ silent: true });
    }, 450);
    this.quickDraftSaveTimers.set(panelId, timer);
  }

  async flushQuickDraftSave(panelId) {
    if (this.quickDraftSaveTimers instanceof Map) {
      const timer = this.quickDraftSaveTimers.get(panelId);
      if (timer) {
        window.clearTimeout(timer);
        this.quickDraftSaveTimers.delete(panelId);
      }
    }
    await this.savePluginSettings({ silent: true });
  }

  async flushQuickDraftSaves() {
    if (!(this.quickDraftSaveTimers instanceof Map) || !this.quickDraftSaveTimers.size) {
      return;
    }
    this.quickDraftSaveTimers.forEach((timer) => window.clearTimeout(timer));
    this.quickDraftSaveTimers.clear();
    await this.savePluginSettings({ silent: true });
  }

  handleVaultChange(file) {
    this.invalidateVaultIndex();
    // Ignorar archivos no-markdown para evitar re-renders innecesarios.
    if (file && file.extension && file.extension !== "md") {
      return;
    }
    const path = file && typeof file.path === "string" ? file.path : "";
    // Ignorar archivos Excalidraw: autoguardan estado muy seguido (parpadeo de panel)
    // y si estan embebidos, su propio MarkdownView los muestra en vivo igual.
    if (path && /\.excalidraw(?:\.md)?$/i.test(path)) {
      return;
    }
    // Si el archivo modificado esta embebido como vault_note en el dashboard,
    // no re-renderizamos: la MarkdownView embebida ya muestra los cambios en vivo
    // y un render destruiria el editor y perderia el cursor del usuario.
    if (path && this.isFileEmbeddedInDashboard(path)) {
      return;
    }
    // Si el foco esta dentro de un editor del dashboard (el usuario esta escribiendo),
    // reprogramamos el refresh mas adelante para no cortar la edicion.
    if (this.isDashboardEditingActive()) {
      if (this._vaultChangeTimer) {
        window.clearTimeout(this._vaultChangeTimer);
      }
      this._vaultChangeTimer = window.setTimeout(() => {
        this._vaultChangeTimer = null;
        this.handleVaultChange(file);
      }, 1200);
      return;
    }
    // Debounce agrupa multiples eventos seguidos (ej: guardado atomico dispara varios modify).
    if (this._vaultChangeTimer) {
      window.clearTimeout(this._vaultChangeTimer);
    }
    this._vaultChangeTimer = window.setTimeout(() => {
      this._vaultChangeTimer = null;
      this.invalidateTaskBoard();
      this.refreshVaultDataViews(file);
    }, 400);
  }

  isFileEmbeddedInDashboard(path) {
    if (!this.settings || !Array.isArray(this.settings.panelLayout)) {
      return false;
    }
    return this.settings.panelLayout.some((panel) =>
      panel && ["vault_note", "notion_bases"].includes(panel.type) && panel.filePath === path,
    );
  }

  isDashboardEditingActive() {
    try {
      const active = typeof document !== "undefined" ? document.activeElement : null;
      if (!(active instanceof HTMLElement)) return false;
      const container = active.closest(".cozy-nest-dashboard-root");
      if (!container) return false;
      // SOLO contamos como "editando" cuando el foco esta en un input de texto real.
      // NO incluimos `.cozy-nest-embedded-leaf` generico porque el foco se queda ahi
      // despues de clickear aunque el usuario no este escribiendo. Eso bloqueaba el
      // refresh al mover ventanas (las ventanas se movian recien al clickear el fondo).
      // La proteccion de Excalidraw se hace por path (regex en handleVaultChange) y por
      // isFileEmbeddedInDashboard, que es suficiente.
      return Boolean(
        active.closest(".cm-editor") ||
        active.closest(".markdown-source-view") ||
        active.closest(".cozy-nest-vault-note-textarea") ||
        active.closest(".cozy-nest-notes-block-textarea") ||
        active.isContentEditable ||
        active.tagName === "TEXTAREA" ||
        active.tagName === "INPUT",
      );
    } catch (e) {
      return false;
    }
  }

  handleFileOpen(file) {
    if (!(file instanceof TFile) || file.extension !== "md") {
      return;
    }
    // Suprimir durante el ciclo detach/recreate de paneles embebidos.
    // detachEmbeddedLeaves() pone este flag en true antes de llamar leaf.detach();
    // cuando el detach transfiere el foco a otro archivo, el file-open de ese archivo
    // llega aqui MIENTRAS el flag esta activo → lo descartamos para romper el loop.
    if (this._suppressFileOpenRefresh) return;

    const path = typeof file.path === "string" ? file.path : "";
    // Ignorar archivos Excalidraw: al embeberse en un panel, Obsidian dispara
    // file-open para el archivo .excalidraw.md, y si re-renderizamos, destruimos
    // la vista embebida y Excalidraw la re-crea, disparando file-open otra vez
    // → loop infinito de parpadeo y scroll hacia abajo.
    if (path && /\.excalidraw(?:\.md)?$/i.test(path)) {
      return;
    }
    // Si el archivo ya esta embebido como vault_note, tampoco re-rendereamos:
    // el leaf embebido muestra el archivo en vivo; destruirlo y recrearlo pierde
    // estado (cursor, scroll del editor, canvas).
    if (path && this.isFileEmbeddedInDashboard(path)) {
      // Actualizamos la lista de recientes sin forzar un render full.
      this.recentOpenedPaths = [
        file.path,
        ...(this.recentOpenedPaths || []).filter((p) => p !== file.path),
      ].slice(0, 24);
      return;
    }

    this.recentOpenedPaths = [
      file.path,
      ...(this.recentOpenedPaths || []).filter((p) => p !== file.path),
    ].slice(0, 24);
    this.refreshViews();
  }

  handleVaultRename(file, oldPath) {
    this.invalidateVaultIndex();
    let changed = false;
    if (file instanceof TFile) {
      this.settings.pinnedNotes = this.settings.pinnedNotes.map((path) => {
        if (path === oldPath) {
          changed = true;
          return file.path;
        }
        return path;
      });
      if (this.settings.heroImagePath === oldPath) {
        this.settings.heroImagePath = file.path;
        changed = true;
      }
      if (this.settings.boardBackgroundImagePath === oldPath) {
        this.settings.boardBackgroundImagePath = file.path;
        changed = true;
      }
    }

    this.settings.panelLayout = this.settings.panelLayout.map((panel) => {
      if (!panelTypeSupportsItems(panel.type) || !Array.isArray(panel.items) || !panel.items.length) {
        return panel;
      }

      let panelChanged = false;
      const nextItems = panel.items.map((item) => {
        if (!item?.path) {
          return item;
        }

        if (item.path === oldPath) {
          panelChanged = true;
          changed = true;
          return {
            ...item,
            path: file.path,
          };
        }

        if (item.path.startsWith(`${oldPath}/`)) {
          panelChanged = true;
          changed = true;
          return {
            ...item,
            path: normalizePath(`${file.path}/${item.path.slice(oldPath.length + 1)}`),
          };
        }

        return item;
      });

      return panelChanged ? { ...panel, items: nextItems } : panel;
    });

    this.settings.notebookOrder = this.settings.notebookOrder.map((path) => {
      if (path === oldPath) {
        changed = true;
        return file.path;
      }
      if (path.startsWith(`${oldPath}/`)) {
        changed = true;
        return normalizePath(`${file.path}/${path.slice(oldPath.length + 1)}`);
      }
      return path;
    });

    this.settings.notebookShelves = this.settings.notebookShelves.map((shelf) => shelf.map((path) => {
      if (path === oldPath) {
        changed = true;
        return file.path;
      }
      if (path.startsWith(`${oldPath}/`)) {
        changed = true;
        return normalizePath(`${file.path}/${path.slice(oldPath.length + 1)}`);
      }
      return path;
    }));

    const nextNotebookStyles = {};
    Object.entries(this.settings.notebookStyles || {}).forEach(([path, style]) => {
      let nextPath = path;
      if (path === oldPath) {
        nextPath = file.path;
        changed = true;
      } else if (path.startsWith(`${oldPath}/`)) {
        nextPath = normalizePath(`${file.path}/${path.slice(oldPath.length + 1)}`);
        changed = true;
      }
      nextNotebookStyles[nextPath] = style;
    });
    this.settings.notebookStyles = nextNotebookStyles;

    if (changed) {
      void this.savePluginSettings();
      return;
    }
    this.handleVaultChange();
  }

  invalidateTaskBoard() {
    this.taskBoardCache = null;
    this.taskBoardPromise = null;
  }

  forEachRenderedPanel(callback) {
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      if (!(leaf.view instanceof NestBoardView)) {
        return;
      }

      leaf.view.contentEl?.querySelectorAll?.(".cozy-nest-panel-slot[data-panel-id]").forEach((slot) => {
        if (!(slot instanceof HTMLElement)) {
          return;
        }
        const panel = slot.querySelector(":scope .cozy-nest-panel-instance");
        if (panel instanceof HTMLElement) {
          callback(panel, slot.getAttribute("data-panel-id") || "", leaf.view);
        }
      });
    });
  }

  refreshPanelViews(panelId, options = {}) {
    const id = String(panelId || "");
    if (!id) return;
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      if (!(leaf.view instanceof NestBoardView)) return;
      if (options?.layoutChanged === true) {
        leaf.view.syncRenderedPanelLayout();
      }
      const refreshed = leaf.view.refreshPanelInstance(id, {
        addIfMissing: options?.addIfMissing === true,
        contentChanged: options?.contentChanged !== false,
      });
      if (!refreshed && options?.fallbackRender !== false) {
        leaf.view.render();
      }
    });
  }

  removePanelViews(panelId) {
    const id = String(panelId || "");
    if (!id) return;
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      if (leaf.view instanceof NestBoardView) {
        leaf.view.removePanelInstance(id);
      }
    });
  }

  previewPanelBackground(panelId, updates = {}) {
    const currentPanel = this.settings.panelLayout.find((panel) => panel.id === panelId);
    if (!currentPanel) {
      return;
    }
    const previewPanel = { ...currentPanel, ...updates };
    this.forEachRenderedPanel((panel, renderedPanelId) => {
      if (renderedPanelId === panelId) {
        applyPanelBackgroundPresentation(panel, previewPanel, this.settings);
      }
    });
  }

  previewPanelBackgrounds(settingsOverrides = {}) {
    const previewSettings = { ...this.settings, ...settingsOverrides };
    const panelById = new Map(this.settings.panelLayout.map((panel) => [panel.id, panel]));
    this.forEachRenderedPanel((panel, renderedPanelId) => {
      const panelItem = panelById.get(renderedPanelId);
      if (panelItem) {
        applyPanelBackgroundPresentation(panel, panelItem, previewSettings);
      }
    });
  }

  refreshViews() {
    // Si el usuario esta escribiendo en un editor embebido del dashboard, postergamos
    // el render asi no perdemos el cursor ni cortamos la edicion.
    if (this.isDashboardEditingActive()) {
      if (this._refreshViewsTimer) {
        window.clearTimeout(this._refreshViewsTimer);
      }
      this._refreshViewsTimer = window.setTimeout(() => {
        this._refreshViewsTimer = null;
        this.refreshViews();
      }, 1200);
      return;
    }
    // Cinturon de seguridad contra loops de refresh: si acabamos de renderear
    // hace menos de 220ms, coalescamos multiples llamadas en un unico timer.
    // Esto previene que plugins externos (Excalidraw, dataview, etc.) puedan
    // disparar un loop si re-trigerean file-open o modify en cadena.
    const now = Date.now();
    const elapsed = now - (this._lastRenderAt || 0);
    if (elapsed < 220) {
      if (this._refreshViewsTimer) {
        window.clearTimeout(this._refreshViewsTimer);
      }
      this._refreshViewsTimer = window.setTimeout(() => {
        this._refreshViewsTimer = null;
        this.refreshViews();
      }, Math.max(60, 240 - elapsed));
      return;
    }
    if (this._refreshViewsTimer) {
      window.clearTimeout(this._refreshViewsTimer);
      this._refreshViewsTimer = null;
    }
    this._lastRenderAt = now;
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      if (leaf.view instanceof NestBoardView) {
        leaf.view.render();
      }
    });
  }

  refreshVaultDataViews(file = null) {
    this.app.workspace.getLeavesOfType(VIEW_TYPE).forEach((leaf) => {
      if (leaf.view instanceof NestBoardView) {
        leaf.view.refreshVaultDataPanels(file);
      }
    });
  }

  async activateDashboard() {
    let leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (!leaf) {
      leaf = this.app.workspace.getLeaf(true);
      await leaf.setViewState({ type: VIEW_TYPE, active: true });
    }
    this.app.workspace.revealLeaf(leaf);
  }

  openNotebookBrowser(notebook) {
    const leaf = this.app.workspace.getLeavesOfType(VIEW_TYPE)[0];
    if (leaf?.view instanceof NestBoardView) {
      leaf.view.activeNotebookFolder = notebook.folder;
      leaf.view.notebookEditMode = false;
      leaf.view.render();
      this.app.workspace.revealLeaf(leaf);
      return;
    }
    new NotebookBrowserModal(this.app, this, notebook).open();
  }

  openCustomLinkModal(link = null) {
    new CustomLinkModal(this.app, this, link).open();
  }

  openPanelTitleModal(panelId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId);
    if (!panel) {
      return;
    }
    new PanelTitleModal(this.app, this, panel).open();
  }

  getAddablePanelDefinitions() {
    const visibleTypes = new Set(this.settings.panelLayout.map((panel) => panel.type));
    const priority = ["timer", "collection", "vault_note", "browser", "vault_map", "graph"];
    const primary = priority
      .map((type) => getPanelDefinition(type))
      .filter((definition) => definition.addable !== false && (!definition.singleton || !visibleTypes.has(definition.type)));
    const secondary = PANEL_CATALOG.filter((definition) => (
      !priority.includes(definition.type)
      && definition.addable !== false
      && (!definition.singleton || !visibleTypes.has(definition.type))
    ));
    return [...primary, ...secondary];
  }

  getOrderedPanelColumns() {
    const usedIds = new Set(this.settings.panelLayout.map((panel) => panel.column));
    const columns = this.settings.panelColumns.filter((column) => usedIds.has(column.id));
    return columns.length ? columns : this.settings.panelColumns.slice(0, 1);
  }

  resolvePanelColumnForNewPanel(preferred = "center") {
    const normalizedPreferred = normalizePanelColumn(preferred, "");
    if (normalizedPreferred && this.settings.panelColumns.some((column) => column.id === normalizedPreferred)) {
      return normalizedPreferred;
    }
    return this.settings.panelColumns.find((column) => column.id === "center")?.id
      || this.settings.panelColumns[0]?.id
      || "center";
  }

  cleanupPanelColumns(nextPanels = this.settings.panelLayout, nextColumns = this.settings.panelColumns) {
    const usedIds = new Set(nextPanels.map((panel) => panel.column));
    const normalized = normalizePanelColumns(nextColumns, nextPanels, DEFAULT_PANEL_COLUMNS);
    const filtered = normalized.filter((column) => usedIds.has(column.id));
    return filtered.length ? filtered : normalized.slice(0, 1);
  }

  getDefaultPanelGridPlacement(type, preferredColumn = "") {
    const definition = getPanelDefinition(type);
    const column = normalizePanelColumn(preferredColumn || definition.defaultColumn, definition.defaultColumn);
    const frame = getLegacyPanelGridFrame(column);
    const timerWidth = definition.type === "timer" ? 3 : frame.w;
    return {
      column,
      gridX: frame.x,
      gridY: 0,
      gridW: timerWidth,
      gridH: panelHeightToGridRows(definition.defaultHeight),
      height: definition.defaultHeight,
    };
  }

  async addPanel(type, column, dropHint = null, options = {}) {
    const definition = getPanelDefinition(type);
    if (definition.singleton && this.settings.panelLayout.some((panel) => panel.type === definition.type)) {
      new Notice("Esa ventana ya existe en el tablero.");
      return false;
    }

    const gridPlacement = this.getDefaultPanelGridPlacement(definition.type, column || definition.defaultColumn);
    const preferredX = dropHint && Number.isFinite(Number(dropHint.gridX)) ? Number(dropHint.gridX) : gridPlacement.gridX;
    const preferredY = dropHint && Number.isFinite(Number(dropHint.gridY)) ? Number(dropHint.gridY) : gridPlacement.gridY;
    const preferredW = dropHint && Number.isFinite(Number(dropHint.gridW)) ? Number(dropHint.gridW) : gridPlacement.gridW;
    const preferredH = dropHint && Number.isFinite(Number(dropHint.gridH)) ? Number(dropHint.gridH) : gridPlacement.gridH;
    const nextPanel = {
      id: createEntityId("panel"),
      type: definition.type,
      column: gridPlacement.column,
      height: gridRowsToPanelHeight(preferredH),
      gridX: preferredX,
      gridY: preferredY,
      gridW: preferredW,
      gridH: preferredH,
      title: definition.label,
      titleFont: "",
      titleColor: "",
      panelColor: "",
      panelOpacity: "",
      viewMode: definition.type === "recent" ? "recent" : "",
      items: panelTypeSupportsItems(definition.type) ? normalizePanelItems(options.items) : [],
      blocks: panelTypeSupportsBlocks(definition.type) ? [] : undefined,
      filePath: panelTypeSupportsFilePath(definition.type) ? String(options.filePath || "") : undefined,
      folderPath: panelTypeSupportsFolderPath(definition.type) ? "" : undefined,
      webUrl: panelTypeSupportsWebUrl(definition.type) ? normalizeBrowserUrl(options.webUrl) : undefined,
      quickDraftTitle: panelTypeSupportsQuickDraft(definition.type) ? "" : undefined,
      quickDraftText: panelTypeSupportsQuickDraft(definition.type) ? "" : undefined,
      quickDraftUpdatedAt: panelTypeSupportsQuickDraft(definition.type) ? 0 : undefined,
      timerTaskPath: definition.type === "timer" ? "" : undefined,
      timerTaskTitle: definition.type === "timer" ? "" : undefined,
      timerMode: definition.type === "timer" ? "countdown" : undefined,
      timerDurationMinutes: definition.type === "timer" ? 25 : undefined,
      timerStyle: definition.type === "timer" ? "ring" : undefined,
      timerAccent: definition.type === "timer" ? "" : undefined,
      timerStatus: definition.type === "timer" ? "idle" : undefined,
      timerStartedAt: definition.type === "timer" ? 0 : undefined,
      timerElapsedSeconds: definition.type === "timer" ? 0 : undefined,
    };
    if (dropHint) {
      const insertionPlacement = resolvePanelInsertionPlacement(this.settings.panelLayout, nextPanel.id, nextPanel);
      Object.assign(nextPanel, insertionPlacement, { height: gridRowsToPanelHeight(insertionPlacement.gridH) });
      this.settings.panelLayout = normalizePanelLayout([...this.settings.panelLayout, nextPanel], { resolveCollisions: false });
    } else {
      const openPlacement = findAvailablePanelGridPosition(
        this.settings.panelLayout,
        nextPanel.gridW,
        nextPanel.gridH,
        nextPanel.gridX,
        nextPanel.gridY,
      );
      nextPanel.gridX = openPlacement.gridX;
      nextPanel.gridY = openPlacement.gridY;
      this.settings.panelLayout = resolvePanelGridCollisions([...this.settings.panelLayout, nextPanel], nextPanel.id);
    }
    this.settings.panelColumns = normalizePanelColumns(this.settings.panelColumns, this.settings.panelLayout, DEFAULT_PANEL_COLUMNS);
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(nextPanel.id, {
      addIfMissing: true,
      layoutChanged: true,
      contentChanged: true,
    });
    return true;
  }

  /** Crea un panel de tipo `vault_note` pre-configurado con el archivo dropeado. */
  async addPanelWithFile(filePath, column, dropHint = null) {
    const definition = getPanelDefinition("vault_note");
    const gridPlacement = this.getDefaultPanelGridPlacement(definition.type, column || definition.defaultColumn);
    const fileName = String(filePath || "").split("/").pop()?.replace(/\.md$/i, "") || "Nota";
    // Si hay un dropHint (usuario solto sobre el tablero en una posicion concreta),
    // tomamos ese gridX/gridY como preferencia. findAvailablePanelGridPosition respeta
    // esa preferencia si el hueco esta libre; si esta ocupado, busca el proximo slot
    // libre mas cercano.
    const preferredX = dropHint && Number.isFinite(Number(dropHint.gridX)) ? Number(dropHint.gridX) : gridPlacement.gridX;
    const preferredY = dropHint && Number.isFinite(Number(dropHint.gridY)) ? Number(dropHint.gridY) : gridPlacement.gridY;
    const preferredW = dropHint && Number.isFinite(Number(dropHint.gridW)) ? Number(dropHint.gridW) : gridPlacement.gridW;
    const preferredH = dropHint && Number.isFinite(Number(dropHint.gridH)) ? Number(dropHint.gridH) : gridPlacement.gridH;
    const nextPanel = {
      id: createEntityId("panel"),
      type: definition.type,
      column: gridPlacement.column,
      height: gridRowsToPanelHeight(preferredH),
      gridX: preferredX,
      gridY: preferredY,
      gridW: preferredW,
      gridH: preferredH,
      title: fileName,
      titleFont: "",
      titleColor: "",
      panelColor: "",
      panelOpacity: "",
      viewMode: "",
      items: [],
      blocks: undefined,
      filePath: String(filePath || ""),
      folderPath: undefined,
    };
    if (dropHint) {
      const insertionPlacement = resolvePanelInsertionPlacement(this.settings.panelLayout, nextPanel.id, nextPanel);
      nextPanel.gridX = insertionPlacement.gridX;
      nextPanel.gridY = insertionPlacement.gridY;
      nextPanel.gridW = insertionPlacement.gridW;
      nextPanel.gridH = insertionPlacement.gridH;
      nextPanel.height = gridRowsToPanelHeight(insertionPlacement.gridH);
      this.settings.panelLayout = normalizePanelLayout([...this.settings.panelLayout, nextPanel], { resolveCollisions: false });
    } else {
      const openPlacement = findAvailablePanelGridPosition(
        this.settings.panelLayout,
        nextPanel.gridW,
        nextPanel.gridH,
        nextPanel.gridX,
        nextPanel.gridY,
      );
      nextPanel.gridX = openPlacement.gridX;
      nextPanel.gridY = openPlacement.gridY;
      this.settings.panelLayout = resolvePanelGridCollisions([...this.settings.panelLayout, nextPanel], nextPanel.id);
    }
    this.settings.panelColumns = normalizePanelColumns(this.settings.panelColumns, this.settings.panelLayout, DEFAULT_PANEL_COLUMNS);
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(nextPanel.id, { addIfMissing: true, layoutChanged: true, contentChanged: true });
    return true;
  }

  /** Crea un panel de tipo `image_gallery` pre-configurado con la carpeta dropeada. */
  async addPanelWithFolder(folderPath, column, dropHint = null) {
    const definition = getPanelDefinition("image_gallery");
    const gridPlacement = this.getDefaultPanelGridPlacement(definition.type, column || definition.defaultColumn);
    const folderName = String(folderPath || "").split("/").pop() || "Galeria";
    const preferredX = dropHint && Number.isFinite(Number(dropHint.gridX)) ? Number(dropHint.gridX) : gridPlacement.gridX;
    const preferredY = dropHint && Number.isFinite(Number(dropHint.gridY)) ? Number(dropHint.gridY) : gridPlacement.gridY;
    const preferredW = dropHint && Number.isFinite(Number(dropHint.gridW)) ? Number(dropHint.gridW) : gridPlacement.gridW;
    const preferredH = dropHint && Number.isFinite(Number(dropHint.gridH)) ? Number(dropHint.gridH) : gridPlacement.gridH;
    const nextPanel = {
      id: createEntityId("panel"),
      type: definition.type,
      column: gridPlacement.column,
      height: gridRowsToPanelHeight(preferredH),
      gridX: preferredX,
      gridY: preferredY,
      gridW: preferredW,
      gridH: preferredH,
      title: folderName,
      titleFont: "",
      titleColor: "",
      panelColor: "",
      panelOpacity: "",
      viewMode: "",
      items: [],
      blocks: undefined,
      filePath: undefined,
      folderPath: String(folderPath || ""),
    };
    if (dropHint) {
      const insertionPlacement = resolvePanelInsertionPlacement(this.settings.panelLayout, nextPanel.id, nextPanel);
      nextPanel.gridX = insertionPlacement.gridX;
      nextPanel.gridY = insertionPlacement.gridY;
      nextPanel.gridW = insertionPlacement.gridW;
      nextPanel.gridH = insertionPlacement.gridH;
      nextPanel.height = gridRowsToPanelHeight(insertionPlacement.gridH);
      this.settings.panelLayout = normalizePanelLayout([...this.settings.panelLayout, nextPanel], { resolveCollisions: false });
    } else {
      const openPlacement = findAvailablePanelGridPosition(
        this.settings.panelLayout,
        nextPanel.gridW,
        nextPanel.gridH,
        nextPanel.gridX,
        nextPanel.gridY,
      );
      nextPanel.gridX = openPlacement.gridX;
      nextPanel.gridY = openPlacement.gridY;
      this.settings.panelLayout = resolvePanelGridCollisions([...this.settings.panelLayout, nextPanel], nextPanel.id);
    }
    this.settings.panelColumns = normalizePanelColumns(this.settings.panelColumns, this.settings.panelLayout, DEFAULT_PANEL_COLUMNS);
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(nextPanel.id, { addIfMissing: true, layoutChanged: true, contentChanged: true });
    return true;
  }

  /**
   * Crea un panel tipo `image_frame` que muestra solo la imagen, sin titulo,
   * con el aspect-ratio natural del archivo. Se usa cuando el usuario arrastra
   * una imagen al board. Lee las dimensiones de la imagen asincronicamente y
   * actualiza el ratio del panel una vez disponible.
   */
  async addPanelWithImage(filePath, column, dropHint = null) {
    const definition = getPanelDefinition("image_frame");
    const gridPlacement = this.getDefaultPanelGridPlacement(definition.type, column || definition.defaultColumn);
    const fileName = String(filePath || "").split("/").pop() || "Imagen";
    const preferredX = dropHint && Number.isFinite(Number(dropHint.gridX)) ? Number(dropHint.gridX) : gridPlacement.gridX;
    const preferredY = dropHint && Number.isFinite(Number(dropHint.gridY)) ? Number(dropHint.gridY) : gridPlacement.gridY;
    const preferredW = dropHint && Number.isFinite(Number(dropHint.gridW)) ? Number(dropHint.gridW) : gridPlacement.gridW;
    const preferredH = dropHint && Number.isFinite(Number(dropHint.gridH)) ? Number(dropHint.gridH) : gridPlacement.gridH;
    const nextPanel = {
      id: createEntityId("panel"),
      type: definition.type,
      column: gridPlacement.column,
      height: gridRowsToPanelHeight(preferredH),
      gridX: preferredX,
      gridY: preferredY,
      gridW: preferredW,
      gridH: preferredH,
      title: fileName,
      titleFont: "",
      titleColor: "",
      panelColor: "",
      panelOpacity: "",
      viewMode: "",
      items: [],
      blocks: undefined,
      filePath: String(filePath || ""),
      folderPath: undefined,
      imageAspectRatio: 1.7778,
    };
    // Leer dimensiones reales de la imagen antes de guardar: asi el panel
    // aparece con el aspect-ratio correcto desde el primer render. Si el usuario
    // solto la imagen en un hueco concreto, respetamos el alto que ya habia sido
    // validado por el preview para no agrandar el panel despues y volverlo invalido.
    const tFile = this.app.vault.getAbstractFileByPath(nextPanel.filePath);
    if (this.isSupportedImageFile(tFile)) {
      try {
        const url = this.app.vault.getResourcePath(tFile);
        const ratio = await this.readImageAspectRatio(url);
        if (Number.isFinite(ratio) && ratio > 0.1 && ratio < 10) {
          nextPanel.imageAspectRatio = ratio;
          if (!dropHint) {
            // Ajustar altura del grid para calzar mejor con el ratio real.
            const targetRows = Math.max(
              PANEL_GRID_MIN_H,
              Math.round((nextPanel.gridW * 56) / (ratio * PANEL_GRID_ROW_HEIGHT)),
            );
            nextPanel.gridH = targetRows;
            nextPanel.height = gridRowsToPanelHeight(targetRows);
          }
        }
      } catch (e) { /* noop — usamos el ratio default */ }
    }

    if (dropHint) {
      const insertionPlacement = resolvePanelInsertionPlacement(this.settings.panelLayout, nextPanel.id, nextPanel);
      nextPanel.gridX = insertionPlacement.gridX;
      nextPanel.gridY = insertionPlacement.gridY;
      nextPanel.gridW = insertionPlacement.gridW;
      nextPanel.gridH = insertionPlacement.gridH;
      nextPanel.height = gridRowsToPanelHeight(insertionPlacement.gridH);
      this.settings.panelLayout = normalizePanelLayout([...this.settings.panelLayout, nextPanel], { resolveCollisions: false });
    } else {
      const openPlacement = findAvailablePanelGridPosition(
        this.settings.panelLayout,
        nextPanel.gridW,
        nextPanel.gridH,
        nextPanel.gridX,
        nextPanel.gridY,
      );
      nextPanel.gridX = openPlacement.gridX;
      nextPanel.gridY = openPlacement.gridY;
      this.settings.panelLayout = resolvePanelGridCollisions([...this.settings.panelLayout, nextPanel], nextPanel.id);
    }
    this.settings.panelColumns = normalizePanelColumns(this.settings.panelColumns, this.settings.panelLayout, DEFAULT_PANEL_COLUMNS);
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(nextPanel.id, {
      addIfMissing: true,
      layoutChanged: true,
      contentChanged: true,
    });
    return true;
  }

  readImageAspectRatio(url) {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.onload = () => {
        const w = img.naturalWidth || img.width;
        const h = img.naturalHeight || img.height;
        if (!w || !h) return reject(new Error("no dimensions"));
        resolve(w / h);
      };
      img.onerror = (err) => reject(err);
      img.src = url;
    });
  }

  async swapPanels(draggedPanelId, pendingMove) {
    // Intercambia dos ventanas del layout sin pasar por findAvailablePanelGridPosition,
    // usado cuando el usuario suelta un panel encima de otro del mismo tamanho.
    if (!pendingMove || !pendingMove.swap || !draggedPanelId) {
      return;
    }
    const swapTargetId = pendingMove.swap.id;
    const nextLayout = this.settings.panelLayout.map((panel) => {
      if (!panel) {
        return panel;
      }
      if (panel.id === draggedPanelId) {
        return {
          ...panel,
          gridX: Number(pendingMove.gridX) || 0,
          gridY: Number(pendingMove.gridY) || 0,
        };
      }
      if (panel.id === swapTargetId) {
        return {
          ...panel,
          gridX: Number(pendingMove.swap.gridX) || 0,
          gridY: Number(pendingMove.swap.gridY) || 0,
        };
      }
      return panel;
    });
    this.settings.panelLayout = normalizePanelLayout(nextLayout, { resolveCollisions: false });
    await this.savePluginSettings();
  }

  async updatePanel(panelId, updates, options = {}) {
    const nextPanels = this.settings.panelLayout.map((panel) => (
      panel.id === panelId
        ? {
            ...panel,
            ...updates,
            title: updates?.title !== undefined
              ? normalizePanelTitleValue(updates.title, panel.title || getPanelDefinition(panel.type).label, true)
              : panel.title,
            titleFont: updates?.titleFont !== undefined ? normalizePanelTitleFont(updates.titleFont) : panel.titleFont,
            titleColor: updates?.titleColor !== undefined ? normalizeOptionalColorHex(updates.titleColor) : panel.titleColor,
            panelColor: updates?.panelColor !== undefined ? normalizeOptionalColorHex(updates.panelColor) : panel.panelColor,
            panelOpacity: updates?.panelOpacity !== undefined ? normalizeOptionalPanelOpacityPercent(updates.panelOpacity) : panel.panelOpacity,
            viewMode: updates?.viewMode !== undefined
              ? (panel.type === "recent" ? normalizeRecentPanelMode(updates.viewMode) : "")
              : panel.viewMode,
            items: updates?.items !== undefined ? normalizePanelItems(updates.items) : panel.items,
            quickDraftTitle: updates?.quickDraftTitle !== undefined ? normalizeQuickDraftTitle(updates.quickDraftTitle) : panel.quickDraftTitle,
            quickDraftText: updates?.quickDraftText !== undefined ? normalizeQuickDraftText(updates.quickDraftText) : panel.quickDraftText,
            quickDraftUpdatedAt: updates?.quickDraftUpdatedAt !== undefined ? Math.max(0, Number(updates.quickDraftUpdatedAt || 0)) : panel.quickDraftUpdatedAt,
            gridX: updates?.gridX !== undefined ? Number(updates.gridX) : panel.gridX,
            gridY: updates?.gridY !== undefined ? Number(updates.gridY) : panel.gridY,
            gridW: updates?.gridW !== undefined ? Number(updates.gridW) : panel.gridW,
            gridH: updates?.gridH !== undefined ? Number(updates.gridH) : panel.gridH,
            height: updates?.gridH !== undefined
              ? gridRowsToPanelHeight(Number(updates.gridH))
              : updates?.height !== undefined
                ? clamp(Number(updates.height), 220, 1400)
                : panel.height,
          }
        : panel
    ));
    const hasGridPlacementUpdates = ["gridX", "gridY", "gridW", "gridH"].some((key) => updates?.[key] !== undefined);
    let adjustedPanels = nextPanels;
    if (hasGridPlacementUpdates) {
      const targetPanel = nextPanels.find((panel) => panel.id === panelId);
      if (targetPanel) {
        const usePushDown = options?.usePushDown !== false; // default true
        if (usePushDown) {
          // Nuevo flujo: respetar la posicion exacta donde el usuario solto el panel
          // y empujar hacia abajo los paneles que se superponen. Evita el "se me desacomodo todo".
          const { nextLayout } = resolveDropWithPushDown(nextPanels, panelId, {
            gridX: targetPanel.gridX,
            gridY: targetPanel.gridY,
            gridW: targetPanel.gridW,
            gridH: targetPanel.gridH,
          });
          adjustedPanels = nextLayout;
        } else {
          // Flujo legacy: reubicar el panel al hueco libre mas cercano.
          const openPlacement = findAvailablePanelGridPosition(
            nextPanels,
            targetPanel.gridW,
            targetPanel.gridH,
            targetPanel.gridX,
            targetPanel.gridY,
            panelId,
          );
          adjustedPanels = nextPanels.map((panel) => (
            panel.id === panelId
              ? {
                  ...panel,
                  gridX: openPlacement.gridX,
                  gridY: openPlacement.gridY,
                  gridW: openPlacement.gridW,
                  gridH: openPlacement.gridH,
                  height: gridRowsToPanelHeight(openPlacement.gridH),
                }
              : panel
          ));
        }
      }
    }
    this.settings.panelLayout = normalizePanelLayout(adjustedPanels, { resolveCollisions: false });
    const contentChanged = Object.keys(updates || {}).some((key) => !["gridX", "gridY", "gridW", "gridH", "height"].includes(key));
    await this.savePluginSettings({ silent: true });
    this.refreshPanelViews(panelId, {
      layoutChanged: hasGridPlacementUpdates,
      contentChanged,
    });
  }

  getOpenCanvasLeaves() {
    const leaves = new Set();
    if (typeof this.app.workspace.iterateAllLeaves === "function") {
      this.app.workspace.iterateAllLeaves((leaf) => leaves.add(leaf));
    } else {
      (this.app.workspace.getLeavesOfType?.("canvas") || []).forEach((leaf) => leaves.add(leaf));
    }
    (this.app.workspace.getLeavesOfType?.(VIEW_TYPE) || []).forEach((dashboardLeaf) => {
      (dashboardLeaf?.view?.embeddedLeaves || []).forEach((leaf) => leaves.add(leaf));
    });
    return [...leaves].filter((leaf) => leaf?.view?.canvas);
  }

  getCanvasLeafFromEventTarget(target) {
    if (!(target instanceof Element)) return null;
    return this.getOpenCanvasLeaves().find((leaf) => (
      leaf?.containerEl instanceof HTMLElement && leaf.containerEl.contains(target)
    )) || null;
  }

  clearAllDashboardDropPreviews() {
    (this.app.workspace.getLeavesOfType?.(VIEW_TYPE) || []).forEach((leaf) => {
      const view = leaf?.view;
      view?.clearExternalDropPreview?.();
      view?.boardRootDropController?.reset?.(false);
      view?.contentEl?.querySelectorAll?.(".is-drop-target, .is-root-drop-target")?.forEach?.((element) => {
        element.removeClass?.("is-drop-target", "is-root-drop-target");
      });
    });
  }

  isManagedCanvasImageDataTransfer(dataTransfer) {
    if (!dataTransfer) return false;
    if (this.canvasImageDropProbeCache instanceof WeakMap && this.canvasImageDropProbeCache.has(dataTransfer)) {
      return this.canvasImageDropProbeCache.get(dataTransfer);
    }
    const types = Array.from(dataTransfer.types || []).map((type) => String(type).toLowerCase());
    let managed = types.includes(String(GALLERY_IMAGE_DRAG_TYPE).toLowerCase());
    if (!managed) managed = this.resolveDroppedVaultEntries(dataTransfer).some((entry) => this.isSupportedImageFile(entry));
    if (!managed) managed = Array.from(dataTransfer.files || []).some((file) => (
      String(file?.type || "").toLowerCase().startsWith("image/")
      || isImageExtension(String(file?.name || "").split(".").pop() || "")
    ));
    if (!managed) {
      try {
        const html = String(dataTransfer.getData?.("text/html") || "");
        const downloadUrl = String(dataTransfer.getData?.("DownloadURL") || "");
        managed = /<img\b/iu.test(html) || /^image\/[^:]+:/iu.test(downloadUrl);
      } catch (_) {}
    }
    if (this.canvasImageDropProbeCache instanceof WeakMap) {
      this.canvasImageDropProbeCache.set(dataTransfer, managed);
    }
    return managed;
  }

  getCanvasImageDropSignature(dataTransfer, canvasFile) {
    let source = "";
    for (const type of [GALLERY_IMAGE_DRAG_TYPE, "text/uri-list", "DownloadURL", "text/html", "text/plain"]) {
      try {
        source = String(dataTransfer?.getData?.(type) || "").trim();
      } catch (_) {
        source = "";
      }
      if (source) break;
    }
    return `${canvasFile?.path || "canvas"}|${source.slice(0, 500)}`;
  }

  getCanvasViewportScale(canvas, viewportEl) {
    let reportedZoom = null;
    try { reportedZoom = typeof canvas?.getZoom === "function" ? canvas.getZoom() : null; } catch (_) {}
    const directCandidates = [
      canvas?.zoom,
      canvas?.viewport?.zoom,
      canvas?.transform?.zoom,
      reportedZoom,
    ];
    for (const candidate of directCandidates) {
      const value = Number(candidate);
      if (Number.isFinite(value) && value >= 0.03 && value <= 20) return value;
    }
    const elements = [
      viewportEl,
      viewportEl?.querySelector?.(".canvas-node-container"),
      viewportEl?.querySelector?.(".canvas-edges"),
      viewportEl?.querySelector?.(".canvas"),
    ].filter(Boolean);
    for (const element of elements) {
      try {
        const style = window.getComputedStyle(element);
        for (const property of ["--zoom-multiplier", "--canvas-zoom", "--zoom"]) {
          const value = Number.parseFloat(style.getPropertyValue(property));
          if (Number.isFinite(value) && value >= 0.03 && value <= 20) return value;
        }
        const transform = style.transform;
        if (transform && transform !== "none" && typeof DOMMatrixReadOnly === "function") {
          const matrix = new DOMMatrixReadOnly(transform);
          const value = Math.hypot(matrix.a, matrix.b);
          if (Number.isFinite(value) && value >= 0.03 && value <= 20) return value;
        }
      } catch (_) {}
    }
    return 1;
  }

  getCanvasDropPosition(canvas, leaf, event) {
    const normalizePoint = (value) => {
      const x = Number(value?.x);
      const y = Number(value?.y);
      return Number.isFinite(x) && Number.isFinite(y) ? { x, y } : null;
    };
    let center = null;
    try { center = normalizePoint(canvas?.posCenter?.()); } catch (_) {}
    let direct = null;
    try { direct = normalizePoint(canvas?.posFromEvt?.(event)); } catch (_) {}
    if (!center) return direct || { x: 0, y: 0 };

    const target = event?.target instanceof Element ? event.target : null;
    const viewportEl = target?.closest?.(".canvas-wrapper")
      || target?.closest?.(".canvas-container")
      || leaf?.containerEl?.querySelector?.(".canvas-wrapper")
      || leaf?.containerEl?.querySelector?.(".canvas-container")
      || leaf?.containerEl?.querySelector?.(".canvas")
      || leaf?.containerEl;
    const rect = viewportEl?.getBoundingClientRect?.();
    if (!rect || rect.width <= 0 || rect.height <= 0) return center;
    const scale = this.getCanvasViewportScale(canvas, viewportEl);
    const worldRadius = (Math.max(rect.width, rect.height) / Math.max(scale, 0.03)) * 2.5 + 800;
    const isEmbeddedCanvas = Boolean(leaf?.containerEl?.closest?.(".cozy-nest-canvas-native-host"));
    if (!isEmbeddedCanvas && direct && Math.hypot(direct.x - center.x, direct.y - center.y) <= worldRadius) {
      return direct;
    }

    // Algunos Canvas incrustados calculan posFromEvt usando el scroll completo
    // del dashboard y devuelven coordenadas a miles de unidades. En ese caso
    // reconstruimos el punto desde el centro visible y el zoom real.
    const clientX = Number(event?.clientX);
    const clientY = Number(event?.clientY);
    if (!Number.isFinite(clientX) || !Number.isFinite(clientY)) return center;
    return {
      x: center.x + ((clientX - (rect.left + rect.width / 2)) / Math.max(scale, 0.03)),
      y: center.y + ((clientY - (rect.top + rect.height / 2)) / Math.max(scale, 0.03)),
    };
  }

  handleManagedCanvasImageDragOver(event) {
    if (!this.isManagedCanvasImageDataTransfer(event?.dataTransfer)) return false;
    const target = event?.target instanceof Element ? event.target : null;
    if (!target?.closest?.(".cozy-nest-canvas-native-host")) return false;
    const leaf = this.getCanvasLeafFromEventTarget(event?.target);
    if (!leaf) return false;
    event.preventDefault();
    event.stopImmediatePropagation();
    try { event.dataTransfer.dropEffect = "copy"; } catch (_) {}
    this.clearAllDashboardDropPreviews();
    return true;
  }

  async handleManagedCanvasImageDrop(event) {
    if (!this.isManagedCanvasImageDataTransfer(event?.dataTransfer)) return false;
    const target = event?.target instanceof Element ? event.target : null;
    if (!target?.closest?.(".cozy-nest-canvas-native-host")) return false;
    const leaf = this.getCanvasLeafFromEventTarget(event?.target);
    const canvas = leaf?.view?.canvas;
    const canvasFile = leaf?.view?.file;
    if (!canvas || !(canvasFile instanceof TFile) || canvasFile.extension !== "canvas") return false;

    event.preventDefault();
    event.stopImmediatePropagation();
    this.clearAllDashboardDropPreviews();
    const position = this.getCanvasDropPosition(canvas, leaf, event);
    const signature = this.getCanvasImageDropSignature(event.dataTransfer, canvasFile);
    const now = Date.now();
    if (signature && this.lastCanvasImageDrop?.key === signature && now - this.lastCanvasImageDrop.at < 900) {
      return true;
    }
    this.lastCanvasImageDrop = { key: signature, at: now };

    const entries = await this.resolveDroppedEntriesWithWebImages(event.dataTransfer);
    const imageFile = entries.find((entry) => this.isSupportedImageFile(entry));
    if (!imageFile) {
      new Notice("No pude descargar esa imagen. Prueba arrastrando la imagen directamente, no el enlace de la pagina.");
      return true;
    }
    await this.addImageToCanvasFile(canvasFile, imageFile, {
      liveCanvas: canvas,
      canvasPosition: position,
    });
    return true;
  }

  prepareCanvasImageNode(node) {
    const data = typeof node?.getData === "function" ? node.getData() : null;
    if (data?.type !== "file") return false;
    const filePath = String(data.file || "").split("#")[0].trim();
    const file = filePath ? this.app.vault.getAbstractFileByPath(filePath) : null;
    if (!this.isSupportedImageFile(file)) return false;

    node.nodeEl?.addClass?.("cozy-nest-canvas-image-node");
    const content = node.contentEl || node.nodeEl?.querySelector?.(".canvas-node-content") || null;
    const image = content?.querySelector?.("img") || node.nodeEl?.querySelector?.("img") || null;
    if (content instanceof HTMLElement) content.addClass("cozy-nest-canvas-image-content");
    if (image) {
      const imageEmbed = image.closest?.(".image-embed, .media-embed") || null;
      [content, imageEmbed].filter((element) => element instanceof HTMLElement).forEach((element) => {
        element.style.setProperty("width", "100%", "important");
        element.style.setProperty("height", "100%", "important");
        element.style.setProperty("min-width", "0", "important");
        element.style.setProperty("min-height", "0", "important");
      });
      image.style.setProperty("display", "block");
      image.style.setProperty("width", "100%", "important");
      image.style.setProperty("height", "100%", "important");
      image.style.setProperty("min-width", "0", "important");
      image.style.setProperty("min-height", "0", "important");
      image.style.setProperty("max-width", "none", "important");
      image.style.setProperty("max-height", "none", "important");
      image.style.setProperty("object-fit", "contain", "important");
    }
    const storedRatio = Number(data.nestBoardImageAspectRatio || 0);
    const naturalRatio = image?.naturalWidth > 0 && image?.naturalHeight > 0
      ? image.naturalWidth / image.naturalHeight
      : 0;
    const ratio = naturalRatio || storedRatio;
    if (Number.isFinite(ratio) && ratio > 0.05 && ratio < 20) {
      node.nodeEl?.style?.setProperty?.("--cozy-canvas-image-aspect", String(ratio));
    }
    return true;
  }

  prepareCanvasLeafImageNodes(leaf) {
    const canvas = leaf?.view?.canvas;
    const nodeValues = canvas?.nodes?.values?.();
    if (!nodeValues) {
      return;
    }
    Array.from(nodeValues).forEach((node) => {
      if (!this.prepareCanvasImageNode(node)) return;
      const image = node.contentEl?.querySelector?.("img") || node.nodeEl?.querySelector?.("img") || null;
      if (image && !image.dataset.cozyNestGlobalAspectRatioBound) {
        image.dataset.cozyNestGlobalAspectRatioBound = "true";
        image.addEventListener("load", () => this.prepareCanvasImageNode(node), { once: true });
      }
    });
  }

  prepareOpenCanvasImageNodes() {
    this.getOpenCanvasLeaves()
      .filter((leaf) => leaf?.containerEl?.closest?.(".cozy-nest-canvas-native-host"))
      .forEach((leaf) => this.prepareCanvasLeafImageNodes(leaf));
  }

  scheduleOpenCanvasImageScaling() {
    if (!(this.canvasImageScanTimers instanceof Set)) {
      this.canvasImageScanTimers = new Set();
    }
    this.canvasImageScanTimers.forEach((timer) => window.clearTimeout(timer));
    this.canvasImageScanTimers.clear();
    [0, 160].forEach((delay) => {
      const timer = window.setTimeout(() => {
        this.canvasImageScanTimers.delete(timer);
        this.prepareOpenCanvasImageNodes();
      }, delay);
      this.canvasImageScanTimers.add(timer);
    });
  }

  async addImageToCanvasFile(canvasFile, imageFile, options = {}) {
    if (!(canvasFile instanceof TFile) || canvasFile.extension !== "canvas" || !this.isSupportedImageFile(imageFile)) {
      return false;
    }
    if (!this.canWriteVault("agregar esta imagen al Canvas")) {
      return false;
    }

    let ratio = 1.5;
    try {
      ratio = await this.readImageAspectRatio(this.app.vault.getResourcePath(imageFile));
    } catch (_) {}
    ratio = clamp(Number(ratio) || 1.5, 0.05, 20);
    let width = 360;
    let height = width / ratio;
    const maxDimension = 520;
    if (height > maxDimension) {
      height = maxDimension;
      width = height * ratio;
    }
    if (width > maxDimension) {
      width = maxDimension;
      height = width / ratio;
    }
    width = Math.max(80, Math.round(width));
    height = Math.max(80, Math.round(height));

    const liveCanvas = options?.liveCanvas;
    if (liveCanvas && typeof liveCanvas.createFileNode === "function") {
      try {
        const position = options?.canvasPosition
          || (typeof liveCanvas.posCenter === "function" ? liveCanvas.posCenter() : { x: 0, y: 0 });
        const node = liveCanvas.createFileNode({
          pos: position,
          position: "center",
          size: { width, height },
          file: imageFile,
          save: true,
          focus: true,
        });
        if (!node) {
          throw new Error("Canvas no devolvio el nodo creado");
        }
        node.unknownData = {
          ...(node.unknownData || {}),
          nestBoardImageAspectRatio: ratio,
        };
        node.nodeEl?.addClass?.("cozy-nest-canvas-image-node");
        this.prepareCanvasImageNode(node);
        liveCanvas.requestSave?.();
        this.scheduleOpenCanvasImageScaling();
        new Notice("Imagen agregada al Canvas.");
        return true;
      } catch (error) {
        console.warn("[cozy-nest] No se pudo crear el nodo de imagen en el Canvas abierto; uso guardado directo.", error);
      }
    }

    let canvasData = null;
    try {
      canvasData = JSON.parse(await this.app.vault.cachedRead(canvasFile));
    } catch (error) {
      console.warn("[cozy-nest] No se pudo leer el Canvas para agregar la imagen.", error);
      new Notice("No pude leer este Canvas.");
      return false;
    }
    if (!canvasData || typeof canvasData !== "object" || Array.isArray(canvasData)) {
      return false;
    }
    if (!Array.isArray(canvasData.nodes)) canvasData.nodes = [];
    if (!Array.isArray(canvasData.edges)) canvasData.edges = [];

    const existingBottom = canvasData.nodes.reduce((bottom, node) => (
      Math.max(bottom, Number(node?.y || 0) + Math.max(0, Number(node?.height || 0)))
    ), -80);
    const existingLeft = canvasData.nodes.reduce((left, node) => Math.min(left, Number(node?.x || 0)), 0);
    canvasData.nodes.push({
      id: createEntityId("web-image").replace(/[^a-z0-9]/giu, "").slice(-20),
      type: "file",
      file: imageFile.path,
      x: existingLeft,
      y: existingBottom + 80,
      width,
      height,
      nestBoardImageAspectRatio: ratio,
    });

    await this.app.vault.modify(canvasFile, `${JSON.stringify(canvasData, null, 2)}\n`);
    new Notice("Imagen agregada al Canvas.");
    return true;
  }

  async addItemsToPanel(panelId, entries) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId);
    if (!panel || !panelTypeSupportsItems(panel.type)) {
      return;
    }

    const normalizedEntries = (Array.isArray(entries) ? entries : [])
      .map((entry) => {
        if (panel.type === "canvas_board") {
          if (entry instanceof TFile && (entry.extension === "canvas" || this.isSupportedImageFile(entry))) {
            return { kind: "file", path: entry.path };
          }
          return null;
        }
        if (entry instanceof TFolder) {
          return { kind: "folder", path: entry.path };
        }
        if (entry instanceof TFile) {
          return { kind: "file", path: entry.path };
        }
        return null;
      })
      .filter(Boolean);

    if (!normalizedEntries.length) {
      new Notice(panel.type === "canvas_board"
        ? "Arrastra uno o mas archivos .canvas o imagenes a esta ventana."
        : "No encontre contenido valido para soltar en esta ventana.");
      return;
    }

    const nextItems = normalizePanelItems([...(panel.items || []), ...normalizedEntries]);
    const added = nextItems.length - (panel.items || []).length;
    if (!added) {
      new Notice("Ese contenido ya estaba dentro de la ventana.");
      return;
    }

    if (panel.type === "collection") {
      if (!(this.pendingCollectionAutoFitPanelIds instanceof Set)) {
        this.pendingCollectionAutoFitPanelIds = new Set();
      }
      this.pendingCollectionAutoFitPanelIds.add(panelId);
    }
    await this.updatePanel(panelId, { items: nextItems });
    new Notice(added === 1 ? "Contenido agregado a la ventana." : `${added} elementos agregados a la ventana.`);
  }

  async removePanelItem(panelId, itemId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId);
    if (!panel || !panelTypeSupportsItems(panel.type)) {
      return;
    }

    await this.updatePanel(panelId, {
      items: (panel.items || []).filter((item) => item.id !== itemId),
    });
  }

  async addActiveFileToPanel(panelId) {
    const panel = this.settings.panelLayout.find((item) => item.id === panelId);
    if (!panel || !panelTypeSupportsItems(panel.type)) {
      return;
    }
    const activeFile = this.app.workspace.getActiveFile();
    if (!(activeFile instanceof TFile)) {
      new Notice("Abre una nota, imagen o canvas y despues usa Activo.");
      return;
    }
    if (panel.type === "canvas_board" && activeFile.extension !== "canvas") {
      new Notice("Esta ventana mural solo acepta archivos .canvas.");
      return;
    }
    await this.addItemsToPanel(panelId, [activeFile]);
  }

  async removePanel(panelId) {
    this.settings.panelLayout = this.settings.panelLayout.filter((panel) => panel.id !== panelId);
    this.settings.panelColumns = this.cleanupPanelColumns(this.settings.panelLayout, this.settings.panelColumns);
    await this.savePluginSettings({ silent: true });
    this.removePanelViews(panelId);
  }

  async resizePanelColumns(leftColumnId, rightColumnId, leftWidth, rightWidth) {
    this.settings.panelColumns = this.settings.panelColumns.map((column) => {
      if (column.id === leftColumnId) {
        return { ...column, width: clamp(Number(leftWidth), 220, 980) };
      }
      if (column.id === rightColumnId) {
        return { ...column, width: clamp(Number(rightWidth), 220, 980) };
      }
      return column;
    });
    await this.savePluginSettings();
  }

  async reorderPanel(panelId, direction) {
    const panels = [...this.settings.panelLayout];
    const index = panels.findIndex((panel) => panel.id === panelId);
    if (index < 0) {
      return;
    }

    const panel = panels[index];
    const sameColumnIndexes = panels
      .map((item, itemIndex) => ({ item, itemIndex }))
      .filter(({ item }) => item.column === panel.column)
      .map(({ itemIndex }) => itemIndex);
    const positionInColumn = sameColumnIndexes.indexOf(index);
    const nextPosition = positionInColumn + direction;
    if (nextPosition < 0 || nextPosition >= sameColumnIndexes.length) {
      return;
    }

    const targetIndex = sameColumnIndexes[nextPosition];
    [panels[index], panels[targetIndex]] = [panels[targetIndex], panels[index]];
    this.settings.panelLayout = panels;
    await this.savePluginSettings();
  }

  async movePanelToColumn(panelId, direction) {
    const columns = ["left", "center", "right"];
    const panels = [...this.settings.panelLayout];
    const index = panels.findIndex((panel) => panel.id === panelId);
    if (index < 0) {
      return;
    }

    const panel = panels[index];
    const currentColumnIndex = columns.indexOf(panel.column);
    const nextColumnIndex = clamp(currentColumnIndex + direction, 0, columns.length - 1);
    const nextColumn = columns[nextColumnIndex];
    if (nextColumn === panel.column) {
      return;
    }

    panels[index] = {
      ...panel,
      column: nextColumn,
    };
    this.settings.panelLayout = panels;
    await this.savePluginSettings();
  }

  async movePanelRelative(panelId, targetPanelId = "", targetColumn = "", placement = "after") {
    const panels = [...this.settings.panelLayout];
    const sourceIndex = panels.findIndex((panel) => panel.id === panelId);
    if (sourceIndex < 0) {
      return;
    }

    const [movingPanel] = panels.splice(sourceIndex, 1);
    const nextColumn = this.resolvePanelColumnForNewPanel(targetColumn || movingPanel.column);
    movingPanel.column = nextColumn;

    let insertIndex = panels.length;
    if (targetPanelId) {
      const safeTargetIndex = panels.findIndex((panel) => panel.id === targetPanelId);
      if (safeTargetIndex >= 0) {
        insertIndex = placement === "after" ? safeTargetIndex + 1 : safeTargetIndex;
      }
    } else {
      const columnIndexes = panels
        .map((panel, index) => (panel.column === nextColumn ? index : -1))
        .filter((index) => index >= 0);
      if (columnIndexes.length) {
        insertIndex = columnIndexes[columnIndexes.length - 1] + 1;
      }
    }

    panels.splice(insertIndex, 0, movingPanel);
    this.settings.panelLayout = panels;
    this.settings.panelColumns = this.cleanupPanelColumns(panels, this.settings.panelColumns);
    await this.savePluginSettings();
  }

  async movePanelToNewColumnRelative(panelId, targetColumnId = "", position = "after") {
    const panels = [...this.settings.panelLayout];
    const sourceIndex = panels.findIndex((panel) => panel.id === panelId);
    if (sourceIndex < 0) {
      return;
    }

    const [movingPanel] = panels.splice(sourceIndex, 1);
    const currentColumns = normalizePanelColumns(this.settings.panelColumns, panels, DEFAULT_PANEL_COLUMNS);
    const safeTargetColumnId = this.resolvePanelColumnForNewPanel(targetColumnId || movingPanel.column);
    const targetColumnIndex = currentColumns.findIndex((column) => column.id === safeTargetColumnId);
    const sourceColumn = currentColumns.find((column) => column.id === movingPanel.column);
    const targetColumn = currentColumns[targetColumnIndex] || sourceColumn || currentColumns[0];
    const nextColumnId = createEntityId("column");
    const nextColumn = {
      id: nextColumnId,
      width: clamp(Number(sourceColumn?.width ?? targetColumn?.width ?? 320), 220, 980),
    };

    const insertColumnIndex = targetColumnIndex < 0
      ? currentColumns.length
      : position === "before"
        ? targetColumnIndex
        : targetColumnIndex + 1;
    currentColumns.splice(insertColumnIndex, 0, nextColumn);
    movingPanel.column = nextColumnId;

    let insertIndex = panels.length;
    if (targetColumn) {
      if (position === "before") {
        insertIndex = panels.findIndex((panel) => panel.column === targetColumn.id);
        if (insertIndex < 0) {
          insertIndex = panels.length;
        }
      } else {
        const targetIndexes = panels
          .map((panel, index) => (panel.column === targetColumn.id ? index : -1))
          .filter((index) => index >= 0);
        insertIndex = targetIndexes.length ? targetIndexes[targetIndexes.length - 1] + 1 : panels.length;
      }
    }

    panels.splice(insertIndex, 0, movingPanel);
    this.settings.panelLayout = panels;
    this.settings.panelColumns = this.cleanupPanelColumns(panels, currentColumns);
    await this.savePluginSettings();
  }

  openSettings() {
    if (!this.app.setting) return;
    this.app.setting.open();
    this.app.setting.openTabById(this.manifest.id);
  }

  getLanguage() {
    return normalizeLanguage(this.settings?.language, DEFAULT_SETTINGS.language);
  }

  applyLanguageContentDefaults(language) {
    if (!this.settings) {
      return false;
    }
    const useEnglish = normalizeLanguage(language, DEFAULT_SETTINGS.language) === "en";
    let changed = false;
    ["subtitle", "noteTemplate", "journalTemplate", "taskTemplate"].forEach((key) => {
      const sourceValue = useEnglish ? DEFAULT_SETTINGS[key] : ENGLISH_DEFAULT_CONTENT[key];
      const targetValue = useEnglish ? ENGLISH_DEFAULT_CONTENT[key] : DEFAULT_SETTINGS[key];
      if (this.settings[key] === sourceValue) {
        this.settings[key] = targetValue;
        changed = true;
      }
    });
    return changed;
  }

  async setLanguage(value) {
    const nextLanguage = normalizeLanguage(value, DEFAULT_SETTINGS.language);
    this.applyLanguageContentDefaults(nextLanguage);
    this.settings.language = nextLanguage;
    await this.savePluginSettings({ silent: true });

    const openLabel = this.t("Abrir NestBoard");
    if (this.ribbonIconEl instanceof HTMLElement) {
      this.ribbonIconEl.setAttribute("aria-label", openLabel);
      this.ribbonIconEl.setAttribute("title", openLabel);
    }

    const commandLabels = {
      "open-cozy-dashboard": "Abrir NestBoard",
      "create-cozy-note": "Crear nota desde NestBoard",
      "open-todays-journal": "Abrir journal de hoy desde NestBoard",
    };
    Object.entries(commandLabels).forEach(([commandId, label]) => {
      const command = this.app.commands?.commands?.[`${this.manifest.id}:${commandId}`];
      if (command) {
        command.name = this.t(label);
      }
    });
  }

  getLocale() {
    return this.getLanguage() === "en" ? "en-US" : LOCALE;
  }

  t(value) {
    const rawValue = String(value ?? "");
    if (!rawValue || this.getLanguage() !== "en") {
      return rawValue;
    }
    const match = rawValue.match(/^(\s*)([\s\S]*?)(\s*)$/u);
    const leading = match?.[1] || "";
    const core = match?.[2] || rawValue;
    const trailing = match?.[3] || "";
    const exact = I18N_EN_EXTRA[core] || I18N_EN[core] || I18N_EN_NORMALIZED[normalizeTranslationKey(core)];
    if (exact) {
      return `${leading}${exact}${trailing}`;
    }
    for (const [pattern, replacement] of I18N_EN_RULES) {
      if (pattern.test(core)) {
        pattern.lastIndex = 0;
        return `${leading}${core.replace(pattern, replacement)}${trailing}`;
      }
    }
    return rawValue;
  }

  translateElement(rootEl, options = {}) {
    if (!(rootEl instanceof HTMLElement) || this.getLanguage() !== "en" || typeof document === "undefined") {
      return;
    }

    const excludedSelector = [
      ".markdown-rendered",
      "[contenteditable='true']",
      ".cozy-nest-quick-draft-editor",
      ".cozy-nest-embedded-leaf",
      ".cozy-nest-native-graph-host",
      ".cozy-nest-canvas-native-host",
    ].join(", ");
    const isExcluded = (element) => (
      element instanceof Element
      && (element.matches(excludedSelector) || Boolean(element.closest(excludedSelector)))
    );
    const translateNodeValue = (value) => {
      const translated = this.t(value);
      return translated === value ? value : translated;
    };

    const nodeFilter = typeof NodeFilter !== "undefined" ? NodeFilter : (typeof window !== "undefined" ? window.NodeFilter : null);
    if (nodeFilter) {
      const walker = document.createTreeWalker(rootEl, nodeFilter.SHOW_TEXT, {
        acceptNode: (node) => {
          const parent = node.parentElement;
          if (!parent || !String(node.nodeValue || "").trim()) {
            return nodeFilter.FILTER_REJECT;
          }
           if (["SCRIPT", "STYLE", "TEXTAREA", "CODE", "PRE"].includes(parent.tagName)) {
             return nodeFilter.FILTER_REJECT;
           }
          if (isExcluded(parent)) {
            return nodeFilter.FILTER_REJECT;
          }
          return nodeFilter.FILTER_ACCEPT;
        },
      });
      const textNodes = [];
      while (walker.nextNode()) {
        textNodes.push(walker.currentNode);
      }
      textNodes.forEach((node) => {
        const translated = translateNodeValue(node.nodeValue);
        if (translated !== node.nodeValue) {
          node.nodeValue = translated;
        }
      });
    }

    const attributeElements = [];
    if (rootEl.matches("[title], [aria-label], [placeholder]")) {
      attributeElements.push(rootEl);
    }
    rootEl.querySelectorAll("[title], [aria-label], [placeholder]").forEach((element) => {
      attributeElements.push(element);
    });
    attributeElements.forEach((element) => {
      if (isExcluded(element)) {
        return;
      }
      ["title", "aria-label", "placeholder"].forEach((attrName) => {
        const value = element.getAttribute(attrName);
        if (value) {
          const translated = translateNodeValue(value);
          if (translated !== value) {
            element.setAttribute(attrName, translated);
          }
        }
      });
    });

    if (options?.observe !== false && !rootEl._nestBoardTranslationObserver && typeof MutationObserver !== "undefined") {
      const observerOptions = {
        childList: true,
        subtree: true,
        characterData: true,
        attributes: true,
        attributeFilter: ["title", "aria-label", "placeholder"],
      };
      const observer = new MutationObserver((records) => {
        observer.disconnect();
        const changedRoots = new Set();
        records.forEach((record) => {
          if (record.type === "attributes" && record.target instanceof HTMLElement) {
            changedRoots.add(record.target);
            return;
          }
          if (record.type === "characterData" && record.target?.parentElement instanceof HTMLElement) {
            changedRoots.add(record.target.parentElement);
            return;
          }
          Array.from(record.addedNodes || []).forEach((node) => {
            if (node instanceof HTMLElement) {
              changedRoots.add(node);
            } else if (node?.parentElement instanceof HTMLElement) {
              changedRoots.add(node.parentElement);
            }
          });
        });
        changedRoots.forEach((changedRoot) => {
          if (rootEl.contains(changedRoot) && !isExcluded(changedRoot)) {
            this.translateElement(changedRoot, { observe: false });
          }
        });
        observer.observe(rootEl, observerOptions);
      });
      rootEl._nestBoardTranslationObserver = observer;
      observer.observe(rootEl, observerOptions);
    }
  }

  async resolvePluginResourceRoot(options = {}) {
    if (this.pluginResourceRoot && options?.force !== true) {
      return this.pluginResourceRoot;
    }

    const pluginsRoot = normalizePath(`${this.app.vault.configDir}/plugins`);
    const expectedId = String(this.manifest?.id || "nest-board").trim();
    const candidates = [];
    const addCandidate = (value) => {
      const normalized = normalizePath(String(value || "").trim());
      if (normalized && !candidates.includes(normalized)) candidates.push(normalized);
    };
    addCandidate(this.manifest?.dir);
    addCandidate(`${pluginsRoot}/${expectedId}`);

    try {
      const listing = await this.app.vault.adapter.list(pluginsRoot);
      (listing?.folders || []).forEach(addCandidate);
    } catch (error) {
      console.warn(`[${expectedId}] No pude revisar las carpetas instaladas de plugins.`, error);
    }

    for (const root of candidates) {
      try {
        const manifestPath = resolveRelativePath(root, "manifest.json");
        const rawManifest = await this.app.vault.adapter.read(manifestPath);
        const parsedManifest = JSON.parse(rawManifest);
        if (String(parsedManifest?.id || "").trim() === expectedId) {
          this.pluginResourceRoot = root;
          return root;
        }
      } catch (_) {
        // La carpeta puede pertenecer a otro plugin o no contener un manifest valido.
      }
    }

    const manifestDirectory = String(this.manifest?.dir || "").trim();
    this.pluginResourceRoot = manifestDirectory
      ? normalizePath(manifestDirectory)
      : normalizePath(`${pluginsRoot}/${expectedId}`);
    return this.pluginResourceRoot;
  }

  getPluginResourcePath(relativePath = "") {
    const manifestDirectory = String(this.manifest?.dir || "").trim();
    const pluginRoot = this.pluginResourceRoot
      || (manifestDirectory
        ? normalizePath(manifestDirectory)
        : normalizePath(`${this.app.vault.configDir}/plugins/${this.manifest?.id || "nest-board"}`));
    return relativePath ? resolveRelativePath(pluginRoot, relativePath) : pluginRoot;
  }

  getAvailableThemePacks() {
    return Array.isArray(this.themePacks) && this.themePacks.length
      ? this.themePacks
      : BUILTIN_THEME_PACKS
        .map((pack) => normalizeThemePack(pack, { basePath: this.getPluginResourcePath() }))
        .filter((pack) => !HIDDEN_THEME_PACK_IDS.has(pack.id));
  }

  getActiveThemePack() {
    const packs = this.themePackMap instanceof Map
      ? this.themePackMap
      : new Map(this.getAvailableThemePacks().map((pack) => [pack.id, pack]));
    return packs.get(this.settings.themePackId)
      || packs.get(getDefaultThemePackId())
      || this.getAvailableThemePacks()[0]
      || normalizeThemePack({ id: getDefaultThemePackId(), label: "Lo-fi Cafe", assets: {}, tokens: {} }, { basePath: this.getPluginResourcePath() });
  }

  getThemePackLabel(themePackId) {
    return this.getAvailableThemePacks().find((pack) => pack.id === themePackId)?.label || "Lo-fi Cafe";
  }

  getThemePackAssetConfig(kind, detail = "") {
    const pack = this.getActiveThemePack();
    const packAssets = pack?.assets || {};
    let entry = null;

    if (kind === "decoration") {
      entry = packAssets.decorations?.[detail] || null;
    } else {
      entry = packAssets[kind] || null;
    }

    if (entry && typeof entry === "object" && !Array.isArray(entry) && entry.src) {
      return entry;
    }

    const fallbackPath = (() => {
      if (kind === "notebookCover") return "";
      if (kind === "panelMain") return this.getPluginResourcePath("assets/panel-main-window.png");
      if (kind === "panelSide") return this.getPluginResourcePath("assets/panel-side-window.png");
      if (kind === "headerFrame") return "";
      if (kind === "headerBackground") return "";
      if (kind === "boardBackground") return "";
      if (kind === "dashboardOverlay") return "";
      if (kind === "chipFrame") return "";
      if (kind === "buttonFrame") return "";
      if (kind === "iconButtonFrame") return "";
      if (kind === "stickyNoteSm") return "";
      if (kind === "stickyNoteMd") return "";
      if (kind === "stickyNoteLg") return "";
      if (kind === "petHelper") return this.getPluginResourcePath("assets/cozy-kawaii-helper.png");
      if (kind === "decoration") {
        const definition = getDecorationDefinition(detail);
        return this.getPluginResourcePath(`assets/${definition.asset}`);
      }
      return "";
    })();

    return fallbackPath
      ? normalizeThemePackAssetEntry({ src: fallbackPath }, "")
      : normalizeThemePackAssetEntry(null, "");
  }

  getThemePackAssetPath(kind, detail = "") {
    return this.getThemePackAssetConfig(kind, detail)?.src || "";
  }

  getThemePackAssetUrl(kind, detail = "") {
    const assetPath = this.getThemePackAssetPath(kind, detail);
    return assetPath ? this.app.vault.adapter.getResourcePath(assetPath) : "";
  }

  clearThemeFrameAsset(targetEl) {
    if (!(targetEl instanceof HTMLElement)) {
      return;
    }

    targetEl.removeClass("is-theme-framed");
    [
      "--cozy-theme-frame-source",
      "--cozy-theme-frame-slice",
      "--cozy-theme-frame-border",
      "--cozy-theme-frame-inset",
      "--cozy-theme-frame-repeat",
      "--cozy-theme-frame-radius",
      "--cozy-theme-frame-shadow",
      "--cozy-theme-min-width",
      "--cozy-theme-min-height",
    ].forEach((name) => targetEl.style.removeProperty(name));
  }

  applyThemeFrameAsset(targetEl, kind, options = {}) {
    if (!(targetEl instanceof HTMLElement)) {
      return;
    }

    const primaryConfig = this.getThemePackAssetConfig(kind);
    const fallbackConfig = options.fallbackKind ? this.getThemePackAssetConfig(options.fallbackKind) : null;
    const config = primaryConfig?.src ? primaryConfig : fallbackConfig;
    const assetUrl = config?.src ? this.app.vault.adapter.getResourcePath(config.src) : "";

    if (!assetUrl || config?.frameMode !== "nine-slice") {
      this.clearThemeFrameAsset(targetEl);
      return;
    }

    const slice = normalizeInsetBox(config.slice, 0);
    const border = normalizeInsetBox(config.border || config.slice, 0);
    const contentInset = normalizeInsetBox(config.contentInset || config.border || config.slice, 0);
    const radius = Number.isFinite(Number(config.radius)) && Number(config.radius) >= 0
      ? Number(config.radius)
      : Number(options.defaultRadius || 0);
    const sliceValue = `${slice.top} ${slice.right} ${slice.bottom} ${slice.left}${config.fill === false ? "" : " fill"}`;

    targetEl.addClass("is-theme-framed");
    targetEl.style.setProperty("--cozy-theme-frame-source", `url("${assetUrl}")`);
    targetEl.style.setProperty("--cozy-theme-frame-slice", sliceValue);
    targetEl.style.setProperty("--cozy-theme-frame-border", `${border.top}px ${border.right}px ${border.bottom}px ${border.left}px`);
    targetEl.style.setProperty("--cozy-theme-frame-inset", `${contentInset.top}px ${contentInset.right}px ${contentInset.bottom}px ${contentInset.left}px`);
    targetEl.style.setProperty("--cozy-theme-frame-repeat", config.repeat || "stretch");
    targetEl.style.setProperty("--cozy-theme-frame-radius", `${radius}px`);
    if (config.shadow) {
      targetEl.style.setProperty("--cozy-theme-frame-shadow", config.shadow);
    } else {
      targetEl.style.removeProperty("--cozy-theme-frame-shadow");
    }
    if (config.minSize?.width) {
      targetEl.style.setProperty("--cozy-theme-min-width", `${config.minSize.width}px`);
    } else {
      targetEl.style.removeProperty("--cozy-theme-min-width");
    }
    if (config.minSize?.height) {
      targetEl.style.setProperty("--cozy-theme-min-height", `${config.minSize.height}px`);
    } else {
      targetEl.style.removeProperty("--cozy-theme-min-height");
    }
  }

  /**
   * Resuelve la configuracion efectiva de fondo segun el modo elegido.
   * Modos:
   *   - "auto"     → hereda del theme pack activo (si el theme declara `boardBackground`).
   *   - "image"    → usa `boardBackgroundImagePath` si esta; si no, nada.
   *   - "color"    → color pleno de `boardBackgroundColor1`.
   *   - "gradient" → linear-gradient de color1 → color2 con angulo.
   * Devuelve { backgroundImage, posX, posY } o null si no hay fondo a pintar.
   */
  resolveBoardBackground() {
    const mode = this.settings.boardBackgroundMode || "auto";
    // Helper: arma el background-image string a partir de un preset tipico.
    const fromPreset = (preset) => {
      if (!preset || typeof preset !== "object") return null;
      if (preset.mode === "color" && preset.color1) {
        return { backgroundImage: `linear-gradient(${preset.color1}, ${preset.color1})`, posX: "50%", posY: "50%" };
      }
      if (preset.mode === "gradient" && preset.color1 && preset.color2) {
        const angle = Number.isFinite(Number(preset.angle)) ? Number(preset.angle) : 135;
        return { backgroundImage: `linear-gradient(${angle}deg, ${preset.color1}, ${preset.color2})`, posX: "50%", posY: "50%" };
      }
      return null;
    };

    if (mode === "auto") {
      // Primero vemos si el theme pack activo tiene una imagen o un preset de color/gradient.
      const themeUrl = this.getThemePackAssetUrl("boardBackground");
      if (themeUrl) {
        return {
          backgroundImage: `url("${themeUrl}")`,
          posX: `${this.settings.boardBackgroundPositionX}%`,
          posY: `${this.settings.boardBackgroundPositionY}%`,
        };
      }
      const pack = this.getActiveThemePack();
      const preset = pack?.boardBackground || pack?.tokens?.shared?.boardBackground || null;
      return fromPreset(preset);
    }

    if (mode === "image") {
      const url = this.getBoardBackgroundUrl();
      if (url) {
        return {
          backgroundImage: `url("${url}")`,
          posX: `${this.settings.boardBackgroundPositionX}%`,
          posY: `${this.settings.boardBackgroundPositionY}%`,
        };
      }
      return null;
    }

    if (mode === "color") {
      const c = this.settings.boardBackgroundColor1 || "#f5e8cf";
      return { backgroundImage: `linear-gradient(${c}, ${c})`, posX: "50%", posY: "50%" };
    }

    if (mode === "gradient") {
      const c1 = this.settings.boardBackgroundColor1 || "#f5e8cf";
      const c2 = this.settings.boardBackgroundColor2 || "#d78a55";
      const angle = Number.isFinite(Number(this.settings.boardBackgroundGradientAngle))
        ? Number(this.settings.boardBackgroundGradientAngle)
        : 135;
      return { backgroundImage: `linear-gradient(${angle}deg, ${c1}, ${c2})`, posX: "50%", posY: "50%" };
    }

    return null;
  }

  applyThemeBackdrop(targetEl) {
    if (!(targetEl instanceof HTMLElement)) {
      return;
    }

    const backdrop = this.resolveBoardBackground();
    const overlayUrl = this.getThemePackAssetUrl("dashboardOverlay");

    targetEl.toggleClass("has-theme-board-background", Boolean(backdrop));
    targetEl.toggleClass("has-theme-dashboard-overlay", Boolean(overlayUrl));

    if (backdrop) {
      targetEl.style.setProperty("--cozy-board-background-image", backdrop.backgroundImage);
      targetEl.style.setProperty("--cozy-board-background-pos-x", backdrop.posX);
      targetEl.style.setProperty("--cozy-board-background-pos-y", backdrop.posY);
    } else {
      targetEl.style.removeProperty("--cozy-board-background-image");
      targetEl.style.removeProperty("--cozy-board-background-pos-x");
      targetEl.style.removeProperty("--cozy-board-background-pos-y");
    }

    if (overlayUrl) {
      targetEl.style.setProperty("--cozy-dashboard-overlay-image", `url("${overlayUrl}")`);
    } else {
      targetEl.style.removeProperty("--cozy-dashboard-overlay-image");
    }
  }

  applyThemePackTokens(targetEl) {
    if (!(targetEl instanceof HTMLElement)) {
      return;
    }
    const themePack = this.getActiveThemePack();
    const mode = document.body.classList.contains("theme-dark") ? "dark" : "light";
    const tokens = {
      ...(themePack?.tokens?.shared || {}),
      ...(themePack?.tokens?.[mode] || {}),
    };

    Object.entries(tokens).forEach(([name, value]) => {
      targetEl.style.setProperty(name, value);
    });
  }

  getThemeLabel(themeId) {
    return THEME_PRESETS.find((preset) => preset.id === themeId)?.label || "Miel";
  }

  hashValue(value) {
    return Array.from(String(value || "")).reduce((total, char) => total + char.charCodeAt(0), 0);
  }

  getNotebookStyle(folderPath) {
    const safeFolder = normalizeFolderPath(folderPath, "");
    if (!safeFolder) {
      return null;
    }
    return this.settings.notebookStyles?.[safeFolder] || null;
  }

  getThemeNotebookPaletteBases() {
    const activeThemePack = this.getActiveThemePack();
    const mode = document.body.classList.contains("theme-dark") ? "dark" : "light";
    const themeTokens = {
      ...(activeThemePack?.tokens?.shared || {}),
      ...(activeThemePack?.tokens?.[mode] || {}),
    };
    const seen = new Set();
    return [
      themeTokens["--cozy-accent"],
      themeTokens["--cozy-accent-2"],
      themeTokens["--cozy-accent-3"],
      themeTokens["--cozy-group-1"],
      themeTokens["--cozy-group-2"],
      themeTokens["--cozy-group-3"],
      ...(activeThemePack?.previewSwatches || []),
    ]
      .map((value) => normalizeOptionalColorHex(value))
      .filter((value) => value && !seen.has(value) && seen.add(value));
  }

  buildNotebookPalette(baseColor) {
    const safeBaseColor = normalizeColorHex(baseColor, NOTEBOOK_PALETTES[0].cover);
    const isDark = document.body.classList.contains("theme-dark");
    const cover = mixHex(safeBaseColor, isDark ? "#161015" : "#fff5e7", isDark ? 0.16 : 0.12);
    return {
      cover,
      cover2: mixHex(cover, isDark ? "#050307" : "#3a2113", isDark ? 0.34 : 0.24),
      spine: mixHex(safeBaseColor, isDark ? "#040206" : "#1a0f08", 0.58),
      band: mixHex(safeBaseColor, isDark ? "#f2d48c" : "#f6dd9b", 0.42),
      ink: getReadableInk(cover),
      page: getReadableInk(cover),
    };
  }

  usesColorableNotebookArt() {
    return Array.isArray(NOTEBOOK_ART_THEME_STYLES[this.settings.themePackId]);
  }

  getNotebookStyleVariant(folderPath, index = 0) {
    const themeStyles = NOTEBOOK_ART_THEME_STYLES[this.settings.themePackId] || [];
    if (themeStyles.length === 1) {
      return themeStyles[0];
    }
    const customVariant = normalizeNotebookStyleVariant(this.getNotebookStyle(folderPath)?.variant || "");
    if (customVariant) {
      return customVariant;
    }
    if (themeStyles.length) {
      const safeIndex = Number.isFinite(Number(index)) ? Math.max(0, Math.floor(Number(index))) : 0;
      return themeStyles[this.hashValue(`${folderPath || ""}:${safeIndex}`) % themeStyles.length] || themeStyles[0];
    }
    return getThemeNotebookStyleVariant(this.settings.themePackId);
  }

  getNotebookEmoji(folderPath) {
    return normalizeNotebookEmoji(this.getNotebookStyle(folderPath)?.emoji || "");
  }

  getStardewNotebookBook(folderPath, fallbackIndex = 0) {
    const customBook = normalizeStardewNotebookBook(this.getNotebookStyle(folderPath)?.book || "");
    if (customBook) {
      return Number(customBook);
    }
    const numericIndex = Number(fallbackIndex);
    const safeIndex = Number.isFinite(numericIndex) ? numericIndex : 0;
    return ((safeIndex % STARDEW_NOTEBOOK_BOOK_COUNT) + STARDEW_NOTEBOOK_BOOK_COUNT) % STARDEW_NOTEBOOK_BOOK_COUNT + 1;
  }

  getNotebookPalette(folderPath, index = 0) {
    const themePaletteBases = this.getThemeNotebookPaletteBases();
    const fallbackBaseColor = themePaletteBases.length
      ? themePaletteBases[this.hashValue(folderPath || index) % themePaletteBases.length]
      : NOTEBOOK_PALETTES[this.hashValue(folderPath || index) % NOTEBOOK_PALETTES.length].cover;
    const customColor = this.getNotebookStyle(folderPath)?.color || "";
    const palette = this.buildNotebookPalette(customColor || fallbackBaseColor);
    const readableInk = getReadableInk(customColor || fallbackBaseColor);
    const readableShadow = readableInk === "#fff8ea"
      ? "0 1px 0 rgba(0, 0, 0, 0.72), 0 0 8px rgba(0, 0, 0, 0.24)"
      : "0 1px 0 rgba(255, 255, 255, 0.28)";

    return {
      "--notebook-cover": palette.cover,
      "--notebook-cover-2": palette.cover2,
      "--notebook-spine": palette.spine,
      "--notebook-band": palette.band,
      "--notebook-ink": palette.ink,
      "--notebook-page": palette.page,
      "--notebook-readable-ink": readableInk,
      "--notebook-readable-shadow": readableShadow,
      "--cover-1": palette.cover,
      "--cover-2": palette.cover2,
    };
  }

  getNotebookShelfFolders(visibleFolders = this.getNotebookGroups().map((item) => item.folder)) {
    const visible = normalizeOrderedPaths(visibleFolders);
    if (!visible.length) {
      return [];
    }

    const assigned = new Set();
    const shelves = normalizeNotebookShelves(this.settings.notebookShelves)
      .map((shelf) => shelf.filter((folder) => visible.includes(folder)))
      .map((shelf) => shelf.filter((folder) => !assigned.has(folder) && assigned.add(folder)))
      .filter((shelf) => shelf.length);

    const leftovers = visible.filter((folder) => !assigned.has(folder));
    if (!shelves.length) {
      return leftovers.length ? [leftovers] : [];
    }
    if (leftovers.length) {
      shelves.push(leftovers);
    }
    return shelves;
  }

  getNotebookShelves(notebooks = this.getNotebookGroups()) {
    const notebookMap = new Map(notebooks.map((item) => [item.folder, item]));
    return this.getNotebookShelfFolders([...notebookMap.keys()]).map((folders, index) => ({
      id: `shelf-${index + 1}`,
      index,
      folders,
      notebooks: folders.map((folder) => notebookMap.get(folder)).filter(Boolean),
    }));
  }

  async setNotebookShelves(shelves) {
    const normalizedShelves = normalizeNotebookShelves(shelves);
    const visibleFolders = this.getNotebookGroups().map((item) => item.folder);
    const flattened = normalizeOrderedPaths(normalizedShelves.flat());
    const leftovers = visibleFolders.filter((folder) => !flattened.includes(folder));
    const nextShelves = [...normalizedShelves];
    if (leftovers.length) {
      if (nextShelves.length) {
        nextShelves[nextShelves.length - 1] = [...nextShelves[nextShelves.length - 1], ...leftovers];
      } else {
        nextShelves.push(leftovers);
      }
    }

    this.settings.notebookShelves = nextShelves.filter((shelf) => shelf.length);
    this.settings.notebookOrder = normalizeOrderedPaths([
      ...this.settings.notebookShelves.flat(),
      ...this.settings.notebookOrder.filter((path) => !visibleFolders.includes(path)),
    ]);
    await this.savePluginSettings();
  }

  async updateNotebookStyles(folderPaths, updates = {}) {
    const targets = normalizeOrderedPaths(folderPaths);
    if (!targets.length) {
      return;
    }

    const nextStyles = { ...normalizeNotebookStyles(this.settings.notebookStyles) };
    targets.forEach((folderPath) => {
      const current = normalizeNotebookStyleEntry(nextStyles[folderPath]);
      const next = normalizeNotebookStyleEntry({
        ...current,
        ...updates,
      });
      if (!next.color && !next.variant && !next.size && !next.emoji && !next.book) {
        delete nextStyles[folderPath];
      } else {
        nextStyles[folderPath] = next;
      }
    });
    this.settings.notebookStyles = nextStyles;
    await this.savePluginSettings();
  }

  async moveNotebookToShelfPosition(sourceFolder, targetShelfIndex, targetFolder = "", placement = "after") {
    const shelves = this.getNotebookShelfFolders();
    if (!shelves.length) {
      return;
    }

    const safeTargetShelfIndex = clamp(Number(targetShelfIndex), 0, Math.max(shelves.length - 1, 0));
    const cleaned = shelves.map((shelf) => shelf.filter((folder) => folder !== sourceFolder));
    while (!cleaned[safeTargetShelfIndex]) {
      cleaned.push([]);
    }

    const destination = [...cleaned[safeTargetShelfIndex]];
    if (targetFolder && destination.includes(targetFolder)) {
      const targetIndex = destination.indexOf(targetFolder);
      const insertIndex = placement === "before" ? targetIndex : targetIndex + 1;
      destination.splice(insertIndex, 0, sourceFolder);
    } else {
      destination.push(sourceFolder);
    }
    cleaned[safeTargetShelfIndex] = destination;
    await this.setNotebookShelves(cleaned);
  }

  async moveNotebookToNewShelf(sourceFolder, afterShelfIndex = -1) {
    const shelves = this.getNotebookShelfFolders();
    const cleaned = shelves.map((shelf) => shelf.filter((folder) => folder !== sourceFolder)).filter((shelf) => shelf.length);
    const insertIndex = clamp(Number(afterShelfIndex) + 1, 0, cleaned.length);
    cleaned.splice(insertIndex, 0, [sourceFolder]);
    await this.setNotebookShelves(cleaned);
  }

  async removeNotebookShelf(shelfIndex) {
    const shelves = this.getNotebookShelfFolders();
    if (shelves.length <= 1) {
      new Notice("Necesitas al menos un estante para mostrar los cuadernos.");
      return;
    }
    const safeIndex = clamp(Number(shelfIndex), 0, shelves.length - 1);
    const nextShelves = shelves.map((shelf) => [...shelf]);
    const [removedShelf] = nextShelves.splice(safeIndex, 1);
    if (removedShelf?.length) {
      if (safeIndex > 0) {
        nextShelves[safeIndex - 1] = [...nextShelves[safeIndex - 1], ...removedShelf];
      } else if (nextShelves[0]) {
        nextShelves[0] = [...removedShelf, ...nextShelves[0]];
      }
    }
    await this.setNotebookShelves(nextShelves);
  }

  getNotebookCoverUrl() {
    return this.getThemePackAssetUrl("notebookCover");
  }

  getNotebookArtUrl(folderPath = "", index = 0) {
    const assets = NOTEBOOK_ART_THEME_ASSETS[this.settings.themePackId] || [];
    if (!assets.length) {
      return "";
    }
    const safeIndex = Number.isFinite(Number(index)) ? Math.max(0, Math.floor(Number(index))) : 0;
    const fileName = assets[this.hashValue(`${folderPath || ""}:${safeIndex}`) % assets.length];
    if (!fileName) {
      return "";
    }
    const assetPath = String(fileName).includes("/")
      ? this.getPluginResourcePath(fileName)
      : this.getPluginResourcePath(`themes/_shared/notebook-art/${fileName}`);
    return this.app.vault.adapter.getResourcePath(assetPath);
  }

  getStardewNotebookSpriteUrl(folderPath = "", fallbackIndex = 0) {
    const spriteIndex = this.getStardewNotebookBook(folderPath, fallbackIndex);
    const fileName = `stardew-book-pixel-${String(spriteIndex).padStart(2, "0")}.png`;
    const assetPath = this.getPluginResourcePath(`themes/stardew-valley-cozy/assets/${fileName}`);
    return this.app.vault.adapter.getResourcePath(assetPath);
  }

  getStardewStickyNoteUrl() {
    const assetPath = this.getPluginResourcePath("themes/stardew-valley-cozy/assets/stardew-sticky-note-empty.png");
    return this.app.vault.adapter.getResourcePath(assetPath);
  }

  getDecorationAssetUrl(type) {
    return this.getThemePackAssetUrl("decoration", type);
  }

  isSupportedImageFile(file) {
    return file instanceof TFile && isImageExtension(file.extension);
  }

  isExcalidrawFile(file) {
    if (!(file instanceof TFile)) {
      return false;
    }
    if (/\.excalidraw(?:\.md)?$/iu.test(String(file.path || ""))) {
      return true;
    }
    if (file.extension !== "md") {
      return false;
    }
    const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter || {};
    const marker = String(frontmatter["excalidraw-plugin"] ?? "").trim().toLowerCase();
    return parseBooleanLike(marker)
      || ["parsed", "raw"].includes(marker)
      || String(frontmatter.type || "").trim().toLowerCase() === "excalidraw";
  }

  getHeroBackgroundUrl() {
    const imagePath = String(this.settings.heroImagePath || "").trim();
    if (!imagePath) {
      return this.getThemePackAssetUrl("headerBackground");
    }
    const file = this.app.vault.getAbstractFileByPath(imagePath);
    if (this.isSupportedImageFile(file)) {
      return this.app.vault.getResourcePath(file);
    }
    return this.getThemePackAssetUrl("headerBackground");
  }

  getBoardBackgroundUrl() {
    const imagePath = String(this.settings.boardBackgroundImagePath || "").trim();
    if (!imagePath) {
      return this.getThemePackAssetUrl("boardBackground");
    }
    const file = this.app.vault.getAbstractFileByPath(imagePath);
    if (this.isSupportedImageFile(file)) {
      return this.app.vault.getResourcePath(file);
    }
    return this.getThemePackAssetUrl("boardBackground");
  }

  async setHeroBackground(file) {
    if (!this.isSupportedImageFile(file)) {
      new Notice("Necesito una imagen del vault para usarla como fondo.");
      return;
    }
    this.settings.heroImagePath = file.path;
    this.settings.heroImagePositionX = 50;
    this.settings.heroImagePositionY = 50;
    await this.savePluginSettings();
    new Notice("Fondo del encabezado actualizado.");
  }

  async clearHeroBackground() {
    this.settings.heroImagePath = "";
    this.settings.heroImagePositionX = DEFAULT_SETTINGS.heroImagePositionX;
    this.settings.heroImagePositionY = DEFAULT_SETTINGS.heroImagePositionY;
    await this.savePluginSettings();
  }

  async setBoardBackground(file) {
    if (!this.isSupportedImageFile(file)) {
      new Notice("Necesito una imagen del vault para usarla como fondo general.");
      return;
    }
    this.settings.boardBackgroundImagePath = file.path;
    this.settings.boardBackgroundMode = "image";
    this.settings.boardBackgroundPositionX = 50;
    this.settings.boardBackgroundPositionY = 50;
    await this.savePluginSettings();
    new Notice("Fondo general actualizado.");
  }

  async clearBoardBackground() {
    this.settings.boardBackgroundImagePath = "";
    this.settings.boardBackgroundMode = "auto";
    this.settings.boardBackgroundPositionX = DEFAULT_SETTINGS.boardBackgroundPositionX;
    this.settings.boardBackgroundPositionY = DEFAULT_SETTINGS.boardBackgroundPositionY;
    await this.savePluginSettings();
  }

  getNotebookIcon(label) {
    const normalized = slugify(label);
    if (normalized.includes("idea")) return "💡";
    if (normalized.includes("proyecto") || normalized.includes("work")) return "🧰";
    if (normalized.includes("aprend") || normalized.includes("study")) return "📚";
    if (normalized.includes("garden") || normalized.includes("plant") || normalized.includes("verde")) return "🪴";
    if (normalized.includes("journal") || normalized.includes("diario")) return "🌙";
    const icons = ["📓", "📒", "📔", "🗂️", "🧪", "🧵"];
    return icons[this.hashValue(normalized) % icons.length];
  }

  createNotebookRecord(folderPath, order = 0) {
    const label = getFolderName(folderPath) || "Cuaderno";
    return {
      id: slugify(folderPath) || `notebook-${order + 1}`,
      label,
      shortLabel: label.slice(0, 12) || "Notas",
      folder: folderPath,
      noteCount: 0,
      latestModified: 0,
      latestFile: null,
      sampleTitles: [],
      icon: this.getNotebookIcon(label),
      description: "",
    };
  }

  getNotebookCandidateFolders() {
    const notebookRoot = normalizeFolderPath(this.settings.groupRootFolder, "");
    const journalRoot = this.settings.journalFolder;

    return this.app.vault
      .getAllLoadedFiles()
      .filter((file) => file instanceof TFolder)
      .map((folder) => normalizeFolderPath(folder.path, ""))
      .filter((folderPath) => {
        if (!folderPath) return false;
        if (getFolderName(folderPath).startsWith(".")) return false;
        if (journalRoot && pathIsInsideFolder(folderPath, journalRoot)) return false;

        if (notebookRoot) {
          if (!pathIsInsideFolder(folderPath, notebookRoot)) return false;
          const relative = folderPath.slice(notebookRoot.length).replace(/^\/+/, "");
          return Boolean(relative) && !relative.includes("/");
        }

        return !folderPath.includes("/");
      });
  }

  resolveNotebookFolderFromPath(folderPath) {
    const normalized = normalizeFolderPath(folderPath, "");
    const notebookRoot = normalizeFolderPath(this.settings.groupRootFolder, "");
    if (!normalized) return "";
    if (getFolderName(normalized).startsWith(".")) return "";
    if (this.settings.journalFolder && pathIsInsideFolder(normalized, this.settings.journalFolder)) return "";

    if (notebookRoot) {
      if (!pathIsInsideFolder(normalized, notebookRoot)) return "";
      const relative = normalized.slice(notebookRoot.length).replace(/^\/+/, "");
      if (!relative) return "";
      return normalizePath(`${notebookRoot}/${relative.split("/")[0]}`);
    }

    return normalized.split("/")[0] || normalized;
  }

  getNotebookDisplayPath(folderPath) {
    const root = this.settings.groupRootFolder;
    if (root && pathIsInsideFolder(folderPath, root)) {
      const relative = folderPath.slice(root.length).replace(/^\/+/, "");
      return relative || getFolderName(folderPath);
    }
    return folderPath;
  }

  describeNotebook(notebook) {
    const countLabel = `${notebook.noteCount} archivo${notebook.noteCount === 1 ? "" : "s"}`;
    if (!notebook.latestFile) {
      return countLabel;
    }

    return `${countLabel} • último: ${notebook.latestFile.basename}`;
  }

  getNotebookOrderIndex(folderPath) {
    const index = this.settings.notebookOrder.indexOf(folderPath);
    return index >= 0 ? index : Number.MAX_SAFE_INTEGER;
  }

  getNotebookGroups() {
    const notebooks = new Map();
    this.getNotebookCandidateFolders().forEach((folderPath) => {
      notebooks.set(folderPath, this.createNotebookRecord(folderPath, notebooks.size));
    });

    this.getNotebookSourceFiles().forEach((file) => {
      const folderPath = this.resolveNotebookFolderFromPath(file.parent?.path);
      if (!folderPath) return;

      let notebook = notebooks.get(folderPath);
      if (!notebook) {
        notebook = this.createNotebookRecord(folderPath, notebooks.size);
      }

      notebook.noteCount += 1;
      if (!notebook.latestFile || file.stat.mtime > notebook.latestFile.stat.mtime) {
        notebook.latestFile = file;
      }
      notebook.latestModified = Math.max(notebook.latestModified, file.stat.mtime);
      if (file.basename !== "00 - Hub" && notebook.sampleTitles.length < 3 && !notebook.sampleTitles.includes(file.basename)) {
        notebook.sampleTitles.push(file.basename);
      }
      notebooks.set(folderPath, notebook);
    });

    return [...notebooks.values()]
      .map((notebook) => ({
        ...notebook,
        description: this.describeNotebook(notebook),
      }))
      .sort((left, right) => {
        const orderDiff = this.getNotebookOrderIndex(left.folder) - this.getNotebookOrderIndex(right.folder);
        return orderDiff || left.label.localeCompare(right.label, LOCALE) || right.latestModified - left.latestModified;
      });
  }

  getNotebookSourceFiles() {
    return this.app.vault
      .getFiles()
      .filter((file) => file.extension === "md" || file.extension === "canvas");
  }

  getNotebookFiles(notebook) {
    return this.getNotebookSourceFiles()
      .filter((file) => pathIsInsideFolder(file.path, notebook.folder))
      .sort((left, right) => right.stat.mtime - left.stat.mtime || left.basename.localeCompare(right.basename, LOCALE));
  }

  getNotebookAllFiles(notebook) {
    return this.app.vault
      .getFiles()
      .filter((file) => pathIsInsideFolder(file.path, notebook.folder))
      .sort((left, right) => right.stat.mtime - left.stat.mtime || left.path.localeCompare(right.path, LOCALE));
  }

  async getNotebookBrowserItems(notebook) {
    const files = this.getNotebookAllFiles(notebook);
    return Promise.all(
      files.map(async (file) => {
        let content = "";
        const kind = this.getNotebookItemKind(file);
        if (file.extension === "md" || file.extension === "canvas") {
          try {
            content = await this.app.vault.cachedRead(file);
          } catch (error) {
            content = "";
          }
        }

        const pathLabel = this.getNotebookDisplayPath(normalizeFolderPath(file.parent?.path, ""));
        const fallbackPreview = kind === "image"
          ? `Imagen ${file.extension ? `.${file.extension}` : ""} dentro de ${pathLabel}.`
          : `Archivo ${file.extension ? `.${file.extension}` : ""} dentro de ${pathLabel}.`;

        return {
          file,
          pathLabel,
          preview: content
            ? (kind === "canvas" ? extractCanvasPreview(content) : extractNotePreview(content))
            : fallbackPreview,
          kind,
          kindLabel: this.getNotebookItemKindLabel(kind),
          palette: this.getNotebookBrowserPalette(kind),
        };
      }),
    );
  }

  getNotebookItemKind(file) {
    if (!(file instanceof TFile)) {
      return "note";
    }
    if (this.isSupportedImageFile(file)) {
      return "image";
    }
    if (file.extension === "canvas") {
      return "canvas";
    }
    if (this.isExcalidrawFile(file)) {
      return "excalidraw";
    }
    if (file.extension !== "md") {
      return "file";
    }
    return "note";
  }

  getNotebookItemKindLabel(kind) {
    if (kind === "canvas") return "Canvas";
    if (kind === "excalidraw") return "Excalidraw";
    if (kind === "image") return "Imagen";
    if (kind === "file") return "Archivo";
    return "Nota";
  }

  getNotebookBrowserPalette(kind) {
    const accent = this.settings.noteKindColors[kind]
      || (kind === "image" ? "#79b98f" : kind === "file" ? "#9b8f7a" : DEFAULT_NOTE_KIND_COLORS.note);
    return {
      accent,
      top: rgba(accent, 0.2),
      bottom: rgba(accent, 0.12),
      border: rgba(accent, 0.22),
      line: rgba(accent, 0.14),
      cornerA: rgba(accent, 0.28),
      cornerB: rgba(accent, 0.12),
    };
  }

  async moveNotebookRelative(sourceFolder, targetFolder, placement = "before") {
    const shelves = this.getNotebookShelfFolders();
    const targetShelfIndex = shelves.findIndex((shelf) => shelf.includes(targetFolder));
    if (targetShelfIndex < 0) {
      return;
    }
    await this.moveNotebookToShelfPosition(sourceFolder, targetShelfIndex, targetFolder, placement);
  }

  getPetGifUrl() {
    return this.app.vault.adapter.getResourcePath(this.getPluginResourcePath("assets/cozy-kawaii-helper.png"));
  }

  getPetTip(step = 0) {
    return PET_TIPS[Math.abs(step) % PET_TIPS.length];
  }

  getPetDashboardSnapshot(tasks, todayJournalExists, step = 0) {
    const nextTask = Array.isArray(tasks) && tasks.length ? tasks[0] : null;
    let message = this.getPetTip(step);

    if (nextTask && step % 2 === 0) {
      const nextLabel = nextTask.title || nextTask.text || this.t("tu proxima tarea");
      message = `Tip: abre la tarea "${nextLabel}" desde Pizarra para seguir el hilo sin buscarla a mano.`;
    } else if (!todayJournalExists && step % 3 === 0) {
      message = "Tip: crea el journal de hoy y usalo como bandeja de entrada para ordenar despues.";
    }

    return {
      message,
    };
  }

  async addDecoration(type) {
    const definition = getDecorationDefinition(type);
    this.settings.decorations = [
      ...this.settings.decorations,
      {
        id: createEntityId("deco"),
        type: definition.id,
        x: 50,
        y: 52,
        scale: 1,
        rotation: 0,
      },
    ];
    await this.savePluginSettings();
  }

  async updateDecoration(decorationId, updates) {
    this.settings.decorations = this.settings.decorations.map((item) => (
      item.id === decorationId
        ? {
            ...item,
            ...updates,
          }
        : item
    ));
    await this.savePluginSettings();
  }

  async removeDecoration(decorationId) {
    this.settings.decorations = this.settings.decorations.filter((item) => item.id !== decorationId);
    await this.savePluginSettings();
  }

  getPetReminder(tasks, todayJournalExists, petSummary) {
    if (!tasks.length) {
      return todayJournalExists
        ? "Tip: cuando no hay pendientes, fija una nota clave para tenerla siempre a mano."
        : "Tip: abre o crea el journal de hoy y dejalo como punto de partida.";
    }

    const nextTask = tasks[0];
    const nextLabel = nextTask.title || nextTask.text || "tu proxima tarea";
    if (tasks.length === 1) {
      return `Tip: tienes una tarea visible aca. Abrela desde el dashboard: ${nextLabel}.`;
    }

    return `Tip: hay ${tasks.length} tareas en la pizarra. La primera para revisar es: ${nextLabel}.`;
  }

  parseTaskLine(file, line, lineNumber) {
    const match = line.match(/^(\s*[-*+]\s+\[)( |x|X)(\]\s+)(.+)$/);
    if (!match) {
      return null;
    }

    return {
      id: `${file.path}::${lineNumber}`,
      filePath: file.path,
      fileBasename: file.basename,
      folderLabel: getFolderName(file.parent?.path) || "Notas",
      lineNumber,
      lineText: line,
      checked: match[2].toLowerCase() === "x",
      text: match[4].trim(),
      modifiedAt: file.stat.mtime,
    };
  }

  getTaskSourceFiles() {
    const taskFolder = normalizeFolderPath(this.settings.taskFolder, "");
    const unique = new Map();

    this.app.vault.getMarkdownFiles().forEach((file) => {
      const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter || {};
      const inTaskFolder = taskFolder ? pathIsInsideFolder(file.path, taskFolder) : false;
      const flaggedAsTask =
        parseBooleanLike(frontmatter.task) ||
        String(frontmatter.type || "").trim().toLowerCase() === "task" ||
        Boolean(frontmatter.status);

      if (inTaskFolder || flaggedAsTask) {
        unique.set(file.path, file);
      }
    });

    return [...unique.values()];
  }

  async buildTaskNoteRecord(file) {
    const frontmatter = this.app.metadataCache.getFileCache(file)?.frontmatter || {};
    const content = await this.app.vault.cachedRead(file);
    const status = normalizeTaskStatus(frontmatter.status, parseBooleanLike(frontmatter.done) ? "done" : "open");
    const title = sanitizeTitle(frontmatter.title || file.basename, file.basename);

    return {
      id: file.path,
      taskKind: "note",
      filePath: file.path,
      file: file,
      fileBasename: file.basename,
      folderLabel: getFolderName(file.parent?.path) || "Tareas",
      lineNumber: -1,
      checked: status === "done" || parseBooleanLike(frontmatter.done),
      title,
      text: title,
      summary: extractNotePreview(content),
      due: String(frontmatter.due || frontmatter.deadline || frontmatter.date || "").trim(),
      dueLabel: formatTaskDueLabel(frontmatter.due || frontmatter.deadline || frontmatter.date),
      priority: String(frontmatter.priority || "").trim(),
      modifiedAt: file.stat.mtime,
    };
  }

  async buildTaskBoardItems() {
    const items = [];
    const files = this.getTaskSourceFiles();

    for (const file of files) {
      const task = await this.buildTaskNoteRecord(file);
      items.push(task);
    }

    return items.sort((left, right) => {
      const leftDue = parseDateValue(left.due)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      const rightDue = parseDateValue(right.due)?.getTime() ?? Number.MAX_SAFE_INTEGER;
      return leftDue - rightDue || right.modifiedAt - left.modifiedAt || left.title.localeCompare(right.title, LOCALE);
    });
  }

  async getTaskBoardItems(limit = 9) {
    if (this.taskBoardCache) {
      return this.taskBoardCache.slice(0, limit);
    }

    if (!this.taskBoardPromise) {
      this.taskBoardPromise = this.buildTaskBoardItems().then((items) => {
        this.taskBoardCache = items;
        this.taskBoardPromise = null;
        return items;
      });
    }

    const items = await this.taskBoardPromise;
    return items.slice(0, limit);
  }

  async ensureFolder(folderPath) {
    const normalized = normalizeFolderPath(folderPath, "");
    if (!normalized) return;

    const parts = normalized.split("/");
    let currentPath = "";
    for (const part of parts) {
      currentPath = currentPath ? `${currentPath}/${part}` : part;
      const existing = this.app.vault.getAbstractFileByPath(currentPath);
      if (!existing) await this.app.vault.createFolder(currentPath);
      if (existing && !(existing instanceof TFolder)) {
        throw new Error(`La ruta ${currentPath} ya existe y no es una carpeta.`);
      }
    }
  }

  async openFile(file) {
    await this.app.workspace.getLeaf(true).openFile(file);
  }

  async openNativeGraphView() {
    const availableCommands = new Set(
      typeof this.app.commands?.listCommands === "function"
        ? this.app.commands.listCommands().map((command) => command.id)
        : [],
    );
    const commandCandidates = [
      "graph:open",
      "global-graph:open",
      "workspace:open-graph-view",
      "graph:open-global",
    ];

    for (const commandId of commandCandidates) {
      if (!availableCommands.has(commandId)) {
        continue;
      }
      const result = this.app.commands.executeCommandById(commandId);
      if (result !== false) {
        return true;
      }
    }

    for (const viewType of ["graph", "global-graph"]) {
      try {
        const leaf = this.app.workspace.getLeaf(true);
        await leaf.setViewState({ type: viewType, active: true });
        this.app.workspace.revealLeaf(leaf);
        return true;
      } catch (error) {}
    }

    new Notice("No pude abrir el graph nativo en esta version de Obsidian.");
    return false;
  }

  getGraphSnapshot(limit = 30) {
    const files = this.app.vault.getMarkdownFiles();
    const nodes = new Map(
      files.map((file) => [file.path, {
        path: file.path,
        label: file.basename,
        degree: 0,
        modifiedAt: file.stat.mtime,
      }]),
    );
    const edges = [];
    const seenEdges = new Set();

    files.forEach((file) => {
      const links = this.app.metadataCache.getFileCache(file)?.links || [];
      links.forEach((link) => {
        const rawTarget = typeof link === "string" ? link : link.link;
        const target = this.app.metadataCache.getFirstLinkpathDest(String(rawTarget || ""), file.path);
        if (!(target instanceof TFile) || target.extension !== "md" || target.path === file.path) {
          return;
        }

        const edgeKey = [file.path, target.path].sort().join("::");
        if (seenEdges.has(edgeKey)) {
          return;
        }
        seenEdges.add(edgeKey);
        edges.push({ from: file.path, to: target.path });

        const sourceNode = nodes.get(file.path);
        const targetNode = nodes.get(target.path);
        if (sourceNode) {
          sourceNode.degree += 1;
        }
        if (targetNode) {
          targetNode.degree += 1;
        }
      });
    });

    const now = Date.now();
    const rankedNodes = [...nodes.values()]
      .map((node) => ({
        ...node,
        score: node.degree * 1000 + Math.max(0, 90 - Math.round((now - node.modifiedAt) / (1000 * 60 * 60 * 24))),
      }))
      .filter((node) => node.degree > 0 || node.modifiedAt >= now - (1000 * 60 * 60 * 24 * 21))
      .sort((left, right) => right.score - left.score || right.modifiedAt - left.modifiedAt || left.label.localeCompare(right.label, LOCALE))
      .slice(0, limit);

    const selected = new Set(rankedNodes.map((node) => node.path));
    return {
      nodes: rankedNodes,
      edges: edges.filter((edge) => selected.has(edge.from) && selected.has(edge.to)),
    };
  }

  extractDropReferences(rawValue, target = new Set()) {
    if (rawValue === null || rawValue === undefined) {
      return target;
    }

    if (Array.isArray(rawValue)) {
      rawValue.forEach((item) => this.extractDropReferences(item, target));
      return target;
    }

    if (typeof rawValue === "object") {
      ["path", "file", "url", "uri", "href", "text", "link"].forEach((key) => {
        if (rawValue[key]) {
          this.extractDropReferences(rawValue[key], target);
        }
      });
      if (rawValue.files) {
        this.extractDropReferences(rawValue.files, target);
      }
      return target;
    }

    const text = String(rawValue || "").trim();
    if (!text) {
      return target;
    }

    target.add(text);

    if ((text.startsWith("{") && text.endsWith("}")) || (text.startsWith("[") && text.endsWith("]"))) {
      try {
        this.extractDropReferences(JSON.parse(text), target);
      } catch (error) {}
    }

    [...text.matchAll(/!?\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]/gu)].forEach((match) => {
      target.add(match[1].trim());
    });
    [...text.matchAll(/\[[^\]]+\]\(([^)]+)\)/gu)].forEach((match) => {
      target.add(match[1].trim());
    });

    if (/^obsidian:\/\/open/iu.test(text)) {
      try {
        const url = new URL(text);
        const fileValue = url.searchParams.get("file") || url.searchParams.get("path");
        if (fileValue) {
          target.add(decodeURIComponent(fileValue));
        }
      } catch (error) {}
    }

    text.split(/\r?\n/u).forEach((line) => {
      const trimmed = line.trim();
      if (trimmed) {
        target.add(trimmed);
      }
    });
    return target;
  }

  captureDroppedWebImages(dataTransfer) {
    const urls = [];
    const files = [];
    const seenUrls = new Set();
    const addUrl = (rawValue) => {
      const value = String(rawValue || "").trim().replace(/^['"]|['"]$/gu, "");
      if (!value || seenUrls.has(value)) {
        return;
      }
      try {
        const parsed = new URL(value);
        if (!["http:", "https:"].includes(parsed.protocol)) {
          return;
        }
        seenUrls.add(parsed.toString());
        urls.push(parsed.toString());
      } catch (_) {}
    };
    const addUrlsFromText = (rawValue) => {
      const text = String(rawValue || "");
      text.split(/\r?\n/gu).forEach((line) => {
        const value = line.trim();
        if (value && !value.startsWith("#")) {
          addUrl(value);
        }
      });
      [...text.matchAll(/https?:\/\/[^\s"'<>]+/giu)].forEach((match) => addUrl(match[0]));
    };

    Array.from(dataTransfer?.files || []).forEach((file) => {
      const mimeType = String(file?.type || "").toLowerCase();
      const extension = String(file?.name || "").split(".").pop() || "";
      if (mimeType.startsWith("image/") || isImageExtension(extension)) {
        files.push(file);
      }
    });

    try {
      const html = dataTransfer?.getData?.("text/html") || "";
      if (html && typeof DOMParser === "function") {
        const document = new DOMParser().parseFromString(html, "text/html");
        document.querySelectorAll("img").forEach((image) => {
          ["src", "data-src", "data-original", "data-lazy-src"].forEach((attribute) => addUrl(image.getAttribute(attribute)));
          const srcset = image.getAttribute("srcset") || image.getAttribute("data-srcset") || "";
          srcset.split(",").forEach((candidate) => addUrl(candidate.trim().split(/\s+/u)[0]));
        });
        document.querySelectorAll('meta[property="og:image"], meta[name="twitter:image"]').forEach((meta) => addUrl(meta.getAttribute("content")));
      }
      addUrlsFromText(html);
    } catch (_) {}

    ["text/uri-list", "text/plain", "URL"].forEach((type) => {
      try { addUrlsFromText(dataTransfer?.getData?.(type)); } catch (_) {}
    });
    try {
      const downloadUrl = String(dataTransfer?.getData?.("DownloadURL") || "");
      const match = downloadUrl.match(/^(?:image\/[^:]+):[^:]*:(https?:\/\/.+)$/iu);
      if (match) {
        addUrl(match[1]);
      }
    } catch (_) {}

    return { files, urls };
  }

  hasDroppedWebImage(dataTransfer) {
    const types = Array.from(dataTransfer?.types || []).map((type) => String(type).toLowerCase());
    if (Array.from(dataTransfer?.files || []).some((file) => String(file?.type || "").toLowerCase().startsWith("image/"))) {
      return true;
    }
    return types.some((type) => ["text/html", "text/uri-list", "downloadurl"].includes(type));
  }

  resolveDroppedEntriesPreview(dataTransfer) {
    const localEntries = this.resolveDroppedVaultEntries(dataTransfer);
    if (localEntries.length) {
      return localEntries;
    }
    return this.hasDroppedWebImage(dataTransfer) ? [{ kind: "remote-image" }] : [];
  }

  getImportedImageExtension(mimeType, sourceName = "") {
    const cleanMime = String(mimeType || "").split(";")[0].trim().toLowerCase();
    if (WEB_IMAGE_MIME_EXTENSIONS[cleanMime]) {
      return WEB_IMAGE_MIME_EXTENSIONS[cleanMime];
    }
    const extension = String(sourceName || "").split(/[?#]/u)[0].split(".").pop()?.toLowerCase() || "";
    return isImageExtension(extension) && extension !== "svg" ? extension : "";
  }

  getUniqueVaultPath(folderPath, fileName) {
    const folder = normalizeFolderPath(folderPath, "");
    const extension = String(fileName || "").includes(".") ? `.${String(fileName).split(".").pop()}` : "";
    const stem = extension ? String(fileName).slice(0, -extension.length) : String(fileName || "image");
    let path = normalizePath(folder ? `${folder}/${stem}${extension}` : `${stem}${extension}`);
    let suffix = 2;
    while (this.app.vault.getAbstractFileByPath(path)) {
      path = normalizePath(folder ? `${folder}/${stem}-${suffix}${extension}` : `${stem}-${suffix}${extension}`);
      suffix += 1;
    }
    return path;
  }

  async saveImportedWebImage(arrayBuffer, options = {}) {
    if (!(arrayBuffer instanceof ArrayBuffer) || !arrayBuffer.byteLength) {
      return null;
    }
    if (arrayBuffer.byteLength > MAX_IMPORTED_WEB_IMAGE_BYTES) {
      new Notice("La imagen es demasiado grande para importarla.");
      return null;
    }
    const extension = this.getImportedImageExtension(options.mimeType, options.sourceName || options.sourceUrl);
    if (!extension) {
      return null;
    }

    const rawName = String(options.sourceName || "").split(/[\\/]/u).pop()
      || (() => {
        try { return decodeURIComponent(new URL(options.sourceUrl).pathname.split("/").pop() || ""); } catch (_) { return ""; }
      })();
    const rawStem = rawName.replace(/\.[^.]+$/u, "");
    const safeStem = rawStem
      .replace(/[\\/:*?"<>|#\[\]^]/gu, " ")
      .replace(/\s+/gu, " ")
      .trim()
      .slice(0, 80) || `web-image-${new Date().toISOString().replace(/[-:TZ.]/gu, "").slice(0, 14)}`;
    const fileName = `${safeStem}.${extension}`;

    let targetPath = "";
    const targetFolder = normalizeFolderPath(options.targetFolder, "");
    if (targetFolder) {
      await this.ensureFolder(targetFolder);
      targetPath = this.getUniqueVaultPath(targetFolder, fileName);
    } else if (typeof this.app.fileManager?.getAvailablePathForAttachment === "function") {
      targetPath = await this.app.fileManager.getAvailablePathForAttachment(fileName, "");
    } else {
      await this.ensureFolder("NestBoard imports");
      targetPath = this.getUniqueVaultPath("NestBoard imports", fileName);
    }
    const created = await this.app.vault.createBinary(normalizePath(targetPath), arrayBuffer);
    this.invalidateVaultIndex();
    return created instanceof TFile ? created : this.app.vault.getAbstractFileByPath(normalizePath(targetPath));
  }

  async importDroppedWebImage(dataTransfer, options = {}) {
    const payload = this.captureDroppedWebImages(dataTransfer);
    if (!payload.files.length && !payload.urls.length) {
      return null;
    }
    if (!this.canWriteVault("importar esta imagen web")) {
      return null;
    }

    for (const file of payload.files) {
      try {
        const imported = await this.saveImportedWebImage(await file.arrayBuffer(), {
          mimeType: file.type,
          sourceName: file.name,
          targetFolder: options.targetFolder,
        });
        if (this.isSupportedImageFile(imported)) {
          return imported;
        }
      } catch (error) {
        console.warn("[cozy-nest] No se pudo importar el archivo de imagen arrastrado.", error);
      }
    }

    for (const url of payload.urls) {
      const imported = await this.importWebImageUrl(url, options);
      if (this.isSupportedImageFile(imported)) {
        return imported;
      }
    }
    return null;
  }

  async importWebImageUrl(url, options = {}) {
    if (!this.canWriteVault("importar esta imagen web")) {
      return null;
    }
    try {
      const response = await requestUrl({
        url,
        method: "GET",
        headers: { Accept: "image/avif,image/webp,image/png,image/jpeg,image/gif,image/bmp;q=0.9,*/*;q=0.1" },
      });
      if (response.status < 200 || response.status >= 300) {
        return null;
      }
      const contentTypeEntry = Object.entries(response.headers || {})
        .find(([key]) => String(key).toLowerCase() === "content-type");
      const mimeType = String(contentTypeEntry?.[1] || "").split(";")[0].trim().toLowerCase();
      if (!mimeType.startsWith("image/") || mimeType === "image/svg+xml") {
        return null;
      }
      const imported = await this.saveImportedWebImage(response.arrayBuffer, {
        mimeType,
        sourceUrl: url,
        targetFolder: options.targetFolder,
      });
      return this.isSupportedImageFile(imported) ? imported : null;
    } catch (error) {
      console.warn("[cozy-nest] No se pudo descargar una imagen web.", error);
      return null;
    }
  }

  async resolveDroppedEntriesWithWebImages(dataTransfer, options = {}) {
    const localEntries = this.resolveDroppedVaultEntries(dataTransfer);
    if (localEntries.length) {
      return localEntries;
    }
    const imported = await this.importDroppedWebImage(dataTransfer, options);
    if (!this.isSupportedImageFile(imported)) {
      return [];
    }
    new Notice("Imagen web importada.");
    return [imported];
  }

  resolveDroppedVaultEntryCandidate(candidate) {
    let value = String(candidate || "").trim();
    if (!value) {
      return null;
    }

    const wikiMatch = value.match(/^!?\[\[([^\]|#]+)(?:#[^\]|]+)?(?:\|[^\]]+)?\]\]$/u);
    if (wikiMatch) {
      value = wikiMatch[1].trim();
    }

    const markdownMatch = value.match(/^\[[^\]]+\]\(([^)]+)\)$/u);
    if (markdownMatch) {
      value = markdownMatch[1].trim();
    }

    if (/^obsidian:\/\/open/iu.test(value)) {
      try {
        const url = new URL(value);
        value = decodeURIComponent(url.searchParams.get("file") || url.searchParams.get("path") || "");
      } catch (error) {}
    }

    if (/^file:\/\//iu.test(value)) {
      try {
        value = decodeURIComponent(new URL(value).pathname || "");
      } catch (error) {}
    }

    value = value.replace(/^folder:/iu, "").replace(/^\/+/, "").replace(/\\/g, "/").replace(/\/+$/, "").trim();
    if (!value) {
      return null;
    }

    const vaultBase = this.app.vault.adapter.basePath
      ? String(this.app.vault.adapter.basePath).replace(/\\/g, "/").replace(/\/+$/, "")
      : "";
    if (vaultBase && value.toLowerCase().startsWith(vaultBase.toLowerCase())) {
      value = value.slice(vaultBase.length).replace(/^\/+/, "");
    }

    const exact = this.app.vault.getAbstractFileByPath(normalizePath(value));
    if (exact instanceof TFile || exact instanceof TFolder) {
      return exact;
    }

    const withoutExtension = value.replace(/\.(md|canvas)$/iu, "");
    const byLink = this.app.metadataCache.getFirstLinkpathDest(value, "");
    if (byLink instanceof TFile) {
      return byLink;
    }
    if (withoutExtension !== value) {
      const byLinkWithoutExtension = this.app.metadataCache.getFirstLinkpathDest(withoutExtension, "");
      if (byLinkWithoutExtension instanceof TFile) {
        return byLinkWithoutExtension;
      }
    }

    const lastSegment = value.split("/").filter(Boolean).pop() || value;
    const baseName = lastSegment.replace(/\.(md|canvas)$/iu, "");
    const matches = this.app.vault
      .getFiles()
      .filter((file) => file.name === lastSegment || file.basename === baseName);
    if (matches.length === 1) {
      return matches[0];
    }

    const folderMatches = this.app.vault
      .getAllLoadedFiles()
      .filter((entry) => entry instanceof TFolder && (entry.path === normalizePath(value) || getFolderName(entry.path) === lastSegment));
    return folderMatches.length === 1 ? folderMatches[0] : null;
  }

  resolveDroppedVaultFileCandidate(candidate) {
    const entry = this.resolveDroppedVaultEntryCandidate(candidate);
    return entry instanceof TFile ? entry : null;
  }

  resolveDroppedVaultEntries(dataTransfer) {
    if (!dataTransfer) {
      return [];
    }

    const references = new Set();
    Array.from(dataTransfer.types || []).forEach((type) => {
      try {
        const value = dataTransfer.getData(type);
        if (value) {
          this.extractDropReferences(value, references);
        }
      } catch (error) {}
    });

    Array.from(dataTransfer.files || []).forEach((file) => {
      if (file?.path) {
        references.add(file.path);
      }
      if (file?.name) {
        references.add(file.name);
      }
    });

    const resolved = new Map();
    references.forEach((reference) => {
      const entry = this.resolveDroppedVaultEntryCandidate(reference);
      if (entry instanceof TFile || entry instanceof TFolder) {
        resolved.set(`${entry instanceof TFolder ? "folder" : "file"}:${entry.path}`, entry);
      }
    });
    return [...resolved.values()];
  }

  resolveDroppedVaultFiles(dataTransfer) {
    return this.resolveDroppedVaultEntries(dataTransfer).filter((entry) => entry instanceof TFile);
  }

  async addPinnedFiles(files) {
    const nextPinned = new Set(this.settings.pinnedNotes);
    let added = 0;
    let skipped = 0;

    files.forEach((file) => {
      if (!(file instanceof TFile) || file.extension !== "md") {
        skipped += 1;
        return;
      }
      if (nextPinned.has(file.path)) {
        skipped += 1;
        return;
      }
      nextPinned.add(file.path);
      added += 1;
    });

    if (!added) {
      new Notice(skipped ? "No encontré notas nuevas para fijar." : "No pude fijar esa nota.");
      return;
    }

    this.settings.pinnedNotes = [...nextPinned];
    await this.savePluginSettings();
    new Notice(added === 1 ? "Nota fijada." : `${added} notas fijadas.`);
  }

  async findAvailableFilePath(folder, fileName) {
    const safeFolder = normalizeFolderPath(folder, "");
    const dotIndex = fileName.lastIndexOf(".");
    const baseName = dotIndex > 0 ? fileName.slice(0, dotIndex) : fileName;
    const extension = dotIndex > 0 ? fileName.slice(dotIndex) : "";
    let candidate = normalizePath(safeFolder ? `${safeFolder}/${fileName}` : fileName);
    let counter = 2;

    while (this.app.vault.getAbstractFileByPath(candidate)) {
      candidate = normalizePath(safeFolder ? `${safeFolder}/${baseName} ${counter}${extension}` : `${baseName} ${counter}${extension}`);
      counter += 1;
    }
    return candidate;
  }

  async moveDroppedFilesToNotebook(files, notebook) {
    if (!this.canWriteVault("mover notas a un cuaderno")) {
      return;
    }
    const movableFiles = (Array.isArray(files) ? files : [])
      .filter((file) => file instanceof TFile && !pathIsInsideFolder(file.path, notebook.folder));
    if (!movableFiles.length) {
      new Notice("Esas notas ya estaban dentro de ese cuaderno o no eran archivos movibles.");
      return;
    }

    const countLabel = movableFiles.length === 1 ? movableFiles[0].name : this.t(`${movableFiles.length} archivos`);
    const confirmed = window.confirm(this.t(
      `Mover ${countLabel} a "${notebook.label}"?\n\nEsto no borra notas, solo cambia su carpeta dentro del vault.`,
    ));
    if (!confirmed) {
      new Notice("Movimiento cancelado. No se modifico ninguna nota.");
      return;
    }

    await this.ensureFolder(notebook.folder);
    let moved = 0;
    let skipped = 0;

    for (const file of movableFiles) {
      if (!(file instanceof TFile)) {
        skipped += 1;
        continue;
      }
      if (pathIsInsideFolder(file.path, notebook.folder)) {
        skipped += 1;
        continue;
      }

      const nextPath = await this.findAvailableFilePath(notebook.folder, file.name);
      await this.app.fileManager.renameFile(file, nextPath);
      moved += 1;
    }

    if (!moved) {
      new Notice(skipped ? "Esas notas ya estaban dentro de ese cuaderno." : "No pude mover la nota al cuaderno.");
      return;
    }

    new Notice(moved === 1 ? `Nota movida a ${notebook.label}.` : `${moved} notas movidas a ${notebook.label}.`);
  }

  getPinnedNoteFiles() {
    return this.settings.pinnedNotes
      .map((path) => this.app.vault.getAbstractFileByPath(path))
      .filter((file) => file instanceof TFile && file.extension === "md");
  }

  async addPinnedNoteWithPrompt() {
    const activeFile = this.app.workspace.getActiveFile();
    const suggestedPath = activeFile instanceof TFile && activeFile.extension === "md" ? activeFile.path : "";
    const input = await new Promise((resolve) => {
      new TextPromptModal(this.app, {
        title: "Fijar nota",
        description: "Pega la ruta de una nota markdown. Si dejas el valor sugerido, se fija la nota actual.",
        placeholder: "Notas/mi-nota.md",
        value: suggestedPath,
        confirmLabel: "Fijar",
        resolve,
      }).open();
    });

    if (input === null) {
      return;
    }

    const rawTarget = String(input || suggestedPath).trim();
    if (!rawTarget) {
      new Notice("Necesito una ruta de nota para fijarla.");
      return;
    }

    const targetPath = normalizePath(rawTarget);
    const file = this.app.vault.getAbstractFileByPath(targetPath);
    if (!(file instanceof TFile) || file.extension !== "md") {
      new Notice("Necesito la ruta de una nota markdown existente.");
      return;
    }

    if (this.settings.pinnedNotes.includes(file.path)) {
      new Notice("Esa nota ya esta fijada.");
      return;
    }

    this.settings.pinnedNotes = [...this.settings.pinnedNotes, file.path];
    await this.savePluginSettings();
    new Notice(`Nota fijada: ${file.basename}`);
  }

  async removePinnedNote(filePath) {
    this.settings.pinnedNotes = this.settings.pinnedNotes.filter((path) => path !== filePath);
    await this.savePluginSettings();
  }

  async renderPinnedNoteEmbed(file, container, component) {
    try {
      const content = await this.app.vault.cachedRead(file);
      if (!container.isConnected) {
        return;
      }

      const embedContent = String(content || "")
        .replace(/^---[\s\S]*?---\s*/u, "")
        .replace(/^#\s+[^\n]+\n+/u, "")
        .trim();

      container.empty();
      await MarkdownRenderer.render(
        this.app,
        embedContent || this.t("> Nota vacia."),
        container,
        file.path,
        component,
      );
    } catch (error) {
      if (!container.isConnected) {
        return;
      }
      container.empty();
      container.createEl("p", {
        cls: "cozy-nest-empty-state",
        text: "No pude renderizar esta nota fija.",
      });
    }
  }

  async upsertCustomLink(link) {
    const links = [...this.settings.customLinks];
    const normalizedLink = normalizeCustomLinks([link])[0];
    const existingIndex = links.findIndex((item) => item.id === normalizedLink.id);
    if (existingIndex >= 0) {
      links[existingIndex] = normalizedLink;
    } else {
      links.push(normalizedLink);
    }
    this.settings.customLinks = links;
    await this.savePluginSettings();
  }

  async removeCustomLink(linkId) {
    this.settings.customLinks = this.settings.customLinks.filter((item) => item.id !== linkId);
    await this.savePluginSettings();
  }

  async executeCustomLink(link) {
    const target = String(link?.target || "").trim();
    const type = normalizeCustomLinkType(link?.type, inferCustomLinkType(target));
    if (!target) {
      return;
    }

    if (type === "command" || target.startsWith("cmd:")) {
      const commandId = type === "command" ? target : target.slice(4).trim();
      const executed = this.app.commands?.executeCommandById(commandId);
      if (!executed) {
        new Notice(`No pude ejecutar el comando: ${commandId}`);
      }
      return;
    }

    if (type === "link" || /^(https?:|mailto:|obsidian:\/\/)/iu.test(target)) {
      window.open(target, "_blank");
      return;
    }

    const folderTarget = type === "folder" ? normalizeFolderPath(target, "") : target.startsWith("folder:") ? normalizeFolderPath(target.slice(7), "") : "";
    if (folderTarget) {
      const notebook = this.getNotebookGroups().find((item) => item.folder === folderTarget) || this.createNotebookRecord(folderTarget, 0);
      this.openNotebookBrowser(notebook);
      return;
    }

    const fileTarget = type === "note" ? target : target.startsWith("note:") ? target.slice(5).trim() : target;
    const existing = this.app.vault.getAbstractFileByPath(normalizePath(fileTarget));
    if (existing instanceof TFile) {
      await this.openFile(existing);
      return;
    }

    if (existing instanceof TFolder) {
      const notebook = this.getNotebookGroups().find((item) => item.folder === existing.path) || this.createNotebookRecord(existing.path, 0);
      this.openNotebookBrowser(notebook);
      return;
    }

    new Notice("No pude abrir ese atajo.");
  }

  async openTaskFile(task) {
    const file = this.app.vault.getAbstractFileByPath(task.filePath);
    if (!(file instanceof TFile)) {
      new Notice("No encontré la nota de esa tarea.");
      return;
    }

    await this.openFile(file);
  }

  async findAvailablePath(folder, baseTitle) {
    const safeFolder = normalizeFolderPath(folder, "");
    const cleanTitle = sanitizeTitle(baseTitle, "Nueva nota");
    let candidate = normalizePath(safeFolder ? `${safeFolder}/${cleanTitle}.md` : `${cleanTitle}.md`);
    let counter = 2;

    while (this.app.vault.getAbstractFileByPath(candidate)) {
      candidate = normalizePath(safeFolder ? `${safeFolder}/${cleanTitle} ${counter}.md` : `${cleanTitle} ${counter}.md`);
      counter += 1;
    }
    return candidate;
  }

  async createGroupWithPrompt() {
    if (!this.canWriteVault("crear una carpeta de grupo")) {
      return;
    }
    const targetRoot = normalizeFolderPath(this.settings.groupRootFolder, "");
    const label = await new Promise((resolve) => {
      new TextPromptModal(this.app, {
        title: "Nuevo grupo",
        description: "Se crea una carpeta nueva y el cuaderno aparece solo en el dashboard.",
        placeholder: targetRoot ? `${getFolderName(targetRoot)}/Ideas` : "Ideas",
        confirmLabel: "Crear grupo",
        resolve,
      }).open();
    });

    if (label === null) return;

    const cleanLabel = sanitizeTitle(label, "Nuevo grupo");
    const folderPath = normalizePath(targetRoot ? `${targetRoot}/${cleanLabel}` : cleanLabel);
    const existing = this.app.vault.getAbstractFileByPath(folderPath);

    if (existing instanceof TFolder) {
      new Notice(`Ese grupo ya existe: ${cleanLabel}`);
      this.refreshViews();
      return;
    }

    if (existing) {
      new Notice("Ya existe un archivo con ese nombre.");
      return;
    }

    await this.ensureFolder(folderPath);
    this.handleVaultChange();
    new Notice(`Grupo creado: ${cleanLabel}`);
  }

  buildNoteTemplate(title, date) {
    return replaceTemplate(this.settings.noteTemplate, { title, date: toDateKey(date) });
  }

  buildJournalTemplate(date) {
    return replaceTemplate(this.settings.journalTemplate, { date: formatFriendlyDate(date, this.getLocale()) });
  }

  buildTaskTemplate(title, date) {
    return replaceTemplate(this.settings.taskTemplate, { title, date: toDateKey(date) });
  }

  async createNoteWithPrompt(group) {
    if (!this.canWriteVault("crear una nota")) {
      return;
    }
    const groupLabel = group?.label ? `${this.getLanguage() === "en" ? " for" : " para"} ${group.label}` : "";
    const title = await new Promise((resolve) => {
      new TextPromptModal(this.app, {
        title: `Nueva nota${groupLabel}`,
        description: "Elegí un título para la nota. Si ya existe, se crea una copia numerada.",
        placeholder: group ? `${group.label} - idea` : "Nueva idea",
        confirmLabel: "Crear",
        resolve,
      }).open();
    });

    if (title === null) return;

    const folder = group?.folder || this.settings.notesFolder;
    const cleanTitle = sanitizeTitle(title, `${this.t("Nota")} ${formatTimestampTitle(new Date())}`);
    await this.ensureFolder(folder);
    const filePath = await this.findAvailablePath(folder, cleanTitle);
    const file = await this.app.vault.create(filePath, this.buildNoteTemplate(cleanTitle, new Date()));
    await this.openFile(file);
    new Notice(`Nota creada: ${file.basename}`);
  }

  async createQuickNote() {
    if (!this.canWriteVault("crear una quick note")) {
      return;
    }
    const now = new Date();
    const folder = this.settings.notesFolder;
    const title = `${this.getLanguage() === "en" ? "Capture" : "Captura"} ${formatTimestampTitle(now)}`;
    await this.ensureFolder(folder);
    const filePath = await this.findAvailablePath(folder, title);
    const file = await this.app.vault.create(filePath, this.buildNoteTemplate(title, now));
    await this.openFile(file);
    new Notice("Quick note creada.");
  }

  getQuickDraftFolder() {
    const baseFolder = normalizeFolderPath(this.settings.notesFolder, "Notas");
    return normalizePath(`${baseFolder}/Notas rapidas`);
  }

  async saveQuickDraftPanelAsNote(panelId, options = {}) {
    await this.flushQuickDraftSave(panelId);
    const panel = this.settings.panelLayout.find((item) => item.id === panelId && item.type === "quick_note_draft");
    if (!panel) {
      return;
    }

    const now = new Date();
    const draftTitle = normalizeQuickDraftTitle(panel.quickDraftTitle);
    const draftText = normalizeQuickDraftText(panel.quickDraftText);
    if (!draftTitle && !draftText.trim()) {
      new Notice("La nota rapida esta vacia.");
      return;
    }
    if (!this.canWriteVault("guardar este borrador como nota")) {
      return;
    }

    const quickNoteLabel = this.t("Nota rapida");
    const title = sanitizeTitle(draftTitle || deriveQuickDraftTitle(draftText, now, quickNoteLabel), `${quickNoteLabel} ${formatTimestampTitle(now)}`);
    const folder = this.getQuickDraftFolder();
    await this.ensureFolder(folder);
    const filePath = await this.findAvailablePath(folder, title);
    const content = buildQuickDraftMarkdown(title, draftText, now, quickNoteLabel);
    const file = await this.app.vault.create(filePath, content);

    if (options?.clearDraft !== false) {
      await this.updatePanel(panelId, {
        quickDraftTitle: "",
        quickDraftText: "",
        quickDraftUpdatedAt: 0,
      });
    } else {
      await this.updatePanel(panelId, {
        quickDraftUpdatedAt: Date.now(),
      });
    }

    await this.openFile(file);
    new Notice(`Nota guardada: ${file.basename}`);
  }

  async clearQuickDraftPanel(panelId) {
    if (this.quickDraftSaveTimers instanceof Map) {
      const timer = this.quickDraftSaveTimers.get(panelId);
      if (timer) {
        window.clearTimeout(timer);
        this.quickDraftSaveTimers.delete(panelId);
      }
    }
    await this.updatePanel(panelId, {
      quickDraftTitle: "",
      quickDraftText: "",
      quickDraftUpdatedAt: 0,
    });
    new Notice("Borrador limpio.");
  }

  async createTaskNoteWithPrompt() {
    if (!this.canWriteVault("crear una task")) {
      return;
    }
    const title = await new Promise((resolve) => {
      new TextPromptModal(this.app, {
        title: "Nueva task",
        description: "Se crea como una nota dentro de la carpeta de tasks para que puedas sumarle contexto.",
        placeholder: "Task importante",
        confirmLabel: "Crear task",
        resolve,
      }).open();
    });

    if (title === null) {
      return;
    }

    const now = new Date();
    const cleanTitle = sanitizeTitle(title, `Task ${formatTimestampTitle(now)}`);
    await this.ensureFolder(this.settings.taskFolder);
    const filePath = await this.findAvailablePath(this.settings.taskFolder, cleanTitle);
    const file = await this.app.vault.create(filePath, this.buildTaskTemplate(cleanTitle, now));
    await this.openFile(file);
    this.handleVaultChange();
    new Notice(`Task creada: ${file.basename}`);
  }

  getJournalPathForDate(date) {
    const yearFolder = normalizePath(`${this.settings.journalFolder}/${date.getFullYear()}`);
    return normalizePath(`${yearFolder}/${toDateKey(date)}.md`);
  }

  async openOrCreateJournal(date) {
    const journalPath = this.getJournalPathForDate(date);
    const existing = this.app.vault.getAbstractFileByPath(journalPath);
    if (existing instanceof TFile) {
      await this.openFile(existing);
      return;
    }
    if (!this.canWriteVault("crear el journal")) {
      return;
    }
    await this.ensureFolder(normalizePath(`${this.settings.journalFolder}/${date.getFullYear()}`));
    const file = await this.app.vault.create(journalPath, this.buildJournalTemplate(date));
    await this.openFile(file);
    new Notice(`Journal listo para ${toDateKey(date)}.`);
  }

  async toggleTask(task, checked) {
    if (!this.canWriteVault("editar el estado de una tarea")) {
      this.refreshViews();
      return;
    }
    if (task?.taskKind === "note") {
      const file = this.app.vault.getAbstractFileByPath(task.filePath);
      if (!(file instanceof TFile)) {
        new Notice("La nota de esa task ya no existe.");
        return;
      }

      await this.app.fileManager.processFrontMatter(file, (frontmatter) => {
        frontmatter.task = true;
        frontmatter.status = checked ? "done" : "open";
        frontmatter.done = Boolean(checked);
        frontmatter.updated = toDateKey(new Date());
      });
      this.handleVaultChange();
      return;
    }

    const file = this.app.vault.getAbstractFileByPath(task.filePath);
    if (!(file instanceof TFile)) {
      new Notice("La nota de esa tarea ya no existe.");
      return;
    }

    const content = await this.app.vault.read(file);
    const lines = content.split(/\r?\n/u);
    const currentLine = lines[task.lineNumber];
    if (typeof currentLine !== "string") {
      new Notice("No pude encontrar esa tarea en la nota.");
      return;
    }

    const updatedLine = currentLine.replace(/^(\s*[-*+]\s+\[)( |x|X)(\]\s+)(.+)$/, `$1${checked ? "x" : " "}$3$4`);
    if (updatedLine === currentLine) {
      new Notice("No pude actualizar esa tarea.");
      return;
    }

    lines[task.lineNumber] = updatedLine;
    await this.app.vault.modify(file, lines.join("\n"));
    this.handleVaultChange();
  }

  async openGroupHub(group) {
    const hubPath = normalizePath(`${group.folder}/00 - Hub.md`);
    const existing = this.app.vault.getAbstractFileByPath(hubPath);
    if (existing instanceof TFile) {
      await this.openFile(existing);
      return;
    }
    if (!this.canWriteVault("crear el hub del cuaderno")) {
      return;
    }
    await this.ensureFolder(group.folder);

    const content = [
      `# ${group.icon} ${group.label}`,
      "",
      this.t(group.description),
      "",
      `## ${this.t("Capturas")}`,
      "- ",
      "",
      `## ${this.t("Proximos pasos")}`,
      "- ",
      "",
      "## Links",
      "- ",
    ].join("\n");
    const file = await this.app.vault.create(hubPath, content);
    await this.openFile(file);
    new Notice(`Hub creado para ${group.label}.`);
  }

  getRelevantRoots(notebooks = this.getNotebookGroups()) {
    const roots = [this.settings.notesFolder, this.settings.journalFolder, ...notebooks.map((group) => group.folder)];
    return [...new Set(roots.filter(Boolean))];
  }

  getRecentFiles(limit = 6, notebooks = this.getNotebookGroups()) {
    const roots = this.getRelevantRoots(notebooks);
    const allowedFiles = this.app.vault
      .getMarkdownFiles()
      .filter((file) => roots.some((root) => file.path === root || file.path.startsWith(`${root}/`)))
      .sort((left, right) => right.stat.mtime - left.stat.mtime);

    const byPath = new Map(allowedFiles.map((file) => [file.path, file]));
    const recentOpened = (this.recentOpenedPaths || [])
      .map((path) => byPath.get(path))
      .filter(Boolean);
    const recentSet = new Set(recentOpened.map((file) => file.path));
    const latestModified = allowedFiles.filter((file) => !recentSet.has(file.path));

    return [...recentOpened, ...latestModified].slice(0, limit);
  }

  getLooseFiles(limit = 10) {
    return this.app.vault
      .getFiles()
      .filter((file) => {
        const parentPath = normalizePath(file.parent?.path || "");
        if (parentPath) {
          return false;
        }
        return !String(file.path || "").startsWith(".");
      })
      .sort((left, right) => right.stat.mtime - left.stat.mtime || left.basename.localeCompare(right.basename, LOCALE))
      .slice(0, limit);
  }

  resolveFileTag(filePath, notebooks = this.getNotebookGroups()) {
    if (filePath.startsWith(`${this.settings.journalFolder}/`)) return "Journal";
    const matchingGroup = [...notebooks].sort((left, right) => right.folder.length - left.folder.length).find((group) => filePath.startsWith(`${group.folder}/`));
    if (matchingGroup) return matchingGroup.label;
    return getFolderName(normalizeFolderPath(filePath.split("/").slice(0, -1).join("/"), "")) || "Notas";
  }

  getPetSummary(todayJournalExists) {
    return {
      label: this.t("guia"),
      message: todayJournalExists
        ? "Tip: usa el journal de hoy como base y reparte despues cada idea en su cuaderno."
        : "Tip: crea el journal de hoy para dejar una bandeja de entrada ordenada.",
    };
  }

  getPetSvg() {
    return `
      <svg class="cozy-nest-pet-svg" viewBox="0 0 180 170" aria-hidden="true">
        <ellipse cx="90" cy="149" rx="50" ry="12" fill="rgba(0,0,0,0.08)"></ellipse>
        <path d="M58 48 L73 22 L82 52 Z" fill="var(--cozy-pet-fur-dark)"></path>
        <path d="M122 48 L107 22 L98 52 Z" fill="var(--cozy-pet-fur-dark)"></path>
        <circle cx="90" cy="82" r="38" fill="var(--cozy-pet-fur)"></circle>
        <ellipse cx="90" cy="123" rx="33" ry="28" fill="var(--cozy-pet-fur)"></ellipse>
        <ellipse cx="90" cy="127" rx="18" ry="16" fill="var(--cozy-pet-belly)"></ellipse>
        <circle cx="76" cy="81" r="5.6" fill="var(--cozy-pet-eye)"></circle>
        <circle cx="104" cy="81" r="5.6" fill="var(--cozy-pet-eye)"></circle>
        <circle cx="77.5" cy="79" r="1.4" fill="#fff"></circle>
        <circle cx="105.5" cy="79" r="1.4" fill="#fff"></circle>
        <path d="M90 91 L84 98 L96 98 Z" fill="var(--cozy-pet-nose)"></path>
        <path d="M89 98 C85 103 81 104 77 103" stroke="var(--cozy-pet-eye)" stroke-width="2.8" fill="none" stroke-linecap="round"></path>
        <path d="M91 98 C95 103 99 104 103 103" stroke="var(--cozy-pet-eye)" stroke-width="2.8" fill="none" stroke-linecap="round"></path>
        <path d="M57 82 C46 79 41 84 38 90" stroke="var(--cozy-pet-eye)" stroke-width="2" fill="none" stroke-linecap="round"></path>
        <path d="M123 82 C134 79 139 84 142 90" stroke="var(--cozy-pet-eye)" stroke-width="2" fill="none" stroke-linecap="round"></path>
        <path d="M57 91 C47 89 42 93 39 99" stroke="var(--cozy-pet-eye)" stroke-width="2" fill="none" stroke-linecap="round"></path>
        <path d="M123 91 C133 89 138 93 141 99" stroke="var(--cozy-pet-eye)" stroke-width="2" fill="none" stroke-linecap="round"></path>
        <circle cx="54" cy="122" r="10" fill="var(--cozy-pet-paw)"></circle>
        <circle cx="126" cy="122" r="10" fill="var(--cozy-pet-paw)"></circle>
        <path d="M129 128 C145 120 149 105 141 93" stroke="var(--cozy-pet-fur-dark)" stroke-width="8" fill="none" stroke-linecap="round"></path>
        <circle cx="140" cy="68" r="5" fill="var(--cozy-sparkle)"></circle>
        <circle cx="40" cy="62" r="4" fill="var(--cozy-sparkle)"></circle>
        <circle cx="129" cy="42" r="3" fill="var(--cozy-sparkle)"></circle>
      </svg>
    `;
  }
}

module.exports = NestBoardPlugin;
