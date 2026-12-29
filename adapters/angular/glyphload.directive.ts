// Copia este archivo a tu proyecto Angular (>=17): así lo compila tu propia app.
import { Directive, ElementRef, Input, type OnChanges, type OnDestroy } from '@angular/core';
import { loader, type GlyphloadParams } from 'glyphload/svelte';

@Directive({ selector: '[glyphload]', standalone: true })
export class GlyphloadDirective implements OnChanges, OnDestroy {
  @Input('glyphload') params: GlyphloadParams = {};
  private handle?: ReturnType<typeof loader>;

  constructor(private el: ElementRef<HTMLElement>) {}

  ngOnChanges() {
    if (this.handle) this.handle.update(this.params);
    else this.handle = loader(this.el.nativeElement, this.params);
  }

  ngOnDestroy() {
    this.handle?.destroy();
  }
}
