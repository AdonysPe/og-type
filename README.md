# OG Type

Práctica de mecanografía minimalista: escribes directamente sobre el texto, con sonidos de teclado reales.

## Empezar

```bash
npm install
npm run dev
```

`npm run build` genera la versión estática en `dist/`.

## Estructura

| Archivo | Qué hace |
| --- | --- |
| `index.html` | Marcado de la página |
| `src/main.js` | Conecta la prueba, el teclado, los ajustes y los sonidos |
| `src/typing-test.js` | Lógica pura de la prueba (palabras, tiempo, PPM, precisión) |
| `src/render.js` | Pinta las letras, mueve el cursor y desplaza las líneas |
| `src/results.js` | Pantalla de resultados: ritmo por segundo, mapa de errores por tecla y siguiente paso |
| `src/sounds.js` | Sonidos de [button-sounds](https://buttons.joshwcomeau.com/) (MIT) |
| `src/storage.js` | Preferencias y mejores marcas en `localStorage` |
| `src/words.js` | Palabras, fragmentos de código y citas |
| `src/styles.css` | Estilos |

Los MP3 de los sonidos se cargan desde el CDN de jsDelivr la primera vez que se usan.
