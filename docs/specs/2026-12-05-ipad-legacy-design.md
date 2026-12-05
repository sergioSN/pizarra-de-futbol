# Pizarra ligera para iPad mini con iOS 9.3.5

Safari de iOS 9 no ejecuta el módulo de la PWA. El propietario tiene un iPad mini solo Wi‑Fi y pidió no afectar al editor existente.

`ipad.html` es un punto de entrada separado, ES5, SVG y CSS básico. Sin detección ni redirecciones en la PWA. Solo se comparte el icono. Al cargar requiere conexión; no promete instalación PWA, exportación PNG ni uso offline. Puede añadirse a Inicio con Safari. Alineación fija de fútbol 8, arrastre o dos toques, flechas, deshacer, guardado con nombre, reapertura y reinicio confirmado. Los nombres se muestran como texto. Guarda borrador y hasta 30 jugadas en una clave local propia; el reinicio no las borra. Si Safari deniega almacenamiento se informa y se puede seguir dibujando.

El service worker moderno ignora solo las rutas de la edición ligera; su PWA mantiene el comportamiento offline. No se toca su HTML, editor, modelo, CSS ni clave. Se descartó transpilar la PWA y añadir polyfills de UI por la superficie de regresión.

| ID | Aceptación | Evidencia |
|---|---|---|
| IP-1 | ES5, URL separada, 8+8 y balón, controles legibles en ambas orientaciones; sin peticiones externas ni worker propio | `tests/browser-ipad.mjs`, comprobación del parser ES5 |
| IP-2 | Mover arrastrando y con dos toques; flecha, deshacer, guardar y abrir tras recargar; reiniciar sin borrar jugadas; informar almacenamiento bloqueado | `tests/browser-ipad.mjs` |
| IP-3 | PWA sin regresión y actualización v6→v7 preserva jugadas; las rutas ligera y moderna no se confunden | `tests/browser-smoke.mjs`, `tests/browser-upgrade.mjs`, `tests/browser-ipad.mjs` |
| IP-4 | Safari de iOS 9.3.5 físico: abrir HTTPS, mover, dibujar, guardar, salir y abrir de nuevo | Sergio, cuando tenga el iPad |

Decisiones de alcance: Sergio ha pedido preservar la PWA. La validación física sigue pendiente; una emulación de tamaño o eventos no certifica el motor WebKit de 2016.
