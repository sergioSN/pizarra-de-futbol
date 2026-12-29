# Pizarra de fútbol

Lee ai-de-harness en el SHA de `.harness-lock.json`, incluidas sus reglas y `ship-change`; en Codex Cloud aplica la [lectura explícita de arranque](https://github.com/sergioSN/opencode-harness/blob/e429e65ebe581e1d195b3e046e2c8f3256326ac9/docs/codex.md).
- PWA estática en español, sin cuentas, anuncios, rastreo, servicios ni datos de menores incorporados. Las fichas son genéricas y las jugadas se quedan en el navegador.
- Mantener acciones visibles, controles táctiles de al menos 44 px y alternativa al arrastre. No enlazar recursos fuera de la subruta de GitHub Pages.
- Ejecutar `pnpm test`, comprobación sintáctica y humo Chromium en subruta con recarga sin conexión. Incrementar caché si cambian recursos; enlazar diseño, pruebas y documentación.
- Si un cambio afecta a usuarios, compatibilidad o comandos de desarrollo, actualiza el `README.md` en la misma PR con los pasos y etiquetas reales. Enlaza la especificación y las pruebas; no anuncies como publicada una función aún no desplegada.
