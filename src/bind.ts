import { glyphload, type GlyphloadOptions } from './index.js';

export type GlyphloadParams = GlyphloadOptions & { progress?: number; loading?: boolean };

/** Uso: <div use:loader={{ text: 'Cargando', loading }}></div> */
export function loader(node: HTMLElement, params: GlyphloadParams = {}) {
  let last = '';
  let wasLoading = true;
  const instance = glyphload(node, params);
  const apply = ({ progress, loading, onComplete, ...options }: GlyphloadParams) => {
    const key = JSON.stringify(options);
    if (last && key !== last) instance.update({ ...options, onComplete });
    last = key;
    if (loading !== false && !wasLoading) instance.update({ onComplete });
    wasLoading = loading !== false;
    if (progress !== undefined) instance.setProgress(progress);
    if (loading === false) void instance.done();
  };
  apply(params);
  return { update: apply, destroy: () => instance.destroy() };
}
