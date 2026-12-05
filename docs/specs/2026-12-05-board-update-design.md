# Actualizar la pizarra sin interrumpir

Sergio pidió el mismo aviso de actualización que en Entrena en casa. La
descarga no interrumpe el campo y la primera apertura no muestra avisos.

- UPDATE-1: al cambiar de un controlador activo a otro, aparece
  «Actualización lista» y «Actualizar pizarra». Solo ese botón recarga.
  Comprueba al recuperar conexión o volver a la pestaña.
- UPDATE-2: no se ofrece la recarga durante el arrastre, a mitad de una
  flecha de dos toques o con un diálogo abierto. Si el guardado falló, se
  reintenta antes de recargar; si vuelve a fallar, el borrador sigue visible.
- UPDATE-3: el paso de v2 a v3 y la actualización siguiente no borran ni
  el borrador ni las jugadas guardadas. Se puede terminar sin conexión.
  Desde v2, que no tiene aviso, la nueva interfaz aparece al recargar.

Pruebas: `tests/browser-upgrade.mjs`, además del humo general.
Dot mantiene la implementación; sin decisiones bloqueantes.

## Compartir la app

SHARE-1: desde Más opciones, **Compartir app** envía únicamente la URL pública
de la PWA al menú de compartir del navegador. Si no está disponible, copia
la URL o muestra un campo seleccionable si falla el portapapeles. Cancelar
el menú no copia nada. No transmite fichas, jugadas, nombres ni
identificadores. Humo: API nativa simulada, cancelación, copia y copia manual.
