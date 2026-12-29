import { effects, clamp, easeOut, type AnimationName, type Direction } from './effects.js';
export type { AnimationName, Direction } from './effects.js';

export interface GlyphloadStyle {
  color?: string; fontFamily?: string; fontSize?: string; fontWeight?: string | number;
  fontStyle?: string; textAlign?: string; verticalAlign?: string; textDecoration?: string;
  textTransform?: string; lineHeight?: string | number; letterSpacing?: string;
  wordSpacing?: string; textIndent?: string; whiteSpace?: string; overflowWrap?: string;
  textShadow?: string;
}

export interface GlyphloadOptions {
  text?: string;
  animation?: AnimationName;
  /** 'loop' se repite hasta terminar la carga; 'track' se reproduce una vez al ritmo de la carga. */
  mode?: 'loop' | 'track';
  /** Solo en bucle: multiplicador de velocidad. */
  speed?: number;
  /** Solo en bucle: duración de un ciclo a velocidad 1, en ms. */
  duration?: number;
  /** Solo en bucle: pausa entre ciclos, en ms. */
  delay?: number;
  direction?: Direction;
  /** Colores del efecto chameleon. */
  colors?: string[];
  /** Solo en pista: tiempo estimado de la carga cuando no se informa el progreso, en ms. */
  estimate?: number;
  style?: GlyphloadStyle;
  /** Fuente externa: URL de la hoja de estilos o del archivo (woff, woff2, ttf, otf). */
  font?: { family: string; url: string };
  onComplete?: () => void;
}

export interface Glyphload {
  /** Informa el avance real de la carga (0..1). Solo afecta al modo pista. */
  setProgress(value: number): void;
  setText(text: string): void;
  update(options: GlyphloadOptions): void;
  /** Marca la carga como terminada; en pista completa la animación. */
  done(): Promise<void>;
  destroy(): void;
}

const defaults = {
  text: 'Cargando…', animation: 'typewriter' as AnimationName, mode: 'loop' as const,
  speed: 1, duration: 2000, delay: 400, direction: 'normal' as Direction,
  colors: ['#FF661F', '#1D426C', '#393D42'], estimate: 4000,
};

// Escrituras cursivas: separar en letras rompería la unión, se anima por palabra.
const CURSIVE = /[\p{Script=Arabic}\p{Script=Syriac}\p{Script=Nko}\p{Script=Mongolian}]/u;

export function splitGraphemes(word: string): string[] {
  if (CURSIVE.test(word)) return [word];
  const Seg = (Intl as any).Segmenter;
  return Seg ? Array.from(new Seg().segment(word), (s: any) => s.segment as string) : Array.from(word);
}

function loadFont(font: { family: string; url: string }) {
  if (/^(data|blob):|\.(woff2?|ttf|otf)(\?.*)?$/i.test(font.url)) {
    const face = new FontFace(font.family, `url(${JSON.stringify(font.url)})`);
    face.load().then((f) => (document.fonts as any).add(f)).catch(() => {});
  } else if (!Array.from(document.querySelectorAll('link')).some((l) => l.getAttribute('href') === font.url)) {
    const link = document.createElement('link');
    link.rel = 'stylesheet';
    link.href = font.url;
    document.head.appendChild(link);
  }
}

export function glyphload(target: Element | string, options: GlyphloadOptions = {}): Glyphload {
  const host = typeof target === 'string' ? document.querySelector(target) : target;
  if (!(host instanceof HTMLElement)) throw new Error(`glyphload: no se encontró el elemento ${String(target)}`);

  let opts = { ...defaults, ...options };
  const root = document.createElement('span');
  root.className = 'glyphload';
  const sr = document.createElement('span');
  sr.style.cssText = 'position:absolute;width:1px;height:1px;overflow:hidden;clip-path:inset(50%);white-space:nowrap';
  const view = document.createElement('span');
  view.setAttribute('aria-hidden', 'true');
  view.style.display = 'block';
  root.setAttribute('role', 'status');
  root.append(sr, view);
  host.appendChild(root);

  let glyphs: HTMLElement[] = [];
  let overlay: HTMLElement | null = null;
  let frame = 0;
  let destroyed = false;
  let finished = false;
  let start = performance.now();
  let reported: number | null = null;
  let progress = 0;
  let resolveDone: (() => void) | null = null;
  let donePromise: Promise<void> | null = null;
  const reduced = typeof matchMedia === 'function' && matchMedia('(prefers-reduced-motion: reduce)').matches;

  function build() {
    sr.textContent = opts.text;
    view.textContent = '';
    view.dir = 'auto';
    glyphs = [];
    for (const part of opts.text.split(/(\s+)/)) {
      if (!part) continue;
      if (/^\s+$/.test(part)) { view.append(part); continue; }
      const word = document.createElement('span');
      word.style.cssText = 'display:inline-block;white-space:nowrap';
      for (const g of splitGraphemes(part)) {
        const s = document.createElement('span');
        s.style.cssText = 'display:inline-block;position:relative';
        s.textContent = g;
        word.append(s);
        glyphs.push(s);
      }
      view.append(word);
    }
  }

  function applyStyle() {
    root.style.cssText = 'display:block;position:relative';
    if (opts.font) { loadFont(opts.font); root.style.fontFamily = `"${opts.font.family}", sans-serif`; }
    for (const [k, v] of Object.entries(opts.style ?? {})) {
      if (v !== undefined && v !== '') (root.style as any)[k] = String(v);
    }
  }

  const caret = document.createElement('span');
  caret.textContent = '|';
  caret.style.cssText = 'position:absolute;left:100%;top:0';

  function removeOverlay() { overlay?.remove(); overlay = null; view.style.opacity = ''; }

  /** Texto gigante desde el centro de la pantalla que se encoge hasta su sitio. */
  function protagonist(p: number) {
    if (p >= 1) { removeOverlay(); return; }
    const box = view.getBoundingClientRect();
    if (!overlay) {
      overlay = document.createElement('div');
      overlay.setAttribute('aria-hidden', 'true');
      document.body.appendChild(overlay);
    }
    const cs = getComputedStyle(view);
    for (const k of ['font', 'color', 'letterSpacing', 'wordSpacing', 'textTransform', 'textDecoration',
      'textShadow', 'textAlign', 'textIndent', 'whiteSpace', 'overflowWrap', 'direction'] as const) {
      (overlay.style as any)[k] = cs[k];
    }
    overlay.textContent = opts.text;
    const e = easeOut(p);
    const big = Math.max(4, (window.innerWidth * 1.6) / Math.max(1, box.width));
    const dx = (window.innerWidth / 2 - (box.left + box.width / 2)) * (1 - e);
    const dy = (window.innerHeight / 2 - (box.top + box.height / 2)) * (1 - e);
    Object.assign(overlay.style, {
      position: 'fixed', left: `${box.left}px`, top: `${box.top}px`, width: `${box.width}px`,
      margin: '0', pointerEvents: 'none', zIndex: '2147483647', opacity: String(e),
      transform: `translate(${dx}px,${dy}px) scale(${1 + (big - 1) * (1 - e)})`,
    });
    view.style.opacity = '0';
  }

  function render(p: number) {
    if (opts.animation === 'protagonist') { protagonist(p); return; }
    const n = glyphs.length;
    if (!n) return;
    const effect = effects[opts.animation];
    let caretAt: HTMLElement | null = null;
    glyphs.forEach((el, idx) => {
      const i = opts.direction === 'reverse' ? n - 1 - idx : idx;
      const s = effect({ p, i, n, colors: opts.colors });
      el.style.opacity = s.opacity === undefined ? '' : String(s.opacity);
      el.style.transform = s.transform ?? '';
      el.style.color = s.color ?? '';
      if (s.caret) caretAt = el;
    });
    if (opts.animation === 'typewriter' && p < 1) {
      // el cursor vive fuera del glifo visible cuando aún no hay texto
      const anchor: HTMLElement = caretAt ?? glyphs[opts.direction === 'reverse' ? n - 1 : 0];
      anchor.style.opacity = '1';
      anchor.style.color = caretAt ? '' : 'transparent';
      caret.style.color = caretAt ? '' : (opts.style?.color ?? getComputedStyle(root).color);
      caret.style.left = caretAt ? '100%' : '0';
      anchor.append(caret);
    } else caret.remove();
  }

  /** Fotograma final estable de la animación. */
  const restPhase = () => (opts.animation === 'mysterious' ? null : 1);

  function settle() {
    finished = true;
    cancelAnimationFrame(frame);
    if (restPhase() === null) {
      glyphs.forEach((g) => (g.style.opacity = ''));
    } else render(1);
    opts.onComplete?.();
    resolveDone?.();
  }

  function tick(now: number) {
    if (destroyed || finished) return;
    if (opts.mode === 'loop') {
      const cycle = opts.duration / Math.max(0.05, Number(opts.speed) || 1);
      const total = cycle + opts.delay;
      render(clamp(((now - start) % total) / cycle));
    } else {
      // sin progreso real: se acerca al 90 % y espera a done()
      const goal = resolveDone ? 1 : reported ?? 0.9 * (1 - Math.exp((-2.3 * (now - start)) / opts.estimate));
      progress = Math.max(progress, progress + (goal - progress) * 0.12);
      if (resolveDone && progress > 0.995) { settle(); return; }
      render(progress);
    }
    frame = requestAnimationFrame(tick);
  }

  function restart() {
    cancelAnimationFrame(frame);
    removeOverlay();
    caret.remove();
    start = performance.now();
    progress = 0;
    finished = false;
    applyStyle();
    build();
    if (reduced) return; // texto estático
    render(0);
    frame = requestAnimationFrame(tick);
  }

  restart();

  return {
    setProgress(v) { reported = clamp(v); },
    setText(text) { opts.text = text; build(); },
    update(next) {
      opts = { ...opts, ...next };
      reported = null; resolveDone = null; donePromise = null;
      restart();
    },
    done() {
      if (donePromise) return donePromise;
      donePromise = new Promise<void>((res) => {
        resolveDone = res;
        if (opts.mode === 'loop' || reduced) settle();
      });
      return donePromise;
    },
    destroy() {
      destroyed = true;
      resolveDone?.();
      cancelAnimationFrame(frame);
      removeOverlay();
      root.remove();
    },
  };
}
export default glyphload;
