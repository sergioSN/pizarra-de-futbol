# Compartir, guardar y reiniciar desde el campo

Sergio pidió los iconos visibles en la pizarra. Los tres botones tienen una
etiqueta, están cerca de Opciones y no sustituyen Mover, Flecha, Añadir
ni Deshacer.

- QUICK-1: compartir, guardar y reiniciar se alcanzan sin abrir Opciones;
  iconos reconocibles y texto, al menos 48 px de alto, sin solapes en móvil.
- QUICK-2: Compartir app usa solo el enlace público. Si no puede copiar,
  muestra un diálogo con el enlace seleccionado. Cancelar no copia.
- QUICK-3: Guardar abre su formulario directamente y vuelve al botón;
  si el almacenamiento falla no se confirma la operación.
- QUICK-4: Reiniciar requiere confirmación y recupera Fútbol 8 en campo
  completo, sin borrar jugadas guardadas. Se puede deshacer incluso al
  fallar el almacenamiento; un borrador no persistido sigue protegido.
- QUICK-5: no hay recarga en arrastre, a mitad de una flecha ni con un
  diálogo abierto. La actualización conserva borrador y jugadas guardadas.

Evidencia: tests/browser-smoke.mjs y tests/browser-upgrade.mjs.
Dot mantiene diseño y pruebas. Sin decisiones bloqueantes.
