import { loader, type GlyphloadParams } from './bind.js';

type Handle = ReturnType<typeof loader>;
const handles = new WeakMap<HTMLElement, Handle>();

/** Uso: <div v-glyphload="{ text: 'Cargando', loading }"></div> */
export const vGlyphload = {
  mounted(el: HTMLElement, binding: { value?: GlyphloadParams }) {
    handles.set(el, loader(el, binding.value));
  },
  updated(el: HTMLElement, binding: { value?: GlyphloadParams }) {
    handles.get(el)?.update(binding.value ?? {});
  },
  unmounted(el: HTMLElement) {
    handles.get(el)?.destroy();
    handles.delete(el);
  },
};
