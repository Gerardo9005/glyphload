#!/bin/sh
# Genera site/dist/index.html autocontenido. Requiere esbuild (npx esbuild).
cd "$(dirname "$0")/.."
mkdir -p site/dist
${ESBUILD:-npx esbuild} src/index.ts --bundle --format=iife --global-name=GL --charset=utf8 --outfile=site/dist/bundle.js
node -e "const fs=require('fs');const r=p=>fs.readFileSync(p,'utf8');fs.writeFileSync('site/dist/index.html',r('site/index.html').replace('__LOGO__',()=>r('assets/logo.svg').replace(/<\?xml.*\?>/,'')).replace('__BUNDLE__',()=>r('site/dist/bundle.js')).replace('__APP__',()=>r('site/app.js').split('</scr'+'ipt').join('<\\\\/scr'+'ipt')));fs.unlinkSync('site/dist/bundle.js')"
