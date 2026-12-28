#!/bin/sh
# Joins the parts into ../index.html. Run from anywhere: sh build.sh
cd "$(dirname "$0")" && (cat head.html a.js c.js w.js v.js p.js h0.js h.js g.js u.js; echo '</script></body></html>') > ../index.html
