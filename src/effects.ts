/** Cada efecto es una función pura de la fase p (0..1): sirve igual para bucle y pista. */
export type AnimationName =
  | 'typewriter' | 'celebration' | 'pulsing' | 'shower'
  | 'mysterious' | 'chameleon' | 'protagonist';

export type Direction = 'normal' | 'reverse';

export interface GlyphState {
  opacity?: number;
  transform?: string;
  color?: string;
  caret?: boolean;
}

export interface EffectContext {
  p: number;       // fase 0..1
  i: number;       // índice del carácter según la dirección
  n: number;       // total de caracteres animables
  colors: string[];
}

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const easeOut = (t: number) => 1 - Math.pow(1 - t, 3);

/** Progreso individual de un carácter cuando entran escalonados. */
const stagger = (p: number, i: number, n: number, span: number) =>
  clamp((p - (i / Math.max(1, n - 1)) * (1 - span)) / span);

export const effects: Record<Exclude<AnimationName, 'protagonist'>, (c: EffectContext) => GlyphState> = {
  typewriter: ({ p, i, n }) => {
    const shown = Math.floor(p * n + 1e-6);
    return { opacity: i < shown ? 1 : 0, caret: i === Math.min(shown, n) - 1 };
  },
  celebration: ({ p, i, n }) => {
    const t = stagger(p, i, n, Math.max(0.25, 2 / n));
    const h = Math.sin(t * Math.PI);
    return { transform: `translateY(${(-0.55 * h).toFixed(3)}em) rotate(${(Math.sin(t * Math.PI * 2) * 9).toFixed(2)}deg)` };
  },
  pulsing: ({ p }) => ({ transform: `scale(${(1 + 0.18 * Math.sin(p * Math.PI)).toFixed(3)})` }),
  shower: ({ p, i, n }) => {
    // orden pseudoaleatorio estable para que parezca lluvia
    const order = (i * 7919) % n;
    const t = stagger(p, order, n, 0.4);
    return { opacity: clamp(t * 2), transform: `translateY(${(-2.5 * (1 - t * t)).toFixed(3)}em)` };
  },
  mysterious: ({ p, i, n }) => {
    const head = p * (n + 1) - 1;
    return { opacity: clamp(1 - Math.abs(head - i)) };
  },
  chameleon: ({ p, i, n, colors }) => {
    const pos = (((p + (i / n) * 0.5) % 1) + 1) % 1 * colors.length;
    const a = Math.floor(pos) % colors.length;
    const mix = Math.round((pos - Math.floor(pos)) * 100);
    return { color: `color-mix(in srgb, ${colors[(a + 1) % colors.length]} ${mix}%, ${colors[a]})` };
  },
};
