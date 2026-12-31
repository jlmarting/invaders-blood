# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [0.1.0] — 2026-12-31

### Añadido

- Juego completo en Blood compilado a WebAssembly (`wasm32-unknown-unknown`, `cdylib`).
- Cañón con movimiento lateral, un disparo en vuelo y reaparición tras impacto.
- Formación de 5 × 11 marcianos con tres tipos (30/20/10 puntos), marcha lateral, descenso al
  tocar borde y aceleración conforme quedan menos vivos.
- Cuatro búnkeres destruibles por malla de 22 × 16 celdas, erosionados por balas de ambos bandos.
- Fuego enemigo pseudoaleatorio determinista (máximo tres balas), tres vidas y fin de partida por
  impacto final o por desembarco de la formación.
- Oleadas sucesivas con búnkeres reconstruidos y velocidad base creciente.
- Framebuffer RGBA de 800 × 600 dibujado en Blood (sprites de bits y fuente 5 × 7 propia).
- Host JS sin dependencias: input, reloj de 30 Hz, blit escalado y récord en `localStorage`.
- 30 tests de simulación, render y determinismo; Makefile con `wasm`, `serve`, `test`, `check`,
  `lint` y `verify`.
