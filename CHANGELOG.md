# Changelog

Formato: [Keep a Changelog](https://keepachangelog.com/es-ES/1.1.0/).

## [0.3.0] — 2026-12-31

### Añadido

- Menú de selección de modo al arrancar (`NORMAL` / `AGRESIVO`) con ←/→ y espacio, y fanfarria de
  inicio de 8 bits.
- Modo **agresivo**: columnas de 3–4 marcianos se desacoplan de la formación y bajan en picado
  hacia el cañón; se pueden derribar y valen los puntos de su fila.
- El kamikaze que choca con un búnker lo devora en un boquete de 9 × 9 celdas; el que toca el cañón
  le quita una vida.
- Hasta 15 balas enemigas simultáneas en agresivo (3 en normal) y cadencia mayor.
- Solo dispara la primera línea: el marciano más bajo de cada columna, en ambos modos.
- Eventos de sonido nuevos: lanzamiento de kamikaze, explosión de kamikaze y fanfarria de inicio.
  El paso de marcha se muda a los bits 16..23 del bitmask.
- 10 tests nuevos (45 en total), incluida la garantía de que el modo normal no cambia.

### Cambiado

- `R` en la pantalla de fin devuelve al menú de modo en vez de arrancar directo.
- Fuente 5 × 7 completa (A–Z) y pantalla de menú dibujada desde Blood.

## [0.2.0] — 2026-12-31

### Añadido

- Sonido sintetizado con Web Audio, sin ficheros ni dependencias: disparo, impacto en marciano,
  muerte del cañón, entrada de oleada y fin de partida.
- Marcha de cuatro notas que baja de tono y acelera con la oleada, con el periodo decidido por la
  simulación (`march_period`).
- Export `inv_events(state)`: Blood emite los eventos de sonido y el host los consume; el bitmask
  lleva el paso de marcha en los bits 8..15.
- Silencio con **M**, recordado en `localStorage`.
- Cinco tests nuevos de emisión de eventos (35 en total).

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
