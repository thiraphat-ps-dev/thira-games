# One in Eight Billion: source

The files the game is built from. `bash mk.sh` joins `src/` into `bangkok.js`,
`cairo.js` and `index.html` in the folder above.

- `src/*.js`: shared engine, city, people, life. `src/bkk/`, `src/cai/`: each city.
- `*.mjs`: tests in a headless browser (`town.mjs`, `bus.mjs`, `day.mjs`, ...).
- `*.py`, `get.sh`, `getc.sh`: turn OpenStreetMap and NASA downloads into map data.
- `cai_th.txt` + `addth.py`: Thai text.

This is a copy of the working folder. Paths in `mk.sh` and the tests point to
that folder on the author's PC. To build from here, put `world.js`,
`bangkok-map.js` and `cairo-map.js` from the folder above into `src/` and
change those paths. Raw downloads are left out; the two `get` scripts list them.

Map data licence: see `../MAP-LICENCE.txt`.
