# Pizarra directa y fútbol 8

Para que un niño de seis años pueda usarla acompañado, el campo es lo primero.
Mover, Flecha y Añadir tienen texto e iconos; la ayuda dice qué tocar.
No se añaden perfiles, cuentas, seguimiento, anuncios ni datos de menores.

- SIMPLE-1: en móvil, el campo y los tres botones se ven al entrar. Cada
  herramienta y Deshacer tiene al menos 56 px de alto. Las opciones de guardar,
  descargar, alineación y biblioteca no distraen al abrir.
- SIMPLE-2: Mover por arrastre, dos toques o teclado; Flecha con dos toques
  o arrastre; Añadir conserva jugadores, balón y cono. Deshacer sigue visible.
- SIMPLE-3: Fútbol 8 presenta ocho fichas por equipo y balón en una formación
  de ejemplo 1–3–3–1. Conserva Fútbol 5, 7 y 11 y el campo vacío.
- SIMPLE-4: actualiza los archivos offline sin cambiar el almacenamiento ni
  borrar jugadas. El PNG se genera localmente y la biblioteca solo es local.

Evidencia: tests/model.test.mjs y tests/browser-smoke.mjs. Responsable: Dot.
La app no sustituye la supervisión y no contiene funciones de vigilancia.

El criterio de tamaño móvil se actualiza en [Campo completo en móvil](2026-12-05-fit-board-mobile-design.md).
