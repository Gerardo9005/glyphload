# Cómo contribuir

1. Haz un fork y crea una rama.
2. Las animaciones están en `src/effects.ts`: cada una es una función pura de la fase (0..1).
3. Ejecuta `npm run build`, `sh site/build.sh` y `node test/run.cjs` (requiere Playwright).
4. Abre un pull request explicando el cambio.
