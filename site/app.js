// Direcciones del proyecto.
const REPO_URL = 'https://github.com/Gerardo9005/glyphload';
// Enlace de PRUEBA de Stripe: cámbialo por el de la cuenta real antes de publicar.
const COFFEE_URL = 'https://buy.stripe.com/test_7sYfZh3ds8VUaK7gbI4AU00';

const $ = (s) => document.querySelector(s);
const f = $('#f');
const DEVICES = { phone: [390, 700], land: [844, 390], tablet: [768, 900], desk: [1280, 760] };
let device = 'phone', fontData = null, fontName = '', timer, downloads = null;

$('#coffee').innerHTML = COFFEE_URL
  ? `<a class="btn" style="background:#FF661F" href="${COFFEE_URL}" target="_blank" rel="noopener">☕ Buy me a coffee</a>`
  : '<button class="cta" disabled title="Falta configurar el enlace">☕ Buy me a coffee</button>';
$('#links').innerHTML = REPO_URL
  ? `<a href="${REPO_URL}" target="_blank" rel="noopener">Repositorio en GitHub</a>`
  : 'El enlace al repositorio se añadirá cuando esté publicado.';

/** Acepta la URL CSS, la página de la fuente, la etiqueta <link> o el @import de Google Fonts. */
function parseFont(input, family) {
  let url = String(input).trim();
  const links = [...url.matchAll(/href=["']([^"']+)["']/g)].map((m) => m[1]);
  url = links.find((u) => /css|\.(woff2?|ttf|otf)/i.test(u)) || (url.match(/url\(["']?([^"')]+)/) || [])[1] || url;
  url = url.replace(/&amp;/g, '&');
  try {
    const u = new URL(url);
    if (u.hostname === 'fonts.google.com') {
      const name = u.searchParams.get('selection.family')?.split(/[:|]/)[0]
        || decodeURIComponent((u.pathname.match(/specimen\/([^/]+)/) || [])[1] || '').replace(/\+/g, ' ');
      if (name) return { family: name, url: `https://fonts.googleapis.com/css2?family=${encodeURIComponent(name).replace(/%20/g, '+')}&display=swap` };
    }
    if (u.hostname === 'fonts.googleapis.com') {
      const name = u.searchParams.get('family')?.split(/[:|]/)[0];
      if (name) return { family: name, url };
    }
  } catch {}
  return { family: String(family).trim(), url };
}

const data = () => {
  const d = Object.fromEntries(new FormData(f));
  if (d.fontMode === 'link') Object.assign(d, parseFont(d.url, d.family));
  return d;
};
const q = (s) => JSON.stringify(s);
const clean = (v) => String(v).replace(/[<>{};]/g, '');

function fontSize(d) {
  const size = (Number(d.size) || 16) + d.unit;
  if (!d.fluid) return size;
  return `clamp(${+(size.replace(d.unit, '') * 0.6).toFixed(2)}${d.unit}, ${d.unit === 'px' ? +(d.size / 4).toFixed(2) : +(d.size * 4).toFixed(2)}vw, ${size})`;
}

/** Propiedades CSS elegidas, en camelCase. */
function styles(d) {
  const s = { color: d.color, fontSize: fontSize(d), fontWeight: d.fontWeight, textAlign: d.textAlign };
  if (d.fontStyle !== 'normal') s.fontStyle = d.fontStyle;
  if (d.textDecoration !== 'none') s.textDecoration = d.textDecoration;
  if (d.textTransform !== 'none') s.textTransform = d.textTransform;
  for (const k of ['lineHeight', 'letterSpacing', 'wordSpacing', 'textIndent', 'whiteSpace', 'overflowWrap', 'textShadow']) if (d[k]) s[k] = d[k];
  for (const k in s) s[k] = clean(s[k]);
  return s;
}

function options(d) {
  const o = { text: d.text || ' ', animation: d.animation, mode: d.mode };
  if (d.direction !== 'normal') o.direction = d.direction;
  if (d.mode === 'loop') {
    if (+d.speed !== 1) o.speed = +d.speed;
    if (+d.delay !== 400) o.delay = +d.delay;
  }
  if (d.animation === 'chameleon') o.colors = d.colors.split(/,(?![^(]*\))/).map((c) => clean(c).trim()).filter(Boolean);
  if (d.fontMode === 'link' && d.family && d.url) o.font = { family: d.family, url: d.url };
  if (d.fontMode === 'embed') o.font = { family: d.family, url: '/fonts/' + (fontName || 'tu-fuente.woff2') };
  return o;
}

const kebab = (k) => k.replace(/[A-Z]/g, (c) => '-' + c.toLowerCase());
const decl = (s) => Object.entries(s).map(([k, v]) => `  ${kebab(k)}: ${v};`).join('\n');

const BOX = {
  center: 'min-height: 200px;',
  header: 'min-height: 56px;',
  button: 'min-height: 24px; min-width: 200px;',
  popup: 'position: fixed; top: 50%; left: 50%; transform: translate(-50%, -50%);\n  width: min(90vw, 420px); min-height: 160px; padding: 16px; background: #fff;\n  border-radius: 14px; box-shadow: 0 0 0 100vmax rgb(0 0 0 / .45);',
  toast: 'position: fixed; right: 16px; bottom: 16px; width: min(80vw, 320px); min-height: 64px;\n  padding: 10px; background: #fff; border-radius: 10px; box-shadow: 0 4px 18px rgb(0 0 0 / .25);',
  screen: 'position: fixed; inset: 0; z-index: 1000; padding: 16px; background: #fff;',
};

function boxCss(d) {
  let css = `.gl-box {\n  display: flex;\n  flex-direction: column;\n  justify-content: ${d.valign};\n  ${BOX[d.position]}\n}`;
  if (d.only === 'mobile') css += '\n@media (min-width: 768px) { .gl-box { display: none; } }';
  if (d.only === 'desktop') css += '\n@media (max-width: 767px) { .gl-box { display: none; } }';
  return css;
}

/** Archivo de estilos y clase según la librería elegida. */
function styling(d) {
  const s = styles(d);
  const plain = { file: 'loader.css', code: `${boxCss(d)}\n.gl-text {\n${decl(s)}\n}`, cls: 'gl-box gl-text' };
  const tw = Object.entries(s).map(([k, v]) => `[${kebab(k)}:${v.replace(/_/g, '\\_').replace(/ /g, '_')}]`).join(' ');
  const obj = JSON.stringify(s, null, 2);
  switch (d.lib) {
    case 'tailwind': return { file: 'loader.css', code: boxCss(d), cls: `gl-box ${tw}` };
    case 'cva': return { file: 'loader.styles.ts', code: `import { cva } from 'class-variance-authority';\n// Usa clases arbitrarias de Tailwind\nexport const loaderText = cva(${q('gl-box ' + tw)});`, extra: boxCss(d), cls: 'loaderText()', expr: true };
    case 've': return { file: 'loader.css.ts', code: `import { style } from '@vanilla-extract/css';\nexport const loaderText = style(${obj});`, extra: boxCss(d), cls: '`gl-box ${loaderText}`', expr: true };
    case 'panda': return { file: 'loader.styles.ts', code: `import { css } from '../styled-system/css';\nexport const loaderText = css(${obj});`, extra: boxCss(d), cls: '`gl-box ${loaderText}`', expr: true };
    case 'sd': return { file: 'tokens/loader.json', code: JSON.stringify({ loader: { color: { value: s.color } } }, null, 2), extra: plain.code.replace(`color: ${s.color};`, 'color: var(--loader-color);'), cls: plain.cls };
    case 'openprops': return { ...plain, code: `@import "open-props/style";\n${plain.code}` };
    default: return plain;
  }
}

function usage(d, st) {
  const o = options(d);
  const json = JSON.stringify(o, null, 2);
  const imp = st.expr ? `import { loaderText } from './loader.styles';\n` : '';
  const css = st.expr || d.lib === 'sd' ? "import './loader-box.css';\n" : "import './loader.css';\n";
  const vanillaImp = d.lib === 've' ? imp.replace('.styles', '.css') : imp;
  const cls = st.expr ? `{${st.cls}}` : q(st.cls);
  const params = `{ ...options, loading }`;
  if (d.lang === 'react') return `import { useState } from 'react';
import { GlyphLoader } from 'glyphload/react';
${css}${vanillaImp}
export function Loading() {
  const [loading, setLoading] = useState(true);
  // llama a setLoading(false) cuando termine tu proceso
  return (
    <GlyphLoader
${Object.entries(o).map(([k, v]) => `      ${k}={${JSON.stringify(v)}}`).join('\n')}
      loading={loading}
      className=${cls}
    />
  );
}`;
  if (d.lang === 'vue') return `<script setup>
import { ref } from 'vue';
import { vGlyphload } from 'glyphload/vue';
${css}${vanillaImp}
const options = ${json};
const loading = ref(true); // ponlo en false al terminar
</script>

<template>
  <div ${st.expr ? `:class="${st.cls.replace(/"/g, "'")}"` : `class="${st.cls.replace(/"/g, '&quot;')}"`} v-glyphload="${params}"></div>
</template>`;
  if (d.lang === 'svelte') return `<script>
  import { loader } from 'glyphload/svelte';
  ${(css + vanillaImp).trim().replace(/\n/g, '\n  ')}
  const options = ${json.replace(/\n/g, '\n  ')};
  let loading = true; // ponlo en false al terminar
</script>

<div class=${cls} use:loader=${`{${params}}`}></div>`;
  if (d.lang === 'angular') return `// Copia antes adapters/angular/glyphload.directive.ts a tu proyecto
import { Component } from '@angular/core';
import { GlyphloadDirective } from './glyphload.directive';
import type { GlyphloadParams } from 'glyphload/svelte';
${vanillaImp}
@Component({
  selector: 'app-loading',
  standalone: true,
  imports: [GlyphloadDirective],
  template: \`<div ${st.expr ? '[class]="cls"' : `class="${st.cls.replace(/"/g, '&quot;')}"`} [glyphload]="params"></div>\`,
})
export class LoadingComponent {
  ${st.expr ? `cls = ${st.cls};\n  ` : ''}params: GlyphloadParams = { ...${json.replace(/\n/g, '\n  ')}, loading: true };
  // al terminar: this.params = { ...this.params, loading: false };
}`;
  const tag = d.position === 'button' ? 'button' : 'div';
  return `import { glyphload } from 'glyphload';
${css}${vanillaImp}
const box = document.createElement('${tag}');
box.className = ${st.expr ? st.cls : q(st.cls)};
document.${d.position === 'header' ? "querySelector('header')" : 'body'}.append(box);

const loader = glyphload(box, ${json});

await tuProceso(); // tu tarea larga
await loader.done();
box.remove();`;
}

function steps() {
  const d = data();
  const st = styling(d);
  const list = [
    { title: 'Prepara la librería', text: 'En la carpeta glyphload que descargaste:', code: 'cd glyphload\nnpm install\nnpm run build' },
    { title: 'Instálala en tu proyecto', text: 'Desde la carpeta de tu proyecto, ajustando la ruta:', code: 'npm install ../glyphload' },
  ];
  if (d.fontMode === 'embed') list.push({ title: 'Copia la fuente', text: `Guarda ${fontName || 'tu archivo de fuente'} en la carpeta pública del proyecto:`, code: `public/fonts/${fontName || 'tu-fuente.woff2'}` });
  if (d.lib === 'cva') list.push({ title: 'Instala CVA', text: 'Necesario para el archivo de estilos:', code: 'npm install class-variance-authority' });
  list.push({ title: 'Añade los estilos', text: `Crea ${st.file}:`, code: st.code });
  if (st.extra) list.push({ title: 'Estilos del contenedor', text: 'Crea loader-box.css:', code: st.extra });
  if (d.lib === 'sd') list.push({ title: 'Genera las variables', text: 'Guarda esto como config.json, ejecuta npx style-dictionary build e importa build/variables.css antes de loader-box.css.', code: JSON.stringify({ source: ['tokens/**/*.json'], platforms: { css: { transformGroup: 'css', buildPath: 'build/', files: [{ destination: 'variables.css', format: 'css/variables' }] } } }, null, 2) });
  if (d.lang === 'angular') list.push({ title: 'Copia la directiva', text: 'Copia este archivo del repositorio a tu proyecto. Importa los estilos en styles.css.', code: 'adapters/angular/glyphload.directive.ts' });
  list.push({ title: 'Integra el loader', text: 'Usa este código:', code: usage(d, st) });
  list.push({ title: 'Verifica', text: 'Ejecuta tu proyecto y comprueba que el loader desaparece o se detiene al terminar el proceso.', code: 'npm run dev' });
  return list;
}

const store = {
  get: (k) => { try { return JSON.parse(localStorage.getItem(k)) || {}; } catch { return {}; } },
  set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch {} },
};
const done = store.get('gl-done');
const hidden = {};
let current = [];

function el(tag, props = {}, ...kids) {
  const e = Object.assign(document.createElement(tag), props);
  e.append(...kids);
  return e;
}

async function copy(btn, pre) {
  try { await navigator.clipboard.writeText(pre.textContent); btn.textContent = 'Copiado'; }
  catch { getSelection().selectAllChildren(pre); btn.textContent = 'Seleccionado: copia'; }
  setTimeout(() => (btn.textContent = 'Copiar'), 1500);
}

function count() {
  $('#count').textContent = `${current.filter((s) => done[s.title]).length} de ${current.length} listos`;
  $('#all').textContent = current.every((s) => hidden[s.title]) ? 'Mostrar todas' : 'Ocultar todas';
}

function renderSteps() {
  current = steps();
  $('#steps').replaceChildren(...current.map((s, i) => {
    const pre = el('pre', { textContent: s.code });
    const copyBtn = el('button', { type: 'button', textContent: 'Copiar' });
    copyBtn.onclick = () => copy(copyBtn, pre);
    const body = el('div', { hidden: !!hidden[s.title] }, el('p', { textContent: s.text }), pre, copyBtn);
    const check = el('input', { type: 'checkbox', checked: !!done[s.title], ariaLabel: `Hecho: ${s.title}` });
    const toggle = el('button', { type: 'button', className: 'alt', textContent: hidden[s.title] ? 'Mostrar' : 'Ocultar' });
    const li = el('li', { className: done[s.title] ? 'done' : '' },
      el('div', { className: 'head' }, check, el('strong', { textContent: `${i + 1}. ${s.title}` }), toggle), body);
    check.onchange = () => { done[s.title] = check.checked; li.className = check.checked ? 'done' : ''; store.set('gl-done', done); count(); };
    toggle.onclick = () => { hidden[s.title] = body.hidden = !body.hidden; toggle.textContent = body.hidden ? 'Mostrar' : 'Ocultar'; count(); };
    return li;
  }));
  count();
}

const markdown = () => '# Integración de glyphload\n\n' + current.map((s, i) =>
  `## ${i + 1}. ${s.title}\n\n- [${done[s.title] ? 'x' : ' '}] Hecho\n\n${s.text}\n\n\`\`\`\n${s.code}\n\`\`\`\n`).join('\n');

function preview(sim) {
  const d = data();
  const o = options(d);
  if (d.fontMode === 'embed') { if (fontData) o.font.url = fontData; else delete o.font; }
  const spot = '<div class="gl-box gl-text" id="box"></div>';
  const at = d.position;
  const mock = `<!DOCTYPE html><meta name="viewport" content="width=device-width"><style>
body{margin:0;font-family:system-ui,sans-serif;color:#393D42}
header{background:#1D426C;color:#fff;padding:14px;min-height:56px}
main{padding:16px}i{display:block;height:14px;background:#e6e9ee;border-radius:6px;margin:12px 0}
button.b{border:2px solid #FF661F;border-radius:10px;background:#fff;padding:10px}
${boxCss(d)}\n.gl-text{${decl(styles(d))}}</style>
<header>${at === 'header' ? spot : 'Mi aplicación'}</header><main>
${at === 'center' ? spot : '<i></i><i style="width:70%"></i>'}${at === 'button' ? `<button class="b">${spot}</button>` : ''}
<i></i><i style="width:80%"></i><i style="width:50%"></i></main>
${['popup', 'toast', 'screen'].includes(at) ? spot : ''}
<script>${$('#lib').textContent}<\/script><script>
const g=GL.glyphload('#box',${JSON.stringify(o).replace(/</g, '\\u003c')});
${o.font ? `setTimeout(()=>{const n=${JSON.stringify(o.font.family).replace(/</g, '\\u003c')};parent.postMessage({glFont:n,ok:[...document.fonts].some(x=>x.family.replace(/["']/g,'')===n&&x.status==='loaded')},'*')},2500);` : ''}
if(${!!sim}){let p=0;const t=setInterval(()=>{p+=.025;g.setProgress(p);if(p>=1){clearInterval(t);g.done()}},100)}<\/script>`;
  $('#frame').srcdoc = mock;
}

addEventListener('message', (e) => {
  if (e.source !== $('#frame').contentWindow || !e.data?.glFont) return;
  $('#fontStatus').textContent = e.data.ok
    ? `✓ Fuente "${e.data.glFont}" cargada.`
    : `✗ No se cargó "${e.data.glFont}". Revisa el enlace; esta vista previa solo admite Google Fonts o un archivo embebido.`;
});

function fit() {
  const [w, h] = DEVICES[device];
  const box = $('#frameBox');
  box.className = device === 'desk' ? 'desk' : '';
  const room = box.parentElement.clientWidth - 24;
  const k = Math.min(1, room / w, 620 / h);
  const frame = $('#frame');
  Object.assign(frame.style, { width: w + 'px', height: h + 'px', transform: `scale(${k})` });
  box.style.boxSizing = 'content-box';
  box.style.width = w * k + 'px';
  box.style.height = h * k + 'px';
}

function refresh() {
  const d = data();
  document.querySelectorAll('[data-font]').forEach((l) => (l.hidden = !l.dataset.font.includes(d.fontMode)));
  $('#mobileNote').hidden = d.kind !== 'mobile';
  if (d.fontMode === 'link' && d.family) f.family.value = d.family;
  $('#fontStatus').textContent = d.fontMode === 'link' ? 'Cargando fuente…' : '';
  f.speed.disabled = f.delay.disabled = f.mode.value === 'track';
  renderSteps();
  clearTimeout(timer);
  timer = setTimeout(preview, 250);
}

f.addEventListener('input', (e) => {
  if (e.target.id === 'picker') f.color.value = e.target.value;
  refresh();
});
$('#file').onchange = (e) => {
  const file = e.target.files[0];
  if (!file) return;
  fontName = file.name.replace(/[^\w.-]/g, '-');
  const r = new FileReader();
  r.onload = () => { fontData = r.result; refresh(); };
  r.readAsDataURL(file);
};
$('#devices').onclick = (e) => {
  const b = e.target.closest('[data-d]');
  if (!b) return;
  device = b.dataset.d;
  for (const x of $('#devices').children) {
    x.setAttribute('aria-pressed', x === b);
    x.className = x === b ? '' : 'alt';
  }
  fit(); preview();
};
$('#sim').onclick = () => preview(true);
$('#all').onclick = () => {
  const hide = !current.every((s) => hidden[s.title]);
  current.forEach((s) => (hidden[s.title] = hide));
  renderSteps();
};
$('#dl').onclick = async () => {
  const name = 'glyphload-instrucciones.md';
  try {
    if (downloads) await downloads.save({ filename: name, data: markdown() });
    else {
      const a = el('a', { href: URL.createObjectURL(new Blob([markdown()], { type: 'text/markdown' })), download: name });
      a.click();
    }
    $('#msg').textContent = '';
  } catch { $('#msg').textContent = 'No se guardó el archivo.'; }
};
window.claude?.use?.('downloads').then((d) => (downloads = d));
window.claude?.hot?.snapshot(data);
window.claude?.hot?.ready?.((s) => {
  for (const [k, v] of Object.entries(s || {})) if (f.elements[k] && f.elements[k].type !== 'file') f.elements[k].value = v;
  refresh();
});
addEventListener('resize', fit);
fit();
refresh();
