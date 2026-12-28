#!/bin/sh
# Type-check, build, and put the finished page where the site serves it.
npx tsc --noEmit && npx vite build --logLevel warn && cp dist/index.html ../index.html
