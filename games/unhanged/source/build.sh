#!/bin/sh
# Joins the parts into ../index.html. Add "bake" to sculpt the bodies again into ../bodies0-2.bin (Node 20+).
cd "$(dirname "$0")" || exit 1
cat m0.js m1.js m2.js > m.js
(cat head.html; echo '<script id="mj">'; cat m.js; echo '</script><script type="module">'; cat l0.js a.js; node -e "const f=require('fs');process.stdout.write(f.readFileSync('w.js','utf8').replace('/*W2*/',()=>f.readFileSync('w2.js','utf8')))"; cat p.js g.js r.js u.js; echo '</script></body></html>') > ../index.html
[ "$1" = bake ] && for i in 0 1 2; do node bake.mjs ../bodies$i.bin $i; done
rm m.js
