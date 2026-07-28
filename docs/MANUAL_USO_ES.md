# Manual de uso de NestBoard

NestBoard agrega una vista visual para organizar notas, cuadernos, journals, tareas, accesos rápidos y ventanas personalizadas dentro de Obsidian.

Las capturas de este manual fueron tomadas en un vault de prueba y algunos nombres fueron reemplazados por ejemplos para no mostrar contenido personal.

## Novedades de la versión 0.1.5

- El Canvas mantiene sus coordenadas sincronizadas con el scroll del dashboard: el zoom-in ya no se desplaza y el doble clic crea texto en el punto elegido.
- Una cuenta regresiva vinculada ahora marca su tarea de TaskNotes como completa cuando llega a cero.

## Novedades de la versión 0.1.4

- Los themes ahora cargan aunque la carpeta instalada se llame `NestBoard-0.1.4`, `cozy-nest-dashboard` u otro nombre.
- El Centro de controles permite cambiar el idioma y el theme directamente desde el dashboard.
- Las ventanas de TaskNotes y Notion Bases montan sus vistas reales y pueden moverse dentro del tablero.
- La ventana Canvas usa la vista nativa de Obsidian y permite agregar imágenes al mural.
- Los temporizadores pueden funcionar como cuenta regresiva o cronómetro.
- Cada temporizador ofrece tres diseños: esfera, digital y barra de progreso grande.
- Los botones del reloj usan solamente iconos y se adaptan al theme activo.
- Los relojes responden al tamaño de la ventana y tienen estilos propios para todos los themes.
- Stardew Cozy incluye un marco de reloj pixel-art.
- Las tareas completadas de TaskNotes permanecen visibles con un estilo de completado.
- Se mejoraron la restauración del scroll, la limpieza de vistas y temporizadores internos, y los refrescos parciales del dashboard.

### Cambiar el modo del reloj

Usa el botón con icono de reloj para alternar entre:

- `Cuenta regresiva`: parte de la duración configurada y baja hasta cero.
- `Cronómetro`: parte de cero y cuenta el tiempo transcurrido.

El cambio se realiza con un solo botón y no muestra texto dentro del panel. Los nombres accesibles siguen disponibles para lectores de pantalla y tooltips.

### Vincular un reloj con TaskNotes

Abre el menú de tres puntos del temporizador y elige una tarea de TaskNotes. El panel mostrará exactamente el nombre de esa tarea. Si TaskNotes está disponible, iniciar, pausar y reiniciar el reloj sincroniza el registro de tiempo de la tarea. Cuando una cuenta regresiva vinculada llega a cero, NestBoard también marca esa tarea como completa.

### Elegir el diseño del reloj

Los tres botones superiores cambian entre:

- Esfera.
- Pantalla digital.
- Barra de progreso grande.

Cada diseño cambia su tipografía, relieve, bordes, colores y decoración para acompañar el theme activo.

### Ventanas nativas

Desde `Agregar ventana` puedes incorporar:

- `TaskNotes`: monta una vista `.base` real.
- `Notion Bases`: monta la base real asociada a `_database.md`.
- `Canvas mural`: usa un Canvas real de Obsidian y acepta archivos `.canvas` o imágenes.

Si la integración todavía no existe en el vault, NestBoard muestra una acción para abrirla o crearla en lugar de dejar una ventana vacía.

## 1. Abrir el dashboard

Después de activar el plugin, puedes abrirlo de dos maneras:

- Desde la ribbon lateral, con el ícono de casa.
- Desde la paleta de comandos: `Abrir NestBoard`.

![Vista general del dashboard](images/01-dashboard-overview-clean.png)

La pantalla principal tiene tres zonas:

- Encabezado: título del dashboard, perfiles guardados y menú de opciones.
- Ventanas: paneles movibles para notas, cuadernos, tareas, quick notes, imágenes y personalización.
- Cuadernos/notas: carpetas del vault mostradas como cuadernos o listas.

## 2. Cambiar idioma

Abre el menú de tres puntos del dashboard y entra en `Ajustes`. En la primera opción puedes elegir:

- `Castellano`
- `English`

![Selector de idioma](images/10-language-setting-closeup.png)

El cambio se aplica al dashboard y a los textos principales del plugin. El contenido de tus notas no se traduce ni se modifica.

## 3. Menú principal de tres puntos

El menú de tres puntos concentra las acciones que no necesitas tener siempre visibles.

![Menú principal](images/09-dashboard-menu-closeup.png)

Opciones principales:

- `Agregar ventana`: suma una nueva ventana al dashboard.
- `Editar dashboard`: activa el modo para mover y acomodar elementos.
- `Guardar tablero`: guarda el layout actual como perfil.
- `Renombrar tablero`: cambia el nombre del perfil activo.
- `Ajustes`: abre la configuración del plugin.

Cuando estás en modo edición, aparece `Listo` para volver al modo normal.

## 4. Perfiles de dashboard

En la parte superior derecha puedes cambiar entre tableros guardados.

![Perfiles del dashboard](images/04-header-and-profiles.png)

Cada perfil puede tener su propio orden de ventanas, título, tema y organización visual. Usa esto para separar espacios como trabajo, estudio, proyectos o un tablero más minimalista.

## 5. Usar cuadernos

Los cuadernos representan carpetas reales del vault. Al abrir uno, el dashboard muestra las notas que contiene.

![Vista interna de un cuaderno](images/05-notebook-detail-clean.png)

En la vista interna puedes:

- Buscar notas dentro del cuaderno.
- Abrir una nota con un clic.
- Crear una nota nueva dentro de ese cuaderno.
- Abrir o crear el hub del cuaderno.
- Soltar notas sobre el área interna para moverlas a esa carpeta.
- Volver a la vista anterior con `Volver`.

La acción de mover notas pide confirmación y no borra archivos.

## 6. Arrastrar notas desde el lateral

Puedes arrastrar archivos desde el explorador lateral de Obsidian hacia un cuaderno o hacia el área interna de un cuaderno.

![Archivos para arrastrar desde el lateral](images/08-left-sidebar-drag-source-clean.png)

Flujo recomendado:

1. Busca la nota o imagen en el explorador lateral.
2. Arrástrala hacia el cuaderno.
3. Suelta el archivo.
4. Confirma el movimiento cuando Obsidian lo pida.

Esto mueve la nota a la carpeta del cuaderno. No elimina la nota.

## 7. Quick note

La ventana `Nota rápida` sirve para capturar una idea sin decidir todavía dónde va.

![Quick note](images/06-quick-note.png)

Puedes:

- Escribir un título opcional.
- Guardar la nota.
- Guardar una copia.
- Limpiar el borrador.

El texto queda como borrador hasta que lo conviertes en nota.

## 8. Personalización

La ventana de personalización permite cambiar el estilo visual sin tocar tus notas.

![Panel de personalización](images/07-customization-panel.png)

Desde ahí puedes:

- Elegir templates visuales.
- Cambiar temas como Blueprint, Claymorphism, Lo-fi, Pastel, Stardew o Verde Tierra.
- Ajustar ventanas, notas y tablero desde secciones plegables.

Cada ventana también tiene su propio menú de tres puntos para personalizar título, color u opacidad.

## 9. Agregar ventanas

Para sumar una ventana:

1. Abre el menú de tres puntos del dashboard.
2. Elige `Agregar ventana`.
3. Selecciona el tipo de contenido.
4. Confirma con `Agregar`.

Tipos comunes:

- Cuadernos.
- Nota real del vault.
- Colección libre para soltar contenido.
- Nota rápida.
- Tareas.
- Calendario.
- Atajos.
- Notas recientes.
- Notas fijas.
- Mascota de consejos.

## 10. Seguridad de notas

NestBoard está pensado para trabajar con notas reales sin operaciones destructivas.

- Crear notas usa carpetas configuradas del vault.
- Mover notas a cuadernos usa el sistema de movimiento de Obsidian.
- El plugin pide confirmación antes de mover archivos por drag and drop.
- El dashboard no borra notas en sus acciones normales.
- Quitar una ventana solo quita el panel del dashboard, no elimina la nota original.

## 11. Consejos de uso

- Usa perfiles distintos para contextos distintos.
- Crea un hub por cuaderno para reunir enlaces importantes.
- Deja `Quick note` visible si capturas ideas durante el día.
- Usa `Notas fijas` para mapas, índices o referencias frecuentes.
- Si el dashboard se ve cargado, mueve acciones al menú de tres puntos y deja solo lo diario.

## 12. Problemas comunes

Si no ves cambios después de actualizar el plugin:

1. Desactiva y vuelve a activar el plugin.
2. Reinicia Obsidian.
3. Verifica que la carpeta instalada sea `.obsidian/plugins/nest-board/`.

Si no aparecen cuadernos:

1. Revisa `Raíz de cuadernos` en ajustes.
2. Déjala vacía para detectar carpetas del nivel principal.
3. Asegúrate de que existan carpetas con notas dentro del vault.

Si una imagen o tema no carga:

1. Verifica que las carpetas `assets/` y `themes/` estén dentro del plugin.
2. Reinicia Obsidian.
3. En ajustes, usa `Recargar` en `Template visual`.
