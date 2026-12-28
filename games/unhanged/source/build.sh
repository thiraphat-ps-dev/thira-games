#!/bin/sh
# Joins the parts into ../index.html. Add "bake" to sculpt the bodies again into ../bodies.bin (Node 20+).
cd "$(dirname "$0")" || exit 1
cat m0.js m1.js > m.js
(cat head.html; echo '<script id="mj">'; cat m.js; echo '</script><script type="module">'; cat a.js w.js p.js g.js u.js; echo '</script></body></html>') > ../index.html
[ "$1" = bake ] && node bake.mjs ../bodies.bin
rm m.js
