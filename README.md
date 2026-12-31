# invaders-blood

Space Invaders experimental escrito entero en [Blood](https://blood-lang.org) y compilado a
WebAssembly.

**Jugar: <https://jlmarting.github.io/invaders-blood/>** · **Leer: [las cinco rondas y las cuatro puertas](https://jlmarting.github.io/notas/articulo.html)** El navegador solo aporta canvas, teclado y reloj: la simulación, las colisiones y el
dibujo (framebuffer RGBA de 800 × 600) ocurren dentro del módulo `game.wasm`.

## Requisitos

| Pieza | Versión usada | Dónde |
|---|---|---|
| Blood | **0.0.22** (fijada) | `~/.blood/bin/blood` |
| clang con target `wasm32` | 18 | `clang` |
| `wasm-ld` | 18 | `/usr/bin/wasm-ld` |

Blood es pre-alpha: la versión con la que compila este repo es la 0.0.22. Una versión distinta
puede rechazar sintaxis o cambiar el ABI.

## Jugar

```sh
make serve      # compila y sirve docs/ en http://localhost:8080
```

Publicado en GitHub Pages desde la carpeta `docs/` del repo: `docs/game.wasm` se commitea a
propósito (31 KB) para que la demo funcione sin compilar en CI.

Al arrancar se elige modo con **← →** y **espacio**:

| Modo | Qué cambia |
|---|---|
| **NORMAL** | El clásico: 3 balas enemigas, sin kamikazes, búnkeres que encajan 3 × 3 celdas por impacto |
| **AGRESIVO** | Hasta 15 balas enemigas y cadencia mayor; columnas de 3–4 marcianos se desacoplan y bajan en picado; el kamikaze que choca con un búnker se lo come (9 × 9 celdas) y el que toca el cañón lo mata |

Controles: **← →** (o A/D) mover, **espacio** (o W/↑) disparar, **R** volver al menú, **M**
silenciar. El récord y el estado de silencio se guardan en `localStorage`.

## Cómo está hecho

```text
web/index.html ──► web/host.js ──► docs/game.wasm (Blood)
                     · teclado → bitmask
                     · acumulador de 30 Hz fijos
                     · putImageData del framebuffer y escalado con CSS
                     · récord en localStorage
```

| Fichero | Responsabilidad |
|---|---|
| `src/entities.blood` | Struct `State` y `Diver` (`@repr(C)`), constantes, geometría y bitmask de búnkeres |
| `src/rng.blood` | xorshift32 determinista |
| `src/game.blood` | Orquesta el tick: menú, cañón, disparos, formación, oleada, fuego enemigo, eventos y hash |
| `src/shields.blood` | Búnkeres: silueta, reconstrucción, daño y colisión por celdas |
| `src/divers.blood` | Kamikazes: desacople de la formación, vuelo y choques |
| `src/render.blood` | Framebuffer RGBA, rectángulos, sprites de bits y fuente 5 × 7 (primitivas) |
| `src/scene.blood` | Composición: capas del juego, HUD y menú, con su layout en constantes |
| `src/main.blood` | Los ocho exports WebAssembly |
| `docs/audio.js` | Síntesis Web Audio de los eventos que emite Blood |

### ABI

El host reserva dos bloques con `blood_alloc` y pasa sus punteros:

| Export | Firma | Qué hace |
|---|---|---|
| `inv_state_size()` | `-> u32` | Bytes que ocupa `State` (288 en 0.0.22) |
| `inv_init(state, seed)` | `State*, u32` | Partida nueva |
| `inv_step(state, keys)` | `State*, u32 -> u32` | Un tick de 1/30 s; devuelve el estado |
| `inv_render(state, fb)` | `State*, [u8]` | Pinta el framebuffer RGBA |
| `inv_frame_len()` | `-> u32` | 1 920 000 bytes (800 × 600 × 4) |
| `inv_hud(state)` | `State* -> u64` | Puntuación, vidas, estado, oleada y vivos empaquetados |
| `inv_events(state)` | `State* -> u32` | Eventos de sonido pendientes (los consume) |
| `inv_hash(state)` | `State* -> u64` | Huella FNV-1a del estado para verificar determinismo |

`keys` es un bitmask: 1 izquierda, 2 derecha, 4 disparo, 8 start. El estado del juego es la única
fuente de verdad; `host.js` no decide nada.

### Sonido

Mismo reparto que el framebuffer: **Blood decide qué suena y cuándo; el host solo lo hace sonar**.
`inv_events` devuelve un bitmask de eventos acumulados desde la llamada anterior:

| Bit | Evento | Sonido |
|---|---|---|
| 0 | disparo | cuadrada 900→420 Hz, 80 ms |
| 1 | marciano alcanzado | ruido filtrado + caída de tono |
| 2 | cañón alcanzado | ruido + diente de sierra 220→60 Hz |
| 3 | paso de marcha | cuatro notas descendentes (220/196/175/155 Hz) |
| 4 | oleada limpia | arpegio ascendente |
| 5 | fin de partida | barrido 300→50 Hz |
| 6 | kamikaze lanzado | barrido descendente 700→180 Hz |
| 7 | kamikaze estrellado | explosión grave |
| 24 | fanfarria de inicio | arpegio ascendente de 8 bits |

Los bits 16..23 llevan el paso de marcha (0..3) cuando suena el bit 3. El periodo de la marcha sale
de la simulación (`march_period`), así que la música acelera con la oleada. Sin ficheros de audio:
todo son osciladores y ruido blanco.

### Modos

El modo vive en `State.mode` y el menú es un estado más (`ST_MENU`), así que el host no cambia de
contrato: sigue leyendo el HUD. `max_shots`, `fire_threshold`, `dive_period` y `BITE_DIVE` son las
cuatro constantes que separan un modo del otro.

### Determinismo

Toda la simulación es entera, con posiciones en subpíxeles de 1/8 px y azar vía xorshift32 con
semilla explícita. `game.hash(s)` (FNV-1a sobre el estado) permite comprobar que dos partidas con
el mismo guion de teclas son idénticas; los tests lo verifican con 600 ticks.

## Tests

```sh
make test          # blood test src/  (51 tests)
make check         # blood check
make lint          # blood lint
make check-exports # cada @export tiene su símbolo en package.blood
make verify        # todo lo anterior + build wasm
```

## Depuración

Abre `http://localhost:8080/?debug` y tendrás `globalThis.__invaders` en la consola con `exports`,
`statePtr`, `framePtr` y `audio`. Sin ese parámetro el host no expone nada.

## Licencia

MIT. Ver [`LICENSE`](LICENSE). Coincide con la licencia de Blood, el lenguaje sobre el que está
hecho el juego.
