#!/bin/sh
# Build, then put the page where the site serves it, with the shared path it needs there.
npm run build 2>&1 | tail -1 && sed 's#\.\./\.\./\.\./shared/lang.js#../../shared/lang.js#' dist/index.html > ../index.html
