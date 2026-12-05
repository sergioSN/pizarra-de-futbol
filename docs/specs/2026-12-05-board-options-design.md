# Opciones arriba, balón visible y Fútbol 8

Sergio indica que el campo atrapa el gesto de desplazamiento, que el balón
no se reconoce de un vistazo y que prefiere Fútbol 8 de entrada. Mantenemos
Mover, Flecha, Añadir y Deshacer; nada se sube a internet.

- MENU-1: botón Opciones arriba, incluso en móvil 320 × 640. Abre un
  diálogo que puede desplazarse y contiene alineación, campo, guardar,
  descargar PNG, compartir la app, biblioteca e instalación.
- MENU-2: cerrar conserva el borrador, vuelve al botón y no cambia la
  posición del campo. Al guardar o borrar, un único diálogo modal está
  abierto; al terminar se vuelve a Opciones. No se aplica una actualización
  mientras haya un diálogo abierto.
- MENU-3: balón blanco con pentágono y parches negros, mayor que antes;
  conserva la zona táctil y se incluye en el PNG.
- MENU-4: un borrador nuevo arranca con ocho fichas por equipo y balón.
  Nunca sustituye un borrador ni jugadas ya guardadas. Se mantienen los
  ejemplos 5, 7, 8, 11 y campo vacío.

Evidencia: tests/model.test.mjs, tests/browser-smoke.mjs y
tests/browser-upgrade.mjs. Dot mantiene el ajuste; sin decisiones bloqueantes.
