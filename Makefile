BLOOD ?= $(HOME)/.blood/bin/blood
WASM := web/game.wasm
PORT ?= 8080

.PHONY: all wasm serve test check lint verify clean

all: wasm

## Compila el juego a WebAssembly (el host lo carga desde web/).
wasm:
	$(BLOOD) build invaders.main --target wasm32-unknown-unknown --emit cdylib -o $(WASM)
	@ls -l $(WASM)

## Sirve web/ en http://localhost:$(PORT) con el wasm recién compilado.
serve: wasm
	python3 -m http.server $(PORT) --directory web

test:
	$(BLOOD) test src/

check:
	$(BLOOD) check

lint:
	$(BLOOD) lint

## Verificación completa de la ronda: tests, análisis, lint y build.
verify: test check lint wasm

clean:
	rm -f $(WASM)
