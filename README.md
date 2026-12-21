# Pizarra de fútbol

[**Abrir la pizarra**](https://sergiosn.github.io/pizarra-de-futbol/) · [**Edición para iPad antiguo**](https://sergiosn.github.io/pizarra-de-futbol/ipad.html)

Coloca jugadores, dibuja jugadas y guárdalas en tu dispositivo. Sin anuncios, cuentas, analítica ni tráfico a servicios externos.

## Usar la pizarra

1. Un campo nuevo abre en **Fútbol 8**. Usa **Mover** para arrastrar una ficha o tócala y luego toca el destino. Con **Flecha** puedes arrastrar o marcar el inicio y el final.
2. **Añadir** coloca fichas, balones o conos. En **Opciones** puedes elegir Fútbol 5, 7, 8 u 11, cargar un campo vacío o ampliar a medio campo.
3. **Guardar** archiva una jugada con nombre. Recupera las guardadas desde **Opciones → Mis jugadas**. **Descargar PNG** guarda una imagen de la vista, sin enviarla a nadie.
4. **Reiniciar** vuelve a Fútbol 8 después de confirmar. No borra jugadas guardadas y puedes tocar **Deshacer**. El icono **Compartir** envía solo el enlace público.

En Android, abre el menú de Chrome y usa **Instalar** o **Añadir a pantalla de inicio**. En iPhone o iPad modernos, abre Safari y usa **Compartir → Añadir a pantalla de inicio**. Tras la primera carga con conexión, revisa **Opciones → Instalar y usar sin conexión**. Si aparece **Actualizar pizarra**, actualiza desde ahí sin borrar datos. El borrador y las jugadas se quedan en ese navegador; si limpias sus datos, puedes perderlos.

## iPad mini antiguo con iOS 9.3.5

Abre la [edición ligera](https://sergiosn.github.io/pizarra-de-futbol/ipad.html) en Safari. Tiene Fútbol 8, **Mover**, **Flecha**, **Deshacer**, **Guardar**, **Mis jugadas** y **Reiniciar**. Puedes añadir el enlace a Inicio, pero necesitas conexión para abrirlo. Sus jugadas no se mezclan con las de la edición moderna. Probada con eventos táctiles en un navegador simulado; pendiente de validar en un iPad con Safari de iOS 9.

## Desarrollo

GitHub Pages sirve la pizarra sin compilarla. Las pruebas usan el ejecutor de Node y no requieren paquetes adicionales. Desde la raíz, con Node 22 y Corepack, puedes ejecutar lo siguiente.

```sh
corepack enable pnpm
pnpm install --frozen-lockfile
pnpm test
node --check app.mjs
node --check ipad.js
node --check sw.js
# Con Playwright y Chromium disponibles:
node tests/browser-smoke.mjs
node tests/browser-upgrade.mjs
node tests/browser-ipad.mjs
```

[Reglas del proyecto](AGENTS.md) · [Diseño](DESIGN.md) · [Funciones y pruebas](docs/specs/2026-12-05-first-board-design.md) · [Atajos](docs/specs/2026-12-05-board-shortcuts-design.md) · [Uso móvil](docs/specs/2026-12-05-fit-board-mobile-design.md) · [Actualización sin perder el borrador](docs/specs/2026-12-05-board-update-design.md) · [Compatibilidad con iPad antiguo](docs/specs/2026-12-05-ipad-legacy-design.md).
