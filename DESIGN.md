# Diseño de la pizarra

El campo es la acción principal: botones visibles y textos cortos para alternar **Mover**, **Flecha** y **Añadir**. El diseño muestra primero la pizarra en móvil y pone las acciones secundarias en el diálogo de Opciones, accesible desde arriba. En el diseño móvil compacto, Mover, Flecha y Añadir tienen 48 px de alto como mínimo; Deshacer y los atajos tienen 44 px como mínimo. La ayuda indica qué tocar en cada momento. El color de las fichas también se identifica por número y nombre accesible. Las flechas son amarillas para distinguirlas de las líneas del césped.

Se pueden mover fichas con arrastre, dos toques o teclado. La vista de medio campo muestra la mitad inferior (la más cercana) sin borrar la de arriba. Deshacer afecta al borrador, no a las jugadas guardadas. Se conserva un borrador automático y hasta 30 jugadas nombradas; el PNG se genera localmente, sin enviar la pizarra.

[Criterios BOARD-1 a BOARD-4 y alcance](docs/specs/2026-12-05-first-board-design.md).

[Criterios SIMPLE-1 a SIMPLE-4: fútbol 8 y pizarra directa](docs/specs/2026-12-05-simple-board-design.md).

[Actualización sin interrumpir el campo ni perder jugadas](docs/specs/2026-12-05-board-update-design.md).
Compartir app es una acción explícita y solo usa el enlace público; exportar una jugada es una acción aparte.

[Opciones sin desplazarse por el campo, balón y formación inicial](docs/specs/2026-12-05-board-options-design.md).

[Compartir, Guardar y Reiniciar](docs/specs/2026-12-05-board-shortcuts-design.md) aparecen arriba con icono y texto. Opciones sigue incluyendo biblioteca, exportación y ajustes del campo.

[Campo completo al abrir en móvil](docs/specs/2026-12-05-fit-board-mobile-design.md): las filas se compactan y se da el espacio libre al campo sin cortar ni deformar el dibujo.
