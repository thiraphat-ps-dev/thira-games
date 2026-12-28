// Run oldMake() on a page of an older build, then oldLoad() on this one: a well-walked world with a house in it must keep the house and still get everything new.
window.oldMake = (s) => {
  window.requestAnimationFrame = () => 0; DR.freshWorld(s); DR.startPlay(); DR.hearts.fill(1); DR.climb(); for (let i = 0; i < 60; i++) DR.frame(1 / 60); DR.climb();
  for (let j = 60; j < 240; j++) for (let i = 60; i < 240; i++) DR.seen[j * 300 + i] = 1;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) { DR.fl[(160 + j) * 300 + 170 + i] = 9; DR.setTile(170 + i, 160 + j, !i || i === 7 || !j || j === 6 ? 6 : 0); }
  DR.P.x = 150.5; DR.P.z = 154.5; DR.save(); return s;
};
window.oldLoad = () => {
  const ok = DR.loadWorld(), c = (T, a, b) => T.filter((t) => t >= a && t < b).length; let house = 0;
  for (let j = 0; j < 7; j++) for (let i = 0; i < 8; i++) if (DR.fl[(160 + j) * 300 + 170 + i] === 9 && DR.at(170 + i, 160 + j) === (!i || i === 7 || !j || j === 6 ? 6 : 0)) house++;
  return { ok, house, wonders: Object.keys(DR.stands).length, low: c(DR.other.tl, 100, 109), nests: c(DR.tl, 90, 99) };
};
