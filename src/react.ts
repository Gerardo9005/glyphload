import { createElement, useEffect, useRef, type CSSProperties } from 'react';
import { glyphload, type Glyphload, type GlyphloadOptions } from './index.js';

export interface GlyphloadProps extends GlyphloadOptions {
  progress?: number;
  loading?: boolean;
  className?: string;
  containerStyle?: CSSProperties;
}

export function GlyphLoader({ progress, loading = true, className, containerStyle, onComplete, ...options }: GlyphloadProps) {
  const el = useRef<HTMLDivElement>(null);
  const instance = useRef<Glyphload | null>(null);
  const complete = useRef(onComplete);
  complete.current = onComplete;
  const key = JSON.stringify(options);
  const wasLoading = useRef(true);

  useEffect(() => {
    instance.current = glyphload(el.current!, { ...options, onComplete: () => complete.current?.() });
    return () => { instance.current?.destroy(); instance.current = null; };
  }, [key]);
  useEffect(() => { if (progress !== undefined) instance.current?.setProgress(progress); }, [progress, key]);
  useEffect(() => {
    if (!loading) void instance.current?.done();
    else if (!wasLoading.current) instance.current?.update({});
    wasLoading.current = loading;
  }, [loading, key]);

  return createElement('div', { ref: el, className, style: containerStyle });
}
