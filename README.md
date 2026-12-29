# glyphload

Loaders de texto animado para procesos largos, para que la aplicación no parezca congelada.

> Estado: 0.1.0, todavía sin publicar en npm.

## Instalación

```bash
npm install glyphload   # disponible cuando se publique
```

## Uso

```ts
import { glyphload } from 'glyphload';

const loader = glyphload('#zona', { text: 'Cargando…', animation: 'shower' });
await tareaLarga();
await loader.done();
loader.destroy();
```

Modo pista (la animación avanza con la carga):

```ts
const loader = glyphload('#zona', { mode: 'track', animation: 'typewriter' });
loader.setProgress(0.4); // 0..1
await loader.done();
```

Sin `setProgress`, la pista avanza hasta cerca del 90 % según `estimate` y espera a `done()`.

### React

```tsx
import { GlyphLoader } from 'glyphload/react';
<GlyphLoader text="Guardando" animation="celebration" loading={loading} />
```

### Vue

```ts
import { vGlyphload } from 'glyphload/vue';
app.directive('glyphload', vGlyphload);
// <div v-glyphload="{ text: 'Cargando', loading }"></div>
```

### Svelte

```svelte
<script>import { loader } from 'glyphload/svelte';</script>
<div use:loader={{ text: 'Cargando', loading }}></div>
```

### Angular

Copia `adapters/angular/glyphload.directive.ts` a tu proyecto, para que lo compile tu app:

```ts
import { GlyphloadDirective } from './glyphload.directive';
// imports: [GlyphloadDirective]
// <div [glyphload]="{ text: 'Cargando', loading: loading }"></div>
```

## Opciones

| Opción | Valores | Por defecto |
|---|---|---|
| `text` | cualquier texto Unicode | `Cargando…` |
| `animation` | `typewriter`, `celebration`, `pulsing`, `shower`, `mysterious`, `chameleon`, `protagonist` | `typewriter` |
| `mode` | `loop`, `track` | `loop` |
| `speed`, `duration`, `delay` | solo bucle | `1`, `2000`, `400` |
| `direction` | `normal`, `reverse` | `normal` |
| `colors` | lista de colores (chameleon) | paleta de la marca |
| `estimate` | ms (solo pista) | `4000` |
| `font` | `{ family, url }` (CSS o archivo de fuente) | |
| `style` | propiedades de texto CSS: `color`, `fontSize`, `textShadow`, etc. | |
| `onComplete` | función | |

La fuente debe incluir los caracteres que uses. Las escrituras cursivas (árabe, siríaco, etc.) se animan por palabra para no romper la unión de las letras. Con `prefers-reduced-motion` el texto se muestra estático.

## Desarrollo

```bash
npm install
npm run build
sh site/build.sh   # genera site/dist/index.html
```

## Pendiente

- Verificar los adaptadores de Vue, Angular y Svelte dentro de proyectos reales.
- Verificar en proyectos reales los ejemplos de estilos que genera el sitio.
- Publicar el sitio y completar los enlaces (`site/app.js`).
- Python, Swift, Kotlin y Flutter.

## Licencia

MIT. Las contribuciones se explican en [CONTRIBUTING.md](CONTRIBUTING.md).
