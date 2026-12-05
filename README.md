# Pizarra de fútbol

Pizarra para jugar y explicar ideas con un campo, fichas, balones, conos y flechas. Sin anuncios, cuentas, analítica ni tráfico a servicios externos. La app y su código pueden publicarse; tus jugadas son locales.

1. Abre la pizarra. Los borradores nuevos empiezan en Fútbol 8; los anteriores se conservan. Arrastra una ficha o tócala y luego toca su destino.
2. Usa **Flecha** para trazar una carrera o un pase; puedes arrastrar o marcar los dos puntos.
3. Usa **Añadir** para colocar fichas, balones o conos. Abre **Opciones** arriba para cambiar la vista o cargar Fútbol 5, 7, 8 u 11. **Deshacer** revierte el último cambio.
4. Usa **Guardar** arriba y vuelve a abrirla desde **Opciones → Mis jugadas**. **Descargar PNG** guarda una imagen de la vista, sin enviarla a nadie.

En Chrome para Android, usa «Instalar» o «Añadir a pantalla de inicio» si aparece. En iPhone, abre Compartir en Safari y elige «Añadir a pantalla de inicio». La primera carga requiere conexión; comprueba el aviso en «Instalar y usar sin conexión». Si limpias los datos del sitio puedes perder las jugadas guardadas.

Usa **Compartir** arriba para compartir el enlace público o copiarlo. No comparte tu pizarra ni tus jugadas. **Reiniciar** vuelve a Fútbol 8 con confirmación; conserva tus jugadas y puedes deshacerlo.

Si una versión nueva está lista, **Actualizar pizarra** la abre cuando no estás editando un gesto o un cuadro de diálogo. Si no se puede guardar el campo, no se recarga. [Cómo se prueba](docs/specs/2026-12-05-board-update-design.md).

[Diseño](DESIGN.md) · [Especificación y pruebas](docs/specs/2026-12-05-first-board-design.md) · [Plan](docs/plans/2026-12-05-first-board-plan.md) · [Criterios de pizarra directa y fútbol 8](docs/specs/2026-12-05-simple-board-design.md) · [Reglas del proyecto](AGENTS.md). Usa ai-de-harness en el SHA de `.harness-lock.json`.

```sh
npm test
node --check app.mjs
node --check sw.js
# Con Playwright y Chromium disponibles en el entorno de desarrollo:
node tests/browser-smoke.mjs
node tests/browser-upgrade.mjs
```

GitHub Pages sirve estos archivos directamente, sin compilación. No hay dependencias de ejecución.

[Opciones arriba, balón y fútbol 8](docs/specs/2026-12-05-board-options-design.md).

[Accesos directos y pruebas](docs/specs/2026-12-05-board-shortcuts-design.md).

[Campo completo en móvil](docs/specs/2026-12-05-fit-board-mobile-design.md): los atajos se compactan y el campo se ajusta al espacio disponible.

### iPad mini antiguo (iOS 9.3.5)

Abre la [edición ligera para iPad](https://sergiosn.github.io/pizarra-de-futbol/ipad.html) en Safari. Usa **Mover**, **Flecha**, **Guardar** o **Mis jugadas**. Puedes añadir el enlace a Inicio, pero la página necesita conexión al abrir. El guardado es local a esta edición y no comparte la biblioteca con la PWA moderna. [Diseño y pruebas](docs/specs/2026-12-05-ipad-legacy-design.md).
