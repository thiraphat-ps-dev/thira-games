UA="map-prep/1.0"
g(){ # layer w s e n px py out
curl -s -A "$UA" -o sat/$8 -w "$8 %{http_code} %{size_download} %{content_type}\n" "https://gibs.earthdata.nasa.gov/wms/epsg4326/best/wms.cgi?SERVICE=WMS&REQUEST=GetMap&VERSION=1.1.1&LAYERS=$1&STYLES=&FORMAT=image/jpeg&SRS=EPSG:4326&BBOX=$2,$3,$4,$5&WIDTH=$6&HEIGHT=$7$9"; }
g BlueMarble_ShadedRelief_Bathymetry 90 4 112 24 4096 3724 r1.jpg
g BlueMarble_NextGeneration 98.5 11.75 102.5 15.75 2048 2048 r2.jpg
for d in 2024-01-08 2024-02-02 2023-12-24 2024-01-18; do g HLS_S30_Nadir_BRDF_Adjusted_Reflectance 99.9 13.2 101.1 14.4 1200 1200 h$d.jpg "&TIME=$d"; done
o(){ [ -s osm/$1.json ] && head -c 1 osm/$1.json | grep -q '{' || curl -s -A "$UA" -o osm/$1.json -w "$1 %{http_code} %{size_download}\n" --data-urlencode "data=[out:json][timeout:170];$2" https://overpass-api.de/api/interpreter; sleep 4; }
B=13.45,100.25,14.05,100.95
C=13.700,100.480,13.768,100.550
o water "(way[natural=water]($B);relation[natural=water]($B);way[waterway~\"^(river|canal)\$\"]($B););out geom;"
o roads "way[highway~\"^(motorway|trunk|primary|secondary)\$\"]($B);out geom;"
o streets "way[highway~\"^(tertiary|residential|unclassified|living_street|motorway_link|trunk_link|primary_link|service|pedestrian)\$\"]($C);out geom;"
o parks "(way[leisure~\"^(park|garden|golf_course|pitch)\$\"]($B);relation[leisure=park]($B);way[landuse~\"^(grass|forest|farmland|aquaculture)\$\"]($B););out geom;"
o rail "way[railway~\"^(rail|light_rail|subway|monorail)\$\"]($B);out geom;"
o bld "(way[building]($C);relation[building]($C););out geom;"
o coast "way[natural=coastline](13.2,100.1,13.8,101.1);out geom;"
