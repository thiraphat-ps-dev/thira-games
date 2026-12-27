cd "$(dirname "$0")/src"; G=/c/thira-works/projects/thira-games/.claude/worktrees/eight-billion/games/one-in-eight-billion
one(){ (echo "/* built from parts: engine, city, house, people, life. This file: $2 */"; cat $1/z.js e.js c.js h.js p.js $(ls $1/geo.js 2>/dev/null) $1/h.js $(ls $1/net.js $1/road.js $1/shops.js $1/town.js $1/rooms.js 2>/dev/null) $1/t.js $(ls $1/bus.js 2>/dev/null) s.js nav.js g.js w.js m.js) > ../o/$2.mjs; node --check ../o/$2.mjs && cp ../o/$2.mjs $G/$2.js; }
one bkk bangkok || exit 1; [ -f cai/t.js ] && { one cai cairo || exit 1; }
cp head.html $G/index.html; cp -u world.js bangkok-map.js cairo-map.js $G/; rm -f $G/tex.js; ls -la $G | awk '{print $5,$9}'
