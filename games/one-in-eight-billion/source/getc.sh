# Cairo: same two sources as Bangkok
UA="map-prep/1.0"
o(){ [ -s cairo/osm/$1.json ] && tail -c 5 cairo/osm/$1.json | grep -q '}' && grep -q '"elements"' cairo/osm/$1.json && return; for u in 1 2 3; do curl -s -m 175 -A "$UA" -o cairo/osm/$1.json -w "$1 %{http_code} %{size_download}\n" --data-urlencode "data=[out:json][timeout:160];$2" https://overpass-api.de/api/interpreter; grep -q '"elements"' cairo/osm/$1.json && break; sleep 8; done; sleep 3; }
B=29.85,30.95,30.30,31.55
C=30.008,31.222,30.080,31.298
o water "(way[natural=water]($B);relation[natural=water]($B);way[waterway~\"^(river|canal)\$\"]($B););out geom;"
o streets "way[highway~\"^(tertiary|residential|unclassified|living_street|motorway_link|trunk_link|primary_link|service|pedestrian|footway)\$\"]($C);out geom;"
o bld "(way[building]($C);relation[building]($C););out geom;"
o roads "way[highway~\"^(motorway|trunk|primary|secondary)\$\"]($B);out geom;"
o parks "(way[leisure~\"^(park|garden|golf_course|pitch)\$\"]($B);relation[leisure=park]($B);way[landuse~\"^(grass|forest|farmland|cemetery)\$\"]($B););out geom;"
o rail "way[railway~\"^(rail|light_rail|subway|monorail)\$\"]($B);out geom;"
o misc "(way[man_made=minaret]($C);node[man_made=minaret]($C);way[historic~\"^(castle|citywalls|city_gate)\$\"]($C);way[barrier=city_wall]($C);way[historic=pyramid](29.95,31.1,30.0,31.16);way[building=pyramid](29.95,31.1,30.0,31.16););out geom;"
