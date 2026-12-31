BLOOD ?= $(HOME)/.blood/bin/blood
WASM := docs/game.wasm
PORT ?= 8080

.PHONY: all wasm serve test check lint check-exports verify clean

all: wasm

## Compila el juego a WebAssembly (el host lo carga desde docs/, que es lo que sirve GitHub Pages).
wasm:
	$(BLOOD) build invaders.main --target wasm32-unknown-unknown --emit cdylib -o $(WASM)
	@ls -l $(WASM)

## Sirve docs/ en http://localhost:$(PORT) con el wasm recién compilado (carpeta que publica Pages).
serve: wasm
	python3 -m http.server $(PORT) --directory docs

test:
	$(BLOOD) test src/

check:
	$(BLOOD) check

lint:
	$(BLOOD) lint

## Comprueba que cada @export de src/ tiene su símbolo en ffi.symbols y que no sobra ninguno.
check-exports:
	@tmp=$$(mktemp -d); \
	grep -ho '@export("[a-z_]*")' src/*.blood | sed 's/@export("//; s/")//' | sort -u > $$tmp/hay; \
	grep -o '"inv_[a-z_]*"' package.blood | tr -d '"' | sort -u > $$tmp/decl; \
	missing=$$(comm -23 $$tmp/hay $$tmp/decl); \
	extra=$$(comm -13 $$tmp/hay $$tmp/decl); \
	rm -rf $$tmp; \
	if [ -n "$$missing" ]; then echo "FALTA en package.blood: $$missing"; exit 1; fi; \
	if [ -n "$$extra" ]; then echo "SOBRA en package.blood: $$extra"; exit 1; fi; \
	echo "ok: exports y ffi.symbols cuadran"

## Verificación completa de la ronda: tests, análisis, lint, exports y build.
verify: test check lint check-exports wasm

clean:
	rm -f $(WASM)
